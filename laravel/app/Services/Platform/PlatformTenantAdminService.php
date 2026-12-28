<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\Project;
use App\Models\SitePublication;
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
        private PlatformProjectAdminService $projectService,
        private PlatformAuthorizer $authorizer,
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
     *     can_force_delete: bool,
     *     blocking_reasons: list<string>,
     *     force_blocking_reasons: list<string>,
     *     counts: array{
     *         projects: int,
     *         site_publications: int,
     *         site_releases: int,
     *         subscriptions: int,
     *         billing_checkout_sessions: int,
     *         billing_recurring_consents: int,
     *         support_tickets: int,
     *         hosting_usage: int,
     *         media_assets: int,
     *         active_generations: int
     *     }
     * }
     */
    public function deletionEligibility(Tenant $tenant): array
    {
        $tenantId = (string) $tenant->getKey();
        $blockingReasons = [];
        $forceBlockingReasons = [];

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

        $activeGenerations = $this->countActiveGenerationsForTenant($tenantId);

        if ($activeGenerations > 0) {
            $forceBlockingReasons[] = 'Terdapat laman web di bawah Akaun Perniagaan ini yang sedang dalam proses penjanaan aktif.';
        }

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
            'can_force_delete' => $forceBlockingReasons === [],
            'blocking_reasons' => $blockingReasons,
            'force_blocking_reasons' => $forceBlockingReasons,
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
                'active_generations' => $activeGenerations,
            ],
        ];
    }

    /**
     * Permanently purge a tenant and all linked child rows inside an active DB transaction.
     *
     * @return array{
     *     publications_for_kv: list<SitePublication>,
     *     purged: array<string, int>
     * }
     */
    public function purgeTenantRecordsInTransaction(Tenant $tenant): array
    {
        $tenantId = (string) $tenant->getKey();
        $publicationsForKv = [];
        $purged = [
            'projects' => 0,
            'site_publications' => 0,
            'site_releases' => 0,
            'generations' => 0,
            'support_tickets' => 0,
            'subscriptions' => 0,
            'billing_checkout_sessions' => 0,
            'billing_recurring_consents' => 0,
            'media_assets' => 0,
            'memberships' => 0,
        ];

        if (Schema::hasTable('projects')) {
            $projects = Project::query()->where('tenant_id', $tenantId)->get();
            foreach ($projects as $project) {
                $res = $this->projectService->purgeProjectRecordsInTransaction($project);
                $publicationsForKv = array_merge($publicationsForKv, $res['publications_for_kv']);
                $purged['projects']++;
                $purged['site_publications'] += $res['purged']['site_publications'];
                $purged['site_releases'] += $res['purged']['site_releases'];
                $purged['generations'] += $res['purged']['generations'];
            }
        }

        if (Schema::hasTable('site_publications')) {
            $remainingPubs = SitePublication::query()->where('tenant_id', $tenantId)->get();
            foreach ($remainingPubs as $pub) {
                $publicationsForKv[] = new SitePublication([
                    'slug' => $pub->slug,
                    'parent_host' => $pub->parent_host,
                ]);
            }
            $purged['site_publications'] += DB::table('site_publications')
                ->where('tenant_id', $tenantId)
                ->delete();
        }

        if (Schema::hasTable('site_releases')) {
            $purged['site_releases'] += DB::table('site_releases')
                ->where('tenant_id', $tenantId)
                ->delete();
        }

        if (Schema::hasTable('support_tickets')) {
            $ticketIds = DB::table('support_tickets')
                ->where('tenant_id', $tenantId)
                ->pluck('id')
                ->all();
            if ($ticketIds !== [] && Schema::hasTable('support_ticket_messages')) {
                DB::table('support_ticket_messages')->whereIn('ticket_id', $ticketIds)->delete();
            }
            $purged['support_tickets'] = DB::table('support_tickets')
                ->where('tenant_id', $tenantId)
                ->delete();
        }

        if (Schema::hasTable('billing_checkout_sessions')) {
            $purged['billing_checkout_sessions'] = DB::table('billing_checkout_sessions')
                ->where('tenant_id', $tenantId)
                ->delete();
        }

        if (Schema::hasTable('billing_recurring_consents')) {
            $purged['billing_recurring_consents'] = DB::table('billing_recurring_consents')
                ->where('tenant_id', $tenantId)
                ->delete();
        }

        if (Schema::hasTable('subscriptions')) {
            $purged['subscriptions'] = DB::table('subscriptions')
                ->where('tenant_id', $tenantId)
                ->delete();
        }

        if (Schema::hasTable('media_assets')) {
            $purged['media_assets'] = DB::table('media_assets')
                ->where('tenant_id', $tenantId)
                ->delete();
        }

        foreach (['tenant_bandwidth_daily', 'tenant_hosting_usage', 'tenant_hosting_usage_monthly'] as $table) {
            if (Schema::hasTable($table)) {
                DB::table($table)->where('tenant_id', $tenantId)->delete();
            }
        }

        $purged['memberships'] = Schema::hasTable('tenant_memberships')
            ? TenantMembership::query()->where('tenant_id', $tenantId)->delete()
            : 0;

        $tenant->delete();

        return [
            'publications_for_kv' => $publicationsForKv,
            'purged' => $purged,
        ];
    }

    public function countActiveGenerationsForTenant(string $tenantId): int
    {
        if (! Schema::hasTable('projects') || ! Schema::hasTable('generations')) {
            return 0;
        }

        $projectIds = DB::table('projects')
            ->where('tenant_id', $tenantId)
            ->pluck('project_id')
            ->all();

        if ($projectIds === []) {
            return 0;
        }

        return DB::table('generations')
            ->whereIn('project_id', $projectIds)
            ->whereIn(DB::raw('LOWER(status)'), ['queued', 'processing', 'running'])
            ->count();
    }

    public function deleteBusinessAccount(User $actor, Tenant $tenant, ?string $reason = null, bool $force = false): void
    {
        $this->authorizer->authorizeSuperAdmin($actor);

        $normalizedReason = $reason !== null ? trim($reason) : '';
        if ($force && mb_strlen($normalizedReason) < 3) {
            throw ValidationException::withMessages([
                'reason' => ['Sebab pemadaman paksa wajib diisi (sekurang-kurangnya 3 aksara).'],
            ]);
        }

        $eligibility = $this->deletionEligibility($tenant);
        if (! $force && ! $eligibility['can_delete']) {
            throw ValidationException::withMessages([
                'tenant' => $eligibility['blocking_reasons'],
            ]);
        }
        if ($force && ! $eligibility['can_force_delete']) {
            throw ValidationException::withMessages([
                'tenant' => $eligibility['force_blocking_reasons'],
            ]);
        }

        $publicationsForKv = DB::transaction(function () use ($actor, $tenant, $normalizedReason, $force): array {
            $freshTenant = Tenant::query()->whereKey($tenant->getKey())->lockForUpdate()->firstOrFail();
            $freshEligibility = $this->deletionEligibility($freshTenant);
            if (! $force && ! $freshEligibility['can_delete']) {
                throw ValidationException::withMessages([
                    'tenant' => $freshEligibility['blocking_reasons'],
                ]);
            }
            if ($force && ! $freshEligibility['can_force_delete']) {
                throw ValidationException::withMessages([
                    'tenant' => $freshEligibility['force_blocking_reasons'],
                ]);
            }

            $tenantId = (string) $freshTenant->getKey();
            $tenantName = $freshTenant->name;
            $tenantSlug = $freshTenant->slug;

            if ($force) {
                $res = $this->purgeTenantRecordsInTransaction($freshTenant);
                $this->auditRecorder->recordTenantDeleted($actor, $tenantId, [
                    'name' => $tenantName,
                    'slug' => $tenantSlug,
                    'force' => true,
                    'reason' => $normalizedReason,
                    'purged' => $res['purged'],
                ]);

                return $res['publications_for_kv'];
            }

            $removedMemberships = TenantMembership::query()
                ->where('tenant_id', $tenantId)
                ->delete();

            $freshTenant->delete();

            $metadata = [
                'name' => $tenantName,
                'slug' => $tenantSlug,
                'removed_memberships_count' => $removedMemberships,
            ];
            if ($normalizedReason !== '') {
                $metadata['reason'] = $normalizedReason;
            }

            $this->auditRecorder->recordTenantDeleted($actor, $tenantId, $metadata);

            return [];
        });

        $this->projectService->removePublicationsFromKv($publicationsForKv);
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
