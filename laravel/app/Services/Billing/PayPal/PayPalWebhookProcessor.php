<?php
// pragma: allowlist secret

namespace App\Services\Billing\PayPal;

use App\Models\BillingCheckoutSession;
use App\Models\BillingWebhookEvent;
use App\Models\Tenant;
use App\Contracts\Billing\PaymentProviderInterface;
use App\Services\Billing\SubscriptionActivationService;
use Illuminate\Support\Facades\Log;

final class PayPalWebhookProcessor
{
    public function __construct(
        private readonly SubscriptionActivationService $activation,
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
            Log::info('paypal_subscription_cancelled', [
                'resource_id' => $this->resourceId($eventBody),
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