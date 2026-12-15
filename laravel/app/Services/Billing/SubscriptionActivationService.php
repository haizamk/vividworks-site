<?php

namespace App\Services\Billing;

use App\Models\BillingCheckoutSession;
use App\Models\Subscription;
use Illuminate\Support\Facades\DB;

final class SubscriptionActivationService
{
    public function activateGrowFromCheckoutSession(BillingCheckoutSession $session, string $providerPlanId): void
    {
        if ($session->status === 'completed') {
            return;
        }

        DB::transaction(function () use ($session, $providerPlanId): void {
            $session = BillingCheckoutSession::query()->whereKey($session->id)->lockForUpdate()->firstOrFail();

            if ($session->status === 'completed') {
                return;
            }

            $now = now();

            Subscription::query()
                ->where('tenant_id', $session->tenant_id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->get()
                ->each(function (Subscription $sub) use ($now): void {
                    $sub->update([
                        'status' => 'ended',
                        'ends_at' => $now,
                    ]);
                });

            Subscription::create([
                'tenant_id' => $session->tenant_id,
                'plan_code' => 'grow',
                'status' => 'active',
                'starts_at' => $now,
                'ends_at' => null,
                'payment_provider' => $session->payment_provider,
                'provider_subscription_id' => $session->provider_subscription_id,
                'provider_plan_id' => $providerPlanId !== '' ? $providerPlanId : (string) config('billing.paypal_sandbox.plan_grow_monthly_id'),
            ]);

            $session->update([
                'status' => 'completed',
                'completed_at' => $now,
            ]);
        });
    }
}