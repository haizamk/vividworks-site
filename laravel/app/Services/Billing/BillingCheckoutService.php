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
use App\Services\Billing\PayPal\PayPalPlanSyncService;
use Illuminate\Support\Facades\DB;

final class BillingCheckoutService
{
    private const PLAN_RANKS = [
        'free' => 0,
        'starter' => 0,
        'grow' => 1,
        'pro' => 2,
        'elite' => 3,
    ];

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
        return $this->startPlanMonthly($user, $tenant, 'grow');
    }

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
    public function startProMonthly(User $user, Tenant $tenant): array
    {
        return $this->startPlanMonthly($user, $tenant, 'pro');
    }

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
    public function startPlanMonthly(User $user, Tenant $tenant, string $planCode): array
    {
        $normalizedPlan = strtolower(trim($planCode));
        if (! in_array($normalizedPlan, ['grow', 'pro'], true)) {
            abort(response()->json(['message' => 'Pelan tidak disokong untuk checkout ini.'], 422));
        }

        $activePlan = Subscription::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->orderByDesc('starts_at')
            ->value('plan_code');

        $currentPlanKey = strtolower(trim((string) ($activePlan ?? 'free')));
        $currentRank = self::PLAN_RANKS[$currentPlanKey] ?? 0;
        $targetRank = self::PLAN_RANKS[$normalizedPlan] ?? 0;

        if ($activePlan !== null && $currentPlanKey !== 'free' && $currentRank >= $targetRank) {
            abort(response()->json([
                'message' => $normalizedPlan === 'grow'
                    ? 'Tenant sudah mempunyai langganan berbayar aktif.'
                    : 'Akaun sudah mempunyai pelan GOSME Suite (Pro) atau lebih tinggi yang aktif.',
            ], 422));
        }

        $providerKey = $this->paymentProvider->providerKey();
        $providerConfig = config('billing.'.$providerKey);
        if (! is_array($providerConfig)) {
            abort(response()->json(['message' => 'Konfigurasi bil belum lengkap.'], 503));
        }

        $price = match ($normalizedPlan) {
            'pro' => $providerKey === 'paypal_live'
                ? $this->catalog->liveProMonthlyPrice()
                : $this->catalog->sandboxProMonthlyPrice(),
            default => $providerKey === 'paypal_live'
                ? $this->catalog->liveGrowMonthlyPrice()
                : $this->catalog->sandboxGrowMonthlyPrice(),
        };

        $syncedPlanId = null;
        if (! empty($price['catalog_row_id'])) {
            $catalogRow = BillingCatalogPrice::query()->whereKey($price['catalog_row_id'])->first();
            if ($catalogRow !== null) {
                if ($catalogRow->paypal_sync_status === 'synced' && is_string($catalogRow->paypal_plan_id) && $catalogRow->paypal_plan_id !== '') {
                    $syncedPlanId = $catalogRow->paypal_plan_id;
                }
            }
        }

        $envPlanKey = $normalizedPlan === 'pro' ? 'plan_pro_monthly_id' : 'plan_grow_monthly_id';
        $planId = is_string($syncedPlanId) && $syncedPlanId !== ''
            ? $syncedPlanId
            : (string) ($providerConfig[$envPlanKey] ?? '');

        // Auto-sync safety net: if PayPal plan_id is not yet synced, attempt once automatically.
        if ($planId === '' && ! empty($price['catalog_row_id'])) {
            $catalogRow = BillingCatalogPrice::query()->whereKey($price['catalog_row_id'])->first();
            if ($catalogRow !== null) {
                $synced = app(PayPalPlanSyncService::class)->syncCatalogPrice($catalogRow);
                if ($synced->paypal_sync_status === 'synced' && is_string($synced->paypal_plan_id) && $synced->paypal_plan_id !== '') {
                    $planId = $synced->paypal_plan_id;
                }
            }
        }

        $returnUrl = (string) ($providerConfig['return_url'] ?? 'https://app.gosme.my/studio/langganan?paypal=return');
        $cancelUrl = (string) ($providerConfig['cancel_url'] ?? 'https://app.gosme.my/studio/langganan?paypal=cancel');
        $sandboxTestOnly = $providerKey !== 'paypal_live';

        if ($planId === '' || $returnUrl === '' || $cancelUrl === '' || $price['amount'] === '') {
            abort(response()->json([
                'message' => 'Konfigurasi bil belum lengkap.',
            ], 503));
        }

        $consentVersionKey = $normalizedPlan === 'pro'
            ? ($sandboxTestOnly ? 'billing.consent.pro_monthly_text_version' : 'billing.consent.pro_monthly_live_text_version')
            : ($sandboxTestOnly ? 'billing.consent.grow_monthly_text_version' : 'billing.consent.grow_monthly_live_text_version');

        return DB::transaction(function () use ($user, $tenant, $price, $planId, $returnUrl, $cancelUrl, $sandboxTestOnly, $normalizedPlan, $consentVersionKey): array {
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
                'consent_text_version' => (string) config($consentVersionKey),
                'accepted_at' => $now,
            ]);

            $session = BillingCheckoutSession::create([
                'tenant_id' => $tenant->id,
                'user_id' => $user->id,
                'billing_price_snapshot_id' => $snapshot->id,
                'billing_recurring_consent_id' => $consent->id,
                'plan_code' => $normalizedPlan,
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
                'plan_code' => $normalizedPlan,
                'amount' => $price['amount'],
                'currency' => $price['currency'],
            ];
        });
    }
}
