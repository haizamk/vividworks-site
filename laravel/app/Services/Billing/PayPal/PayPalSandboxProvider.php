<?php

namespace App\Services\Billing\PayPal;

use App\Contracts\Billing\PaymentProviderInterface;

final class PayPalSandboxProvider implements PaymentProviderInterface
{
    public function __construct(
        private readonly PayPalHttpClient $http,
    ) {}

    public function providerKey(): string
    {
        return 'paypal_sandbox';
    }

    public function createGrowMonthlySubscription(
        string $planId,
        string $returnUrl,
        string $cancelUrl,
    ): array {
        $response = $this->http->request('POST', '/v1/billing/subscriptions', [
            'plan_id' => $planId,
            'application_context' => [
                'brand_name' => 'GOSME',
                'locale' => 'en-MY',
                'shipping_preference' => 'NO_SHIPPING',
                'user_action' => 'SUBSCRIBE_NOW',
                'return_url' => $returnUrl,
                'cancel_url' => $cancelUrl,
            ],
        ]);

        if ($response['status'] !== 201 || ! is_array($response['json'])) {
            throw new \RuntimeException('PayPal subscription create failed.');
        }

        $json = $response['json'];
        $subscriptionId = $json['id'] ?? null;
        if (! is_string($subscriptionId) || $subscriptionId === '') {
            throw new \RuntimeException('PayPal subscription id missing.');
        }

        $approveUrl = null;
        $links = $json['links'] ?? [];
        if (is_array($links)) {
            foreach ($links as $link) {
                if (is_array($link) && ($link['rel'] ?? null) === 'approve' && is_string($link['href'] ?? null)) {
                    $approveUrl = $link['href'];
                    break;
                }
            }
        }

        return [
            'provider_subscription_id' => $subscriptionId,
            'status' => (string) ($json['status'] ?? 'UNKNOWN'),
            'approve_url' => $approveUrl,
        ];
    }

    public function verifyWebhookSignature(array $headers, array $eventBody): bool
    {
        $webhookId = (string) config('billing.'.$this->providerKey().'.webhook_id');
        if ($webhookId === '') {
            return false;
        }

        $response = $this->http->request('POST', '/v1/notifications/verify-webhook-signature', [
            'auth_algo' => $headers['paypal-auth-algo'] ?? '',
            'cert_url' => $headers['paypal-cert-url'] ?? '',
            'transmission_id' => $headers['paypal-transmission-id'] ?? '',
            'transmission_sig' => $headers['paypal-transmission-sig'] ?? '',
            'transmission_time' => $headers['paypal-transmission-time'] ?? '',
            'webhook_id' => $webhookId,
            'webhook_event' => $eventBody,
        ]);

        if ($response['status'] !== 200 || ! is_array($response['json'])) {
            return false;
        }

        return ($response['json']['verification_status'] ?? '') === 'SUCCESS';
    }
}