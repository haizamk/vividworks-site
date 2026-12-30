<?php
// pragma: allowlist secret

namespace App\Services\Billing\PayPal;

use App\Models\BillingCheckoutSession;
use App\Models\BillingWebhookEvent;
use App\Models\Tenant;
use App\Contracts\Billing\PaymentProviderInterface;
use App\Services\Billing\SubscriptionActivationService;
use App\Services\Commerce\SuiteSlotService;
use Illuminate\Support\Facades\Log;

final class PayPalWebhookProcessor
{
    public function __construct(
        private readonly SubscriptionActivationService $activation,
        private readonly SuiteSlotService $suiteSlots,
    ) {}

    /**
     * @param  array<string, string>  $normalizedHeaders
     * @param  array<string, mixed>  $eventBody
     */
    public function handle(
        PaymentProviderInterface $provider,
        array $normalizedHeaders,
        array $eventBody,
    ): bool {
        $providerKey = $provider->providerKey();
        $eventId = isset($eventBody['id']) && is_string($eventBody['id']) ? $eventBody['id'] : '';
        if ($eventId === '') {
            return false;
        }

        $eventType = isset($eventBody['event_type']) && is_string($eventBody['event_type'])
            ? $eventBody['event_type']
            : null;
        $transmissionId = $normalizedHeaders['paypal-transmission-id'] ?? null;

        $existing = BillingWebhookEvent::query()
            ->where('payment_provider', $providerKey)
            ->where('provider_event_id', $eventId)
            ->first();

        if ($existing !== null && $existing->processing_status === 'processed') {
            return true;
        }

        if ($existing === null) {
            $existing = BillingWebhookEvent::create([
                'payment_provider' => $providerKey,
                'provider_event_id' => $eventId,
                'event_type' => $eventType,
                'transmission_id' => is_string($transmissionId) ? $transmissionId : null,
                'processing_status' => 'received',
                'payload_summary' => $this->summarizePayload($eventBody),
            ]);
        }

        if (! $provider->verifyWebhookSignature($normalizedHeaders, $eventBody)) {
            $existing->update(['processing_status' => 'invalid_signature']);

            return false;
        }

        $existing->update(['processing_status' => 'verified']);

        try {
            $this->dispatchEvent($provider, $eventType, $eventBody);
            $existing->update([
                'processing_status' => 'processed',
                'processed_at' => now(),
            ]);
        } catch (\Throwable $exception) {
            Log::error('paypal_webhook_processing_failed', [
                'event_id' => $eventId,
                'event_type' => $eventType,
                'exception' => $exception::class,
            ]);
            $existing->update(['processing_status' => 'failed']);

            throw $exception;
        }

        return true;
    }

    /**
     * Platform-[REDACTED] replay: re-dispatch using stored summary only (no provider HTTP). Idempotent when already processed.
     *
     * @return array{outcome: string}
     */
    public function replayStoredEvent(BillingWebhookEvent $event, PaymentProviderInterface $provider): array
    {
        if ($event->processing_status === 'processed') {
            return ['outcome' => 'already_processed'];
        }

        if (! in_array($event->processing_status, ['failed', 'verified', 'received'], true)) {
            return ['outcome' => 'ineligible_status'];
        }

        $summary = is_array($event->payload_summary) ? $event->payload_summary : [];
        $resourceId = $summary['resource_id'] ?? null;
        if (! is_string($resourceId) || $resourceId === '') {
            return ['outcome' => 'missing_resource_id'];
        }

        $eventBody = [
            'id' => $event->provider_event_id,
            'event_type' => $event->event_type,
            'resource' => array_filter([
                'id' => $resourceId,
                'status' => $summary['resource_status'] ?? null,
            ], fn ($v) => $v !== null && $v !== ''),
        ];

        $this->dispatchEvent($provider, $event->event_type, $eventBody);
        $event->update([
            'processing_status' => 'processed',
            'processed_at' => now(),
        ]);

        return ['outcome' => 'processed'];
    }

