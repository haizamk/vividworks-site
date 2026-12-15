<?php

namespace App\Contracts\Billing;

interface PaymentProviderInterface
{
    public function providerKey(): string;

    /**
     * @return array{
     *   provider_subscription_id: string,
     *   status: string,
     *   approve_url: string|null
     * }
     */
    public function createGrowMonthlySubscription(
        string $planId,
        string $returnUrl,
        string $cancelUrl,
    ): array;

    /**
     * @param  array<string, string|string[]>  $headers  Lower-case header keys
     * @param  array<string, mixed>  $eventBody
     */
    public function verifyWebhookSignature(array $headers, array $eventBody): bool;
}