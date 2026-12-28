<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Console\Commands\PlatformBootstrapSuperAdmin;
use App\Models\PlatformStaff;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Support\Platform\PlatformRole;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Throwable;

class PlatformCustomerUserService
{
    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
        private PlatformTenantAdminService $tenantService,
        private PlatformProjectAdminService $projectService,
        private PlatformAuthorizer $authorizer,
    ) {}

    /**
     * @param  array{name: string, email: string, password: string, mark_email_verified?: bool, send_verification_email?: bool}  $input
     */
    public function createCustomer(User $actor, array $input): User
    {
        $normalizedEmail = User::normalizeEmail((string) $input['email']);
        if (User::findByEmail($normalizedEmail) !== null) {
            throw ValidationException::withMessages([
                'email' => ['E-mel ini sudah didaftarkan.'],
            ]);
        }

        $markVerified = ! empty($input['mark_email_verified']);
        $sendVerification = ! $markVerified && ! empty($input['send_verification_email']);

        $user = DB::transaction(function () use ($actor, $input, $normalizedEmail, $markVerified): User {
            $created = User::query()->create([
                'name' => trim((string) $input['name']),
                'email' => $normalizedEmail,
                'password' => Hash::make((string) $input['password']),
            ]);

            $attributes = ['account_status' => 'active'];
            if ($markVerified) {
                $attributes['email_verified_at'] = now();
            }
            $created->forceFill($attributes)->save();

            $this->auditRecorder->recordCustomerUserCreated($actor, $created, [
                'email' => $created->email,
                'email_verified' => $created->email_verified_at !== null,
            ]);

            return $created->fresh();
        });

        if ($sendVerification) {
            try {
                $user->sendEmailVerificationNotification();
            } catch (Throwable $exception) {
                report($exception);
            }
        }

        return $user;
    }

    public function updateProfile(User $actor, User $target, string $name): User
    {
        if ($this->isProtectedSuperAdminUser($target) && ! $this->isActorActiveSuperAdmin($actor)) {
            $this->rejectProtectedSuperAdminAttempt($actor, 'customer.user.update', $target);
        }

        return DB::transaction(function () use ($actor, $target, $name): User {
            $target->name = $name;
            $target->save();

            $this->auditRecorder->recordCustomerUserUpdated($actor, $target, ['name' => $name]);

            return $target->fresh();
        });
    }

    public function suspend(User $actor, User $target, ?string $reason = null): User
    {
        if ($this->isProtectedSuperAdminUser($target)) {
            $this->rejectProtectedSuperAdminAttempt($actor, 'customer.user.suspend', $target);
        }

        if ($actor->is($target)) {
            throw ValidationException::withMessages([
                'user' => ['Cannot suspend your own account through this endpoint.'],
            ]);
        }

        return DB::transaction(function () use ($actor, $target, $reason): User {
            $target->forceFill(['account_status' => 'suspended'])->save();
            $target->tokens()->delete();
            $this->auditRecorder->recordCustomerUserSuspended($actor, $target, $reason);

            return $target->fresh();
        });
    }

    public function unsuspend(User $actor, User $target, ?string $reason = null): User
    {
        return DB::transaction(function () use ($actor, $target, $reason): User {
            $target->forceFill(['account_status' => 'active'])->save();
            $this->auditRecorder->recordCustomerUserUnsuspended($actor, $target, $reason);

            return $target->fresh();
        });
    }

    /**
     * @return array{
     *     can_delete: bool,
     *     can_force_delete: bool,
     *     is_protected_super_admin: bool,
     *     blocking_reasons: list<string>,
     *     force_blocking_reasons: list<string>,
     *     counts: array{
     *         business_accounts: int,
     *         websites: int,
     *         published_websites: int,
     *         site_releases: int,
     *         subscriptions: int,
     *         payment_records: int,
     *         support_tickets: int,
     *         platform_staff: int,
     *         audit_actor_events: int
     *     }
     * }
     */
    public function deletionEligibility(User $target, ?User $actor = null): array
    {
        $userId = (string) $target->getKey();
        $isProtected = $this->isProtectedSuperAdminUser($target);
        $blockingReasons = [];
        $forceBlockingReasons = [];

        if ($isProtected) {
            $msg = 'Akaun Super Admin terlindung tidak boleh dipadam.';
            $blockingReasons[] = $msg;
            $forceBlockingReasons[] = $msg;
        }

        if ($actor !== null && $actor->is($target)) {
            $msg = 'Anda tidak boleh memadam akaun anda sendiri.';
            $blockingReasons[] = $msg;
            $forceBlockingReasons[] = $msg;
        }

        $platformStaffCount = Schema::hasTable('platform_staff')
            ? DB::table('platform_staff')->where('user_id', $userId)->count()
            : 0;
        if ($platformStaffCount > 0) {
            $msg = 'Akaun ini mempunyai rekod staf pentadbir platform. Urus melalui modul Pasukan Admin.';
            $blockingReasons[] = $msg;
            $forceBlockingReasons[] = $msg;
        }

        $auditActorCount = Schema::hasTable('platform_audit_events')
            ? DB::table('platform_audit_events')->where('actor_user_id', $userId)->count()
            : 0;
        if ($auditActorCount > 0) {
            $msg = 'Akaun ini mempunyai rekod audit pentadbir yang wajib dipelihara.';
            $blockingReasons[] = $msg;
            $forceBlockingReasons[] = $msg;
        }

        $tenantIds = Schema::hasTable('tenant_memberships')
            ? TenantMembership::query()
                ->where('user_id', $userId)
                ->pluck('tenant_id')
                ->unique()
                ->values()
                ->all()
            : [];

        $businessAccountsCount = Schema::hasTable('tenant_memberships')
            ? TenantMembership::query()->where('user_id', $userId)->count()
            : 0;

        $activeGensInSoleTenants = 0;
        foreach ($tenantIds as $tid) {
            $otherMembers = TenantMembership::query()
                ->where('tenant_id', $tid)
                ->where('user_id', '!=', $userId)
                ->count();
            if ($otherMembers === 0) {
                $activeGensInSoleTenants += $this->tenantService->countActiveGenerationsForTenant((string) $tid);
            }
        }
        if ($activeGensInSoleTenants > 0) {
            $forceBlockingReasons[] = 'Pelanggan mempunyai laman web yang sedang dalam proses penjanaan aktif.';
        }

        $websitesCount = 0;
        if (Schema::hasTable('projects')) {
            $websitesCount = DB::table('projects')
                ->where(function ($query) use ($userId, $tenantIds): void {
                    $query->where('created_by_user_id', $userId);
                    if ($tenantIds !== []) {
                        $query->orWhereIn('tenant_id', $tenantIds);
                    }
                })
                ->count();
        }

        $publishedWebsitesCount = 0;
        if (Schema::hasTable('site_publications')) {
            $publishedWebsitesCount = DB::table('site_publications')
                ->where(function ($query) use ($userId, $tenantIds): void {
                    $query->where('created_by_user_id', $userId);
                    if ($tenantIds !== []) {
                        $query->orWhereIn('tenant_id', $tenantIds);
                    }
                })
                ->count();
        }

        $siteReleasesCount = 0;
        if (Schema::hasTable('site_releases')) {
            $siteReleasesCount = DB::table('site_releases')
                ->where(function ($query) use ($userId, $tenantIds): void {
                    $query->where('created_by_user_id', $userId);
                    if ($tenantIds !== []) {
                        $query->orWhereIn('tenant_id', $tenantIds);
                    }
                })
                ->count();
        }

        $subscriptionsCount = 0;
        if (Schema::hasTable('subscriptions') && $tenantIds !== []) {
            $subscriptionsCount = DB::table('subscriptions')
                ->whereIn('tenant_id', $tenantIds)
                ->count();
        }

        $paymentRecordsCount = 0;
        if (Schema::hasTable('billing_checkout_sessions')) {
            $paymentRecordsCount += DB::table('billing_checkout_sessions')
                ->where(function ($query) use ($userId, $tenantIds): void {
                    $query->where('user_id', $userId);
                    if ($tenantIds !== []) {
                        $query->orWhereIn('tenant_id', $tenantIds);
                    }
                })
                ->count();
        }
        if (Schema::hasTable('billing_recurring_consents')) {
            $paymentRecordsCount += DB::table('billing_recurring_consents')
                ->where(function ($query) use ($userId, $tenantIds): void {
                    $query->where('user_id', $userId);
                    if ($tenantIds !== []) {
                        $query->orWhereIn('tenant_id', $tenantIds);
                    }
                })
                ->count();
        }

        $supportTicketsCount = 0;
        if (Schema::hasTable('support_tickets')) {
            $supportTicketsCount = DB::table('support_tickets')
                ->where(function ($query) use ($userId, $tenantIds): void {
                    $query->where('user_id', $userId);
                    if ($tenantIds !== []) {
                        $query->orWhereIn('tenant_id', $tenantIds);
                    }
                })
                ->count();
        }

        if ($publishedWebsitesCount > 0) {
            $blockingReasons[] = 'Pelanggan mempunyai laman web aktif / diterbitkan.';
        }
        if ($websitesCount > 0) {
            $blockingReasons[] = 'Pelanggan masih mempunyai rekod laman web berkaitan.';
        }
        if ($siteReleasesCount > 0) {
            $blockingReasons[] = 'Pelanggan mempunyai rekod keluaran laman web.';
        }
        if ($subscriptionsCount > 0) {
            $blockingReasons[] = 'Pelanggan mempunyai rekod langganan yang mesti dipelihara.';
        }
        if ($paymentRecordsCount > 0) {
            $blockingReasons[] = 'Pelanggan mempunyai rekod pembayaran atau persetujuan bil yang mesti dipelihara.';
        }
        if ($businessAccountsCount > 0) {
            $blockingReasons[] = 'Pelanggan masih dikaitkan dengan Akaun Perniagaan. Gunakan Nyahaktifkan Akaun sebagai tindakan lalai.';
        }
        if ($supportTicketsCount > 0) {
            $blockingReasons[] = 'Pelanggan mempunyai rekod tiket sokongan berkaitan.';
        }

        return [
            'can_delete' => $blockingReasons === [],
            'can_force_delete' => $forceBlockingReasons === [],
            'is_protected_super_admin' => $isProtected,
            'blocking_reasons' => $blockingReasons,
            'force_blocking_reasons' => $forceBlockingReasons,
            'counts' => [
                'business_accounts' => $businessAccountsCount,
                'websites' => $websitesCount,
                'published_websites' => $publishedWebsitesCount,
                'site_releases' => $siteReleasesCount,
                'subscriptions' => $subscriptionsCount,
                'payment_records' => $paymentRecordsCount,
                'support_tickets' => $supportTicketsCount,
                'platform_staff' => $platformStaffCount,
                'audit_actor_events' => $auditActorCount,
            ],
        ];
    }

    public function deleteCustomer(User $actor, User $target, ?string $reason = null, bool $force = false): void
    {
        if ($this->isProtectedSuperAdminUser($target)) {
            $this->rejectProtectedSuperAdminAttempt($actor, 'customer.user.delete', $target);
        }

        $this->authorizer->authorizeSuperAdmin($actor);

        $normalizedReason = $reason !== null ? trim($reason) : '';
        if ($force && mb_strlen($normalizedReason) < 3) {
            throw ValidationException::withMessages([
                'reason' => ['Sebab pemadaman paksa wajib diisi (sekurang-kurangnya 3 aksara).'],
            ]);
        }

        $eligibility = $this->deletionEligibility($target, $actor);
        if (! $force && ! $eligibility['can_delete']) {
            throw ValidationException::withMessages([
                'user' => $eligibility['blocking_reasons'],
            ]);
        }
        if ($force && ! $eligibility['can_force_delete']) {
            throw ValidationException::withMessages([
                'user' => $eligibility['force_blocking_reasons'],
            ]);
        }

        $publicationsForKv = DB::transaction(function () use ($actor, $target, $normalizedReason, $force): array {
            $freshTarget = User::query()->whereKey($target->getKey())->lockForUpdate()->firstOrFail();
            if ($this->isProtectedSuperAdminUser($freshTarget)) {
                $this->rejectProtectedSuperAdminAttempt($actor, 'customer.user.delete', $freshTarget);
            }

            $freshEligibility = $this->deletionEligibility($freshTarget, $actor);
            if (! $force && ! $freshEligibility['can_delete']) {
                throw ValidationException::withMessages([
                    'user' => $freshEligibility['blocking_reasons'],
                ]);
            }
            if ($force && ! $freshEligibility['can_force_delete']) {
                throw ValidationException::withMessages([
                    'user' => $freshEligibility['force_blocking_reasons'],
                ]);
            }

            $targetId = (string) $freshTarget->getKey();
            $targetEmail = $freshTarget->email;
            $targetName = $freshTarget->name;
            $publicationsForKv = [];
            $purged = [
                'sole_tenants' => 0,
                'detached_memberships' => 0,
                'projects' => 0,
                'site_publications' => 0,
                'site_releases' => 0,
                'generations' => 0,
                'support_tickets' => 0,
            ];

            if ($force) {
                $tenantIds = Schema::hasTable('tenant_memberships')
                    ? TenantMembership::query()
                        ->where('user_id', $targetId)
                        ->pluck('tenant_id')
                        ->unique()
                        ->values()
                        ->all()
                    : [];

                foreach ($tenantIds as $tid) {
                    $otherMemberId = TenantMembership::query()
                        ->where('tenant_id', $tid)
                        ->where('user_id', '!=', $targetId)
                        ->value('user_id');

                    if ($otherMemberId === null) {
                        $tenant = Tenant::query()->whereKey($tid)->first();
                        if ($tenant !== null) {
                            $res = $this->tenantService->purgeTenantRecordsInTransaction($tenant);
                            $publicationsForKv = array_merge($publicationsForKv, $res['publications_for_kv']);
                            $purged['sole_tenants']++;
                            $purged['projects'] += $res['purged']['projects'];
                            $purged['site_publications'] += $res['purged']['site_publications'];
                            $purged['site_releases'] += $res['purged']['site_releases'];
                            $purged['generations'] += $res['purged']['generations'];
                            $purged['support_tickets'] += $res['purged']['support_tickets'];
                        }
                    } else {
                        // Preserve shared tenant websites/publications by reassigning created_by_user_id before user deletion.
                        if (Schema::hasTable('site_publications')) {
                            DB::table('site_publications')
                                ->where('tenant_id', $tid)
                                ->where('created_by_user_id', $targetId)
                                ->update(['created_by_user_id' => $otherMemberId]);
                        }
                        if (Schema::hasTable('site_releases')) {
                            DB::table('site_releases')
                                ->where('tenant_id', $tid)
                                ->where('created_by_user_id', $targetId)
                                ->update(['created_by_user_id' => $otherMemberId]);
                        }
                        $purged['detached_memberships'] += TenantMembership::query()
                            ->where('tenant_id', $tid)
                            ->where('user_id', $targetId)
                            ->delete();
                    }
                }

                if (Schema::hasTable('projects')) {
                    DB::table('projects')
                        ->where('created_by_user_id', $targetId)
                        ->update(['created_by_user_id' => null]);
                }

                if (Schema::hasTable('support_tickets')) {
                    $ticketIds = DB::table('support_tickets')->where('user_id', $targetId)->pluck('id')->all();
                    if ($ticketIds !== [] && Schema::hasTable('support_ticket_messages')) {
                        DB::table('support_ticket_messages')->whereIn('ticket_id', $ticketIds)->delete();
                    }
                    $purged['support_tickets'] += DB::table('support_tickets')->where('user_id', $targetId)->delete();
                }

                if (Schema::hasTable('billing_checkout_sessions')) {
                    DB::table('billing_checkout_sessions')->where('user_id', $targetId)->delete();
                }
                if (Schema::hasTable('billing_recurring_consents')) {
                    DB::table('billing_recurring_consents')->where('user_id', $targetId)->delete();
                }
                if (Schema::hasTable('password_reset_tokens')) {
                    DB::table('password_reset_tokens')->where('email', $targetEmail)->delete();
                }
            }

            $freshTarget->tokens()->delete();
            $freshTarget->delete();

            $metadata = array_filter([
                'email' => $targetEmail,
                'name' => $targetName,
                'force' => $force ? true : null,
                'reason' => $normalizedReason !== '' ? $normalizedReason : null,
                'purged' => $force ? $purged : null,
            ], static fn ($value): bool => $value !== null);

            $this->auditRecorder->recordCustomerUserDeleted($actor, $targetId, $metadata);

            return $publicationsForKv;
        });

        $this->projectService->removePublicationsFromKv($publicationsForKv);
    }

    public function isProtectedSuperAdminUser(User $target): bool
    {
        $designated = User::normalizeEmail(PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL);
        if (User::normalizeEmail((string) $target->email) === $designated) {
            return true;
        }

        return PlatformStaff::query()
            ->where('user_id', $target->getKey())
            ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
            ->exists();
    }

    private function isActorActiveSuperAdmin(User $actor): bool
    {
        return PlatformStaff::query()
            ->where('user_id', $actor->getKey())
            ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
            ->where('status', 'active')
            ->exists();
    }

    private function rejectProtectedSuperAdminAttempt(User $actor, string $operation, User $target): never
    {
        try {
            $this->auditRecorder->recordProtectedSuperAdminAttempt(
                $actor,
                $operation,
                'user',
                (string) $target->getKey(),
                ['reason_code' => 'protected_super_admin'],
            );
        } catch (Throwable) {
            // Audit failure must never allow a forbidden action against protected Super Admin.
        }

        abort(response()->json([
            'message' => 'Tindakan terhadap akaun Super Admin terlindung tidak dibenarkan.',
        ], 403));
    }
}