    /**
     * @param  array<string, mixed>  $eventBody
     */
    private function dispatchEvent(
        PaymentProviderInterface $provider,
        ?string $eventType,
        array $eventBody,
    ): void {
        if ($eventType === 'BILLING.SUBSCRIPTION.ACTIVATED') {
            $this->handleSubscriptionActivated($provider, $eventBody);

            return;
        }

        if ($eventType === 'PAYMENT.CAPTURE.COMPLETED') {
            $this->handleOrderCaptureCompleted($provider, $eventBody);

            return;
        }

        if ($eventType === 'BILLING.SUBSCRIPTION.CANCELLED') {
            $resourceId = $this->resourceId($eventBody);
            if ($resourceId !== null) {
                $this->suiteSlots->cancelAddonByProviderRef($provider->providerKey(), $resourceId);
            }
            Log::info('paypal_subscription_cancelled', [
                'resource_id' => $resourceId,
            ]);

            return;
        }

        if ($eventType === 'BILLING.SUBSCRIPTION.PAYMENT.FAILED') {
            Log::warning('paypal_subscription_payment_failed', [
                'resource_id' => $this->resourceId($eventBody),
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $eventBody
     */
    private function handleSubscriptionActivated(
        PaymentProviderInterface $provider,
        array $eventBody,
    ): void {
        $subscriptionId = $this->resourceId($eventBody);
        if ($subscriptionId === null) {
            return;
        }

        $session = BillingCheckoutSession::query()
            ->where('provider_subscription_id', $subscriptionId)
            ->where('payment_provider', $provider->providerKey())
            ->first();

        if ($session === null) {
            Log::warning('paypal_activation_no_checkout_session', [
                'provider_subscription_id' => $subscriptionId,
            ]);

            return;
        }

        $planId = '';
        $resource = $eventBody['resource'] ?? null;
        if (is_array($resource) && is_string($resource['plan_id'] ?? null)) {
            $planId = $resource['plan_id'];
        }

        if (strtolower(trim((string) $session->plan_code)) === 'suite_slot') {
            $tenant = Tenant::query()->whereKey($session->tenant_id)->first();
            if ($tenant !== null) {
                $quantity = 1;
                if (is_array($resource) && isset($resource['quantity']) && is_numeric($resource['quantity'])) {
                    $quantity = max(1, (int) $resource['quantity']);
                } elseif (is_array($resource) && is_string($resource['custom_id'] ?? null)) {
                    $meta = json_decode($resource['custom_id'], true);
                    if (is_array($meta) && isset($meta['quantity']) && is_numeric($meta['quantity'])) {
                        $quantity = max(1, (int) $meta['quantity']);
                    }
                }
                $unitMyr = (float) config('commerce.suite_slot_addon.monthly_myr', 29.00);
                $this->suiteSlots->activateAddon(
                    $tenant,
                    $quantity,
                    'monthly',
                    $unitMyr * $quantity,
                    $provider->providerKey(),
                    $subscriptionId,
                    null,
                    $session->user_id ? (string) $session->user_id : null,
                    'PayPal Recurring Subscription add-on Slot Sistem Aktif',
                );
            }

            if ($session->status !== 'completed') {
                $session->update([
                    'status' => 'completed',
                    'completed_at' => now(),
                ]);
            }

            return;
        }

        $this->activation->activateFromCheckoutSession($session, $planId);
    }

    /**
     * @param  array<string, mixed>  $eventBody
     */
    private function handleOrderCaptureCompleted(
        PaymentProviderInterface $provider,
        array $eventBody,
    ): void {
        $resource = $eventBody['resource'] ?? null;
        if (! is_array($resource)) {
            return;
        }

        $customIdRaw = $resource['custom_id'] ?? null;
        if (! is_string($customIdRaw) || trim($customIdRaw) === '') {
            return;
        }

        $meta = json_decode($customIdRaw, true);
        if (! is_array($meta)) {
            return;
        }

        $tenantId = isset($meta['tenant_id']) && is_string($meta['tenant_id']) ? $meta['tenant_id'] : '';
        $planCode = isset($meta['plan_code']) && is_string($meta['plan_code']) ? $meta['plan_code'] : '';
        $months = isset($meta['months']) && is_numeric($meta['months']) ? (int) $meta['months'] : 12;

        if (($meta['kind'] ?? null) === 'suite_slot_addon') {
            if ($tenantId === '') {
                return;
            }
            $tenant = Tenant::query()->whereKey($tenantId)->first();
            if ($tenant === null) {
                return;
            }
            $orderRef = is_string($resource['supplementary_data']['related_ids']['order_id'] ?? null)
                ? $resource['supplementary_data']['related_ids']['order_id']
                : ($this->resourceId($eventBody) ?? '');
            if ($orderRef === '') {
                return;
            }
            $quantity = isset($meta['quantity']) && is_numeric($meta['quantity']) ? max(1, (int) $meta['quantity']) : 1;
            $cycle = isset($meta['billing_cycle']) && is_string($meta['billing_cycle']) ? $meta['billing_cycle'] : 'yearly';
            $amount = isset($meta['amount']) && is_numeric($meta['amount']) ? (float) $meta['amount'] : (240.00 * $quantity);

            $this->suiteSlots->activateAddon(
                $tenant,
                $quantity,
                $cycle,
                $amount,
                $provider->providerKey(),
                $orderRef,
                max(1, $months),
                null,
                'PayPal Webhook PAYMENT.CAPTURE.COMPLETED add-on Slot Sistem Aktif',
            );

            return;
        }

        if ($tenantId === '' || $planCode === '') {
            return;
        }

        $tenant = Tenant::query()->whereKey($tenantId)->first();
        if ($tenant === null) {
            return;
        }

        $captureId = $this->resourceId($eventBody)
            ?? (is_string($resource['supplementary_data']['related_ids']['order_id'] ?? null)
                ? $resource['supplementary_data']['related_ids']['order_id']
                : '');

        if ($captureId === '') {
            return;
        }

        $orderRef = is_string($resource['supplementary_data']['related_ids']['order_id'] ?? null)
            ? $resource['supplementary_data']['related_ids']['order_id']
            : $captureId;

        $this->activation->activateFromOrderCapture(
            $tenant,
            $planCode,
            $months,
            $provider->providerKey(),
            $orderRef,
        );
    }

    /**
     * @param  array<string, mixed>  $eventBody
     */
    private function resourceId(array $eventBody): ?string
    {
        $resource = $eventBody['resource'] ?? null;
        if (! is_array($resource)) {
            return null;
        }

        $id = $resource['id'] ?? null;

        return is_string($id) && $id !== '' ? $id : null;
    }

    /**
     * @param  array<string, mixed>  $eventBody
     * @return array<string, mixed>
     */
    private function summarizePayload(array $eventBody): array
    {
        return [
            'event_type' => $eventBody['event_type'] ?? null,
            'resource_id' => $this->resourceId($eventBody),
            'resource_status' => is_array($eventBody['resource'] ?? null)
                ? ($eventBody['resource']['status'] ?? null)
                : null,
        ];
    }
}