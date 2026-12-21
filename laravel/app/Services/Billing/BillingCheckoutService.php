<?php

namespace App\Services\Billing;

use App\Contracts\Billing\PaymentProviderInterface;
use App\Models\BillingCatalogPrice;
use App\Models\BillingCheckoutSession;
use App\Models\BillingPriceSnapshot;
use App\Models\BillingRecurringConsent;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class BillingCheckoutService
{
    public function __construct(
        private readonly BillingCatalogService $catalog,
        private readonly PaymentProviderInterface $paymentProvider,
    ) {}

    /**
     * @return array{
     *   session_id: string,
     *   status: string,
     *   approve_url: string|null,
     *   plan_code: string,
     *   amount: string,
     *   currency: string
     * }
     */
    public function startGrowMonthly(User $user, Tenant $tenant): array
    {
        $activePlan = Subscription::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->value('plan_code');

        if ($activePlan !== null && $activePlan !== 'free') {
            abort(response()->json([
                'message' => 'Tenant sudah mempunyai langganan berbayar aktif.',
            ], 422));
        }

        $providerKey = $this->paymentProvider->providerKey();
        $providerConfig = config('billing.'.$providerKey);
        if (! is_array($providerConfig)) {
            abort(response()->json(['message' => 'Konfigurasi bil belum lengkap.'], 503));
        }

        $price = $providerKey === 'paypal_live'
            ? $this->catalog->liveGrowMonthlyPrice()
            : $this->catalog->sandboxGrowMonthlyPrice();
        $syncedPlanId = null;
        if (! empty($price['catalog_row_id'])) {
            $syncedPlanId = BillingCatalogPrice::query()
                ->whereKey($price['catalog_row_id'])
                ->where('paypal_sync_status', 'synced')
                ->whereNotNull('paypal_plan_id')
                ->value('paypal_plan_id');
        }
        $planId = is_string($syncedPlanId) && $syncedPlanId !== ''
            ? $syncedPlanId
            : (string) ($providerConfig['plan_grow_monthly_id'] ?? '');
        $returnUrl = (string) ($providerConfig['return_url'] ?? '');
        $cancelUrl = (string) ($providerConfig['cancel_url'] ?? '');
        $sandboxTestOnly = $providerKey !== 'paypal_live';

        if ($planId === '' || $returnUrl === '' || $cancelUrl === '' || $price['amount'] === '') {
            abort(response()->json([
                'message' => 'Konfigurasi bil belum lengkap.',
            ], 503));
        }

        return DB::transaction(function () use ($user, $tenant, $price, $planId, $returnUrl, $cancelUrl, $sandboxTestOnly): array {
            $now = now();

            $snapshot = BillingPriceSnapshot::create([
                'plan_code' => $price['plan_code'],
                'interval_unit' => $price['interval_unit'],
                'interval_count' => $price['interval_count'],
                'amount' => $price['amount'],
                'currency' => $price['currency'],
                'catalog_version' => $price['catalog_row_id'] ?? 'config-fallback',
                'sandbox_test_only' => $sandboxTestOnly,
                'created_at' => $now,
            ]);

            $consent = BillingRecurringConsent::create([
                'user_id' => $user->id,
                'tenant_id' => $tenant->id,
                'plan_code' => $price['plan_code'],
                'interval_unit' => $price['interval_unit'],
                'interval_count' => $price['interval_count'],
                'amount' => $price['amount'],
                'currency' => $price['currency'],
                'consent_text_version' => $sandboxTestOnly
                    ? (string) config('billing.consent.grow_monthly_text_version')
                    : (string) config('billing.consent.grow_monthly_live_text_version'),
                'accepted_at' => $now,
            ]);

            $session = BillingCheckoutSession::create([
                'tenant_id' => $tenant->id,
                'user_id' => $user->id,
                'billing_price_snapshot_id' => $snapshot->id,
                'billing_recurring_consent_id' => $consent->id,
                'plan_code' => 'grow',
                'payment_provider' => $this->paymentProvider->providerKey(),
                'status' => 'created',
                'expires_at' => $now->copy()->addHours(3),
            ]);

            $provider = $this->paymentProvider->createGrowMonthlySubscription(
                $planId,
                $returnUrl,
                $cancelUrl,
            );

            $session->update([
                'status' => 'approval_pending',
                'provider_subscription_id' => $provider['provider_subscription_id'],
                'approve_url' => $provider['approve_url'],
            ]);

            return [
                'session_id' => $session->id,
                'status' => 'approval_pending',
                'approve_url' => $provider['approve_url'],
                'plan_code' => 'grow',
                'amount' => $price['amount'],
                'currency' => $price['currency'],
            ];
        });
    }
}