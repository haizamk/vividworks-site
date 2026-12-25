<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PlatformTenantAdminService // pragma: allowlist secret
{
    private const ALLOWED_STATUSES = ['active', 'suspended', 'closed'];

    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
    ) {}

    /**
     * Create a new business account linked to an existing customer as owner.
     * STRICT: Does NOT create or alter subscriptions, payments, or billing records.
     *
     * @param  array{name: string, owner_user_id: string, slug?: ?string}  $input
     */
    public function createBusinessAccount(User $actor, array $input): Tenant
    {
        $owner = User::query()->whereKey((string) $input['owner_user_id'])->first();
        if ($owner === null) {
            throw ValidationException::withMessages([
                'owner_user_id' => ['Pelanggan pemilik tidak ditemui.'],
            ]);
        }

        $name = trim((string) $input['name']);
        if ($name === '') {
            throw ValidationException::withMessages([
                'name' => ['Nama Akaun Perniagaan diperlukan.'],
            ]);
        }

        $rawSlug = isset($input['slug']) ? trim((string) $input['slug']) : '';
        if ($rawSlug !== '') {
            $slug = Str::slug($rawSlug);
            if ($slug === '' || strlen($slug) > 63 || ! preg_match('/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/', $slug)) {
                throw ValidationException::withMessages([
                    'slug' => ['Slug tidak sah. Gunakan huruf kecil, nombor dan sempang sahaja.'],
                ]);
            }
            if (Tenant::query()->where('slug', $slug)->exists()) {
                throw ValidationException::withMessages([
                    'slug' => ['Slug Akaun Perniagaan ini sudah digunakan.'],
                ]);
            }
        } else {
            $slug = $this->generateUniqueSlug($name);
        }

        return DB::transaction(function () use ($actor, $owner, $name, $slug): Tenant {
            $tenant = Tenant::query()->create([
                'name' => $name,
                'slug' => $slug,
                'status' => 'active',
            ]);

            TenantMembership::query()->create([
                'tenant_id' => $tenant->id,
                'user_id' => $owner->getKey(),
                'role' => 'owner',
                'joined_at' => now(),
            ]);

            $this->auditRecorder->recordTenantCreated($actor, (string) $tenant->getKey(), [
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'owner_user_id' => (string) $owner->getKey(),
                'owner_email' => $owner->email,
            ]);

            return $tenant->fresh();
        });
    }

    /**
     * @param  array{name?: string, slug?: string, status?: string, reason?: ?string}  $input
     */
    public function updateBusinessAccount(User $actor, Tenant $tenant, array $input): Tenant
    {
        $changes = [];

        if (array_key_exists('name', $input)) {
            $name = trim((string) $input['name']);
            if ($name === '') {
                throw ValidationException::withMessages([
                    'name' => ['Nama Akaun Perniagaan tidak boleh kosong.'],
                ]);
            }
            if ($name !== $tenant->name) {
                $changes['name'] = $name;
            }
        }

        if (array_key_exists('slug', $input)) {
            $rawSlug = trim((string) $input['slug']);
            $slug = Str::slug($rawSlug);
            if ($slug === '' || strlen($slug) > 63 || ! preg_match('/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/', $slug)) {
                throw ValidationException::withMessages([
                    'slug' => ['Slug tidak sah. Gunakan huruf kecil, nombor dan sempang sahaja.'],
                ]);
            }
            if ($slug !== $tenant->slug) {
                $exists = Tenant::query()
                    ->where('slug', $slug)
                    ->where('id', '!=', $tenant->getKey())
                    ->exists();
                if ($exists) {
                    throw ValidationException::withMessages([
                        'slug' => ['Slug Akaun Perniagaan ini sudah digunakan.'],
                    ]);
                }
                $changes['slug'] = $slug;
            }
        }

        $newStatus = null;
        if (array_key_exists('status', $input)) {
            $candidate = (string) $input['status'];
            if (! in_array($candidate, self::ALLOWED_STATUSES, true)) {
                throw ValidationException::withMessages([
                    'status' => ['Status Akaun Perniagaan tidak sah.'],
                ]);
            }
            $newStatus = $candidate;
        }

        $previousStatus = $tenant->status;
        $reason = isset($input['reason']) && is_string($input['reason']) ? trim($input['reason']) : null;
        $reason = $reason === '' ? null : $reason;

        return DB::transaction(function () use ($actor, $tenant, $changes, $newStatus, $previousStatus, $reason): Tenant {
            if (array_key_exists('name', $changes)) {
                $tenant->name = $changes['name'];
            }
            if (array_key_exists('slug', $changes)) {
                $tenant->slug = $changes['slug'];
            }
            if ($newStatus !== null) {
                $tenant->status = $newStatus;
            }

            $tenant->save();

            if ($changes !== []) {
                $this->auditRecorder->recordTenantUpdated($actor, (string) $tenant->getKey(), $changes);
            }

            if ($newStatus !== null && ($newStatus !== $previousStatus || $changes === [])) {
                $this->auditRecorder->recordTenantStatusChanged(
                    $actor,
                    (string) $tenant->getKey(),
                    $previousStatus,
                    $newStatus,
                    $reason,
                );
            }

            return $tenant->fresh();
        });
    }

    public function updateStatus(User $actor, Tenant $tenant, string $status, ?string $reason = null): Tenant
    {
        return $this->updateBusinessAccount($actor, $tenant, [
            'status' => $status,
            'reason' => $reason,
        ]);
    }

    /**
     * @return array{
     *     can_delete: bool,
     *     blocking_reasons: list<string>,
     *     counts: array{
     *         projects: int,
     *         site_publications: int,
     *         site_releases: int,
     *         subscriptions: int,
     *         billing_checkout_sessions: int,
     *         billing_recurring_consents: int,
     *         support_tickets: int,
     *         hosting_usage: int,
     *         media_assets: int
     *     }
     * }
     */
    public function deletionEligibility(Tenant $tenant): array
    {
        $tenantId = (string) $tenant->getKey();
        $blockingReasons = [];

        $projects = $this->countByTenant('projects', $tenantId);
        $publications = $this->countByTenant('site_publications', $tenantId);
        $releases = $this->countByTenant('site_releases', $tenantId);
        $subscriptions = $this->countByTenant('subscriptions', $tenantId);
        $checkoutSessions = $this->countByTenant('billing_checkout_sessions', $tenantId);
        $recurringConsents = $this->countByTenant('billing_recurring_consents', $tenantId);
        $supportTickets = $this->countByTenant('support_tickets', $tenantId);

        $hostingUsage = $this->countByTenant('tenant_hosting_usage', $tenantId)
            + $this->countByTenant('tenant_hosting_usage_monthly', $tenantId)
            + $this->countByTenant('tenant_bandwidth_daily', $tenantId);

        $mediaAssets = $this->countByTenant('media_assets', $tenantId);

        if ($projects > 0) {
            $blockingReasons[] = 'Akaun Perniagaan masih mempunyai rekod projek / laman web berkaitan.';
        }
        if ($publications > 0) {
            $blockingReasons[] = 'Akaun Perniagaan masih mempunyai rekod penerbitan / subdomain tersimpan.';
        }
        if ($releases > 0) {
            $blockingReasons[] = 'Akaun Perniagaan masih mempunyai rekod keluaran (release) laman web.';
        }
        if ($subscriptions > 0) {
            $blockingReasons[] = 'Akaun Perniagaan masih mempunyai rekod langganan yang wajib dipelihara.';
        }
        if ($checkoutSessions > 0 || $recurringConsents > 0) {
            $blockingReasons[] = 'Akaun Perniagaan masih mempunyai rekod sesi pembayaran atau persetujuan bil.';
        }
        if ($supportTickets > 0) {
            $blockingReasons[] = 'Akaun Perniagaan masih mempunyai rekod tiket sokongan berkaitan.';
        }
        if ($hostingUsage > 0) {
            $blockingReasons[] = 'Akaun Perniagaan masih mempunyai rekod penggunaan hosting / bandwidth.';
        }
        if ($mediaAssets > 0) {
            $blockingReasons[] = 'Akaun Perniagaan masih mempunyai aset media berkaitan.';
        }

        return [
            'can_delete' => $blockingReasons === [],
            'blocking_reasons' => $blockingReasons,
            'counts' => [
                'projects' => $projects,
                'site_publications' => $publications,
                'site_releases' => $releases,
                'subscriptions' => $subscriptions,
                'billing_checkout_sessions' => $checkoutSessions,
                'billing_recurring_consents' => $recurringConsents,
                'support_tickets' => $supportTickets,
                'hosting_usage' => $hostingUsage,
                'media_assets' => $mediaAssets,
            ],
        ];
    }

    public function deleteBusinessAccount(User $actor, Tenant $tenant, ?string $reason = null): void
    {
        $eligibility = $this->deletionEligibility($tenant);
        if (! $eligibility['can_delete']) {
            throw ValidationException::withMessages([
                'tenant' => $eligibility['blocking_reasons'],
            ]);
        }

        DB::transaction(function () use ($actor, $tenant, $reason): void {
            $freshTenant = Tenant::query()->whereKey($tenant->getKey())->lockForUpdate()->firstOrFail();
            $freshEligibility = $this->deletionEligibility($freshTenant);
            if (! $freshEligibility['can_delete']) {
                throw ValidationException::withMessages([
                    'tenant' => $freshEligibility['blocking_reasons'],
                ]);
            }

            $tenantId = (string) $freshTenant->getKey();
            $tenantName = $freshTenant->name;
            $tenantSlug = $freshTenant->slug;

            $removedMemberships = TenantMembership::query()
                ->where('tenant_id', $tenantId)
                ->delete();

            $freshTenant->delete();

            $metadata = [
                'name' => $tenantName,
                'slug' => $tenantSlug,
                'removed_memberships_count' => $removedMemberships,
            ];
            if ($reason !== null && trim($reason) !== '') {
                $metadata['reason'] = trim($reason);
            }

            $this->auditRecorder->recordTenantDeleted($actor, $tenantId, $metadata);
        });
    }

    private function countByTenant(string $table, string $tenantId): int
    {
        if (! Schema::hasTable($table)) {
            return 0;
        }

        return DB::table($table)->where('tenant_id', $tenantId)->count();
    }

    private function generateUniqueSlug(string $name): string
    {
        $base = Str::slug(Str::limit($name, 52, ''));
        if ($base === '') {
            $base = 'akaun-perniagaan';
        }

        $candidate = $base;
        $suffix = 0;
        while (Tenant::query()->where('slug', $candidate)->exists()) {
            $suffix++;
            $candidate = Str::limit($base, 58, '').'-'.$suffix;
        }

        return $candidate;
    }
}
