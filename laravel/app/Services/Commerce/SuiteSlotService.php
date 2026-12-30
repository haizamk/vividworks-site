<?php

namespace App\Services\Commerce;

use App\Models\Commerce\TenantSuiteSlotAddon;
use App\Models\SitePublication;
use App\Models\Tenant;
use Carbon\CarbonImmutable;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

final class SuiteSlotService
{
    public function __construct(
        private readonly CommerceEntitlementService $entitlements,
    ) {}

    public function includedSlotsForPlan(string $planCode): int
    {
        $normalized = strtolower(trim($planCode));
        $map = (array) config('commerce.included_suite_slots_by_plan', [
            'pro' => 1,
            'professional' => 1,
            'elite' => 5,
            'business' => 5,
        ]);

        if (array_key_exists($normalized, $map)) {
            return max(0, (int) $map[$normalized]);
        }

        return 0;
    }

    public function activeAddonSlots(string $tenantId): int
    {
        if (! Schema::hasTable('tenant_suite_slot_addons')) {
            return 0;
        }

        $now = CarbonImmutable::now('UTC');

        return (int) TenantSuiteSlotAddon::query()
            ->where('tenant_id', $tenantId)
            ->where('status', 'active')
            ->where(static function ($q) use ($now): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', $now);
            })
            ->sum('quantity');
    }

    /**
     * @return list<array{
     *   project_id: string,
     *   slug: string,
     *   site_url: string,
     *   template: string,
     *   module_label: string,
     *   updated_at: string|null
     * }>
     */
    public function activeSuitePublications(string $tenantId): array
    {
        if (! Schema::hasTable('site_publications') || ! Schema::hasTable('site_releases')) {
            return [];
        }

        $prefixes = array_map(
            static fn ($prefix): string => strtolower(trim((string) $prefix)),
            (array) config('commerce.suite_template_prefixes', [
                'kedai-moden',
                'sajian-moden',
                'stayloka',
                'servisloka',
                'autopro',
            ]),
        );

        $publications = SitePublication::query()
            ->with('activeRelease')
            ->where('tenant_id', $tenantId)
            ->whereNotNull('active_release_id')
            ->orderByDesc('updated_at')
            ->get();

        $items = [];
        foreach ($publications as $pub) {
            $release = $pub->activeRelease;
            if ($release === null) {
                continue;
            }
            $manifest = is_array($release->manifest) ? $release->manifest : [];
            $template = strtolower(trim((string) ($manifest['template'] ?? '')));
            if ($template === '') {
                continue;
            }

            $matched = false;
            foreach ($prefixes as $prefix) {
                if ($prefix !== '' && str_starts_with($template, $prefix)) {
                    $matched = true;
                    break;
                }
            }
            if (! $matched) {
                continue;
            }

            $items[] = [
                'project_id' => (string) $pub->project_id,
                'slug' => (string) $pub->slug,
                'site_url' => $pub->publicBaseUrl(),
                'template' => (string) ($manifest['template'] ?? ''),
                'module_label' => $this->resolveModuleLabel($template),
                'updated_at' => $pub->updated_at?->toIso8601String(),
            ];
        }

        return $items;
    }

    /**
     * @return array{
     *   plan_code: string,
     *   allowed: bool,
     *   included_slots: int,
     *   addon_slots: int,
     *   total_slots: int,
     *   used_slots: int,
     *   available_slots: int,
     *   addon_pricing: array{monthly_myr: float, yearly_myr: float, yearly_effective_monthly_myr: float, currency: string},
     *   active_systems: list<array{project_id: string, slug: string, site_url: string, template: string, module_label: string, updated_at: string|null}>,
     *   addons: list<array{id: string, quantity: int, billing_cycle: string, amount_myr: float, currency: string, status: string, payment_provider: string, starts_at: string|null, expires_at: string|null}>
     * }
     */
    public function summaryForTenant(string $tenantId): array
    {
        $entitlement = $this->entitlements->forTenant($tenantId);
        $includedSlots = $entitlement['allowed'] ? $this->includedSlotsForPlan($entitlement['plan_code']) : 0;
        $addonSlots = $entitlement['allowed'] ? $this->activeAddonSlots($tenantId) : 0;
        $totalSlots = $includedSlots + $addonSlots;
        $activeSystems = $this->activeSuitePublications($tenantId);
        $usedSlots = count($activeSystems);
        $availableSlots = max(0, $totalSlots - $usedSlots);

        $addonConfig = (array) config('commerce.suite_slot_addon', []);
        $monthlyMyr = (float) ($addonConfig['monthly_myr'] ?? 29.00);
        $yearlyMyr = (float) ($addonConfig['yearly_myr'] ?? 240.00);
        $currency = (string) ($addonConfig['currency'] ?? 'MYR');

        $addons = [];
        if (Schema::hasTable('tenant_suite_slot_addons')) {
            $now = CarbonImmutable::now('UTC');
            $addons = TenantSuiteSlotAddon::query()
                ->where('tenant_id', $tenantId)
                ->where('status', 'active')
                ->where(static function ($q) use ($now): void {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', $now);
                })
                ->orderByDesc('starts_at')
                ->get()
                ->map(static fn (TenantSuiteSlotAddon $row): array => [
                    'id' => (string) $row->id,
                    'quantity' => (int) $row->quantity,
                    'billing_cycle' => (string) $row->billing_cycle,
                    'amount_myr' => (float) $row->amount_myr,
                    'currency' => (string) $row->currency,
                    'status' => (string) $row->status,
                    'payment_provider' => (string) $row->payment_provider,
                    'starts_at' => $row->starts_at?->toIso8601String(),
                    'expires_at' => $row->expires_at?->toIso8601String(),
                ])
                ->values()
                ->all();
        }

        return [
            'plan_code' => $entitlement['plan_code'],
            'allowed' => $entitlement['allowed'],
            'included_slots' => $includedSlots,
            'addon_slots' => $addonSlots,
            'total_slots' => $totalSlots,
            'used_slots' => $usedSlots,
            'available_slots' => $availableSlots,
            'addon_pricing' => [
                'monthly_myr' => $monthlyMyr,
                'yearly_myr' => $yearlyMyr,
                'yearly_effective_monthly_myr' => round($yearlyMyr / 12, 2),
                'currency' => $currency,
            ],
            'active_systems' => $activeSystems,
            'addons' => $addons,
        ];
    }

    /**
     * Asserts the tenant can activate/publish a GOSME Suite project.
     * Re-publishing or switching template on an already-active project is always allowed.
     *
     * @return array<string, mixed>
     */
    public function assertCanActivateSuiteProject(string $tenantId, string $projectId): array
    {
        $this->entitlements->assertAllowed($tenantId);

        $summary = $this->summaryForTenant($tenantId);
        foreach ($summary['active_systems'] as $system) {
            if ($system['project_id'] === $projectId) {
                return $summary;
            }
        }

        if ($summary['used_slots'] >= $summary['total_slots']) {
            $used = $summary['used_slots'];
            $total = $summary['total_slots'];
            throw new HttpResponseException(response()->json([
                'code' => 'suite_slot_limit_reached',
                'message' => "Had Slot Sistem Aktif anda telah penuh ({$used}/{$total}). Nyahaktifkan satu sistem sedia ada untuk bebaskan slot, atau tambah Slot Sistem Aktif (RM29/bln atau RM240/thn) di halaman Langganan.",
                'slots' => $summary,
            ], 409));
        }

        return $summary;
    }

    public function activateAddon(
        Tenant $tenant,
        int $quantity,
        string $billingCycle,
        float $amountMyr,
        string $paymentProvider,
        ?string $providerRef,
        ?int $months = null,
        ?string $userId = null,
        ?string $notes = null,
    ): TenantSuiteSlotAddon {
        $safeQty = max(1, min(100, $quantity));
        $normalizedCycle = in_array($billingCycle, ['monthly', 'yearly', 'manual'], true) ? $billingCycle : 'monthly';
        $normalizedRef = is_string($providerRef) && trim($providerRef) !== '' ? trim($providerRef) : null;

        return DB::transaction(function () use ($tenant, $safeQty, $normalizedCycle, $amountMyr, $paymentProvider, $normalizedRef, $months, $userId, $notes): TenantSuiteSlotAddon {
            if ($normalizedRef !== null) {
                $existing = TenantSuiteSlotAddon::query()
                    ->where('payment_provider', $paymentProvider)
                    ->where('provider_ref', $normalizedRef)
                    ->lockForUpdate()
                    ->first();

                if ($existing !== null) {
                    return $existing;
                }
            }

            $now = CarbonImmutable::now('UTC');
            $expiresAt = $months !== null && $months > 0 ? $now->addMonths($months) : null;

            return TenantSuiteSlotAddon::query()->create([
                'id' => (string) Str::uuid(),
                'tenant_id' => (string) $tenant->getKey(),
                'quantity' => $safeQty,
                'billing_cycle' => $normalizedCycle,
                'amount_myr' => round(max(0, $amountMyr), 2),
                'currency' => (string) config('commerce.suite_slot_addon.currency', 'MYR'),
                'status' => 'active',
                'payment_provider' => $paymentProvider,
                'provider_ref' => $normalizedRef,
                'starts_at' => $now,
                'expires_at' => $expiresAt,
                'notes' => $notes,
                'created_by_user_id' => $userId,
            ]);
        });
    }

    public function cancelAddonByProviderRef(string $paymentProvider, string $providerRef): void
    {
        if (! Schema::hasTable('tenant_suite_slot_addons')) {
            return;
        }

        $ref = trim($providerRef);
        if ($ref === '') {
            return;
        }

        TenantSuiteSlotAddon::query()
            ->where('payment_provider', $paymentProvider)
            ->where('provider_ref', $ref)
            ->where('status', 'active')
            ->update([
                'status' => 'cancelled',
                'expires_at' => CarbonImmutable::now('UTC'),
            ]);
    }

    private function resolveModuleLabel(string $template): string
    {
        if (str_starts_with($template, 'kedai-moden')) {
            return 'Kedai Moden';
        }
        if (str_starts_with($template, 'sajian-moden')) {
            return 'Sajian Moden';
        }
        if (str_starts_with($template, 'stayloka')) {
            return 'StayLoka';
        }
        if (str_starts_with($template, 'servisloka')) {
            return 'ServisLoka';
        }
        if (str_starts_with($template, 'autopro')) {
            return 'AutoPro Garage';
        }

        return 'GOSME Suite';
    }
}
