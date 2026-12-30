<?php

namespace App\Services\Billing;

use App\Models\AiRouting\AiPlan;
use App\Models\AiRouting\UserSubscription;
use App\Models\BillingCheckoutSession;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class SubscriptionActivationService
{
    public function activateGrowFromCheckoutSession(BillingCheckoutSession $session, string $providerPlanId): void
    {
        $this->activateFromCheckoutSession($session, $providerPlanId);
    }

    public function activateFromCheckoutSession(BillingCheckoutSession $session, string $providerPlanId): void
    {
        if ($session->status === 'completed') {
            return;
        }

        DB::transaction(function () use ($session, $providerPlanId): void {
            $session = BillingCheckoutSession::query()->whereKey($session->id)->lockForUpdate()->firstOrFail();

            if ($session->status === 'completed') {
                return;
            }

            $planCode = strtolower(trim((string) ($session->plan_code ?: 'grow')));
            if ($planCode === 'suite_slot') {
                return;
            }
            $now = CarbonImmutable::now('UTC');

            // End ALL active rows FIRST to respect PostgreSQL partial unique index
            // `subscriptions_one_active_per_tenant`.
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

            $fallbackPlanId = $planCode === 'pro'
                ? (string) config('billing.paypal_live.plan_pro_monthly_id', '')
                : (string) config('billing.paypal_sandbox.plan_grow_monthly_id', '');

            $newSub = Subscription::create([
                'tenant_id' => $session->tenant_id,
                'plan_code' => $planCode,
                'status' => 'active',
                'starts_at' => $now,
                'ends_at' => null,
                'payment_provider' => $session->payment_provider,
                'provider_subscription_id' => $session->provider_subscription_id,
                'provider_plan_id' => $providerPlanId !== '' ? $providerPlanId : $fallbackPlanId,
            ]);

            $this->syncAiSubscriptions($session->tenant_id, $planCode, $newSub->id, $now, null);

            $session->update([
                'status' => 'completed',
                'completed_at' => $now,
            ]);
        });
    }

    public function activateFromOrderCapture(
        Tenant $tenant,
        string $planCode,
        int $months,
        string $paymentProvider,
        string $orderId,
    ): Subscription {
        $normalizedPlan = strtolower(trim($planCode));
        if (! in_array($normalizedPlan, ['grow', 'pro', 'elite'], true)) {
            $normalizedPlan = 'grow';
        }
        $safeMonths = max(1, min(60, $months));

        return DB::transaction(function () use ($tenant, $normalizedPlan, $safeMonths, $paymentProvider, $orderId): Subscription {
            $existing = Subscription::query()
                ->where('tenant_id', $tenant->id)
                ->where('provider_subscription_id', $orderId)
                ->where('status', 'active')
                ->first();

            if ($existing !== null) {
                return $existing;
            }

            $now = CarbonImmutable::now('UTC');
            $endsAt = $now->addMonths($safeMonths);

            Subscription::query()
                ->where('tenant_id', $tenant->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->get()
                ->each(function (Subscription $sub) use ($now): void {
                    $sub->update([
                        'status' => 'ended',
                        'ends_at' => $now,
                    ]);
                });

            $newSub = Subscription::create([
                'tenant_id' => $tenant->id,
                'plan_code' => $normalizedPlan,
                'status' => 'active',
                'starts_at' => $now,
                'ends_at' => $endsAt,
                'payment_provider' => $paymentProvider,
                'provider_subscription_id' => $orderId,
                'provider_plan_id' => 'order_'.$normalizedPlan.'_'.$safeMonths.'m',
            ]);

            $this->syncAiSubscriptions($tenant->id, $normalizedPlan, $newSub->id, $now, $endsAt);

            return $newSub->fresh() ?? $newSub;
        });
    }

    private function syncAiSubscriptions(
        string $tenantId,
        string $planCode,
        string $subscriptionId,
        CarbonImmutable $now,
        ?CarbonImmutable $endsAt,
    ): void {
        if (! Schema::hasTable('user_subscriptions') || ! Schema::hasTable('plans') || ! Schema::hasTable('tenant_memberships')) {
            return;
        }

        $aiPlanCode = match ($planCode) {
            'free' => 'starter',
            'grow' => 'grow',
            'pro' => 'pro',
            'elite' => 'elite',
            default => 'grow',
        };

        $aiPlan = AiPlan::query()->where('code', $aiPlanCode)->first();
        if ($aiPlan === null && $planCode === 'elite') {
            $aiPlan = AiPlan::query()->where('code', 'pro')->first();
        }
        if ($aiPlan === null) {
            return;
        }

        $userIds = TenantMembership::query()
            ->where('tenant_id', $tenantId)
            ->whereRaw("LOWER(role) = 'owner'")
            ->pluck('user_id')
            ->unique()
            ->values()
            ->all();

        if ($userIds === []) {
            $userIds = TenantMembership::query()
                ->where('tenant_id', $tenantId)
                ->pluck('user_id')
                ->unique()
                ->values()
                ->all();
        }

        foreach ($userIds as $userId) {
            UserSubscription::query()
                ->where('user_id', $userId)
                ->where('status', 'active')
                ->update([
                    'status' => 'ended',
                    'billing_cycle_end' => $now,
                ]);

            UserSubscription::query()->create([
                'user_id' => $userId,
                'plan_id' => $aiPlan->id,
                'status' => 'active',
                'billing_cycle_start' => $now,
                'billing_cycle_end' => $endsAt,
                'external_sub_id' => 'paypal:'.$subscriptionId,
            ]);
        }
    }
}
