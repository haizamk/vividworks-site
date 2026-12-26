<?php
// pragma: allowlist secret

declare(strict_types=1);

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Platform\PlatformAuthorizer;
use App\Support\Platform\PlatformPermission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Schema;

class PlatformAdminOverviewController extends Controller // pragma: allowlist secret
{
    private const MONTH_LABELS_MS = [
        1 => 'Jan',
        2 => 'Feb',
        3 => 'Mac',
        4 => 'Apr',
        5 => 'Mei',
        6 => 'Jun',
        7 => 'Jul',
        8 => 'Ogo',
        9 => 'Sep',
        10 => 'Okt',
        11 => 'Nov',
        12 => 'Dis',
    ];

    public function __invoke(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $user = $request->user();
        $days = (int) $request->query('days', 30);
        if (! in_array($days, [7, 14, 30], true)) {
            $days = 30;
        }

        $canUsers = $authorizer->hasPermission($user, PlatformPermission::UsersView);
        $canTenants = $authorizer->hasPermission($user, PlatformPermission::TenantsView);
        $canProjects = $authorizer->hasPermission($user, PlatformPermission::ProjectsView);

        $now = Carbon::now();
        $windowStart = $now->copy()->subDays($days - 1)->startOfDay();

        $customers = null;
        $businessAccounts = null;
        $websites = null;
        $pendingActions = [];
        $recentCustomers = [];

        if ($canUsers) {
            $totalUsers = User::query()->count();
            $inactiveUsers = User::query()->where('account_status', '!=', 'active')->count();
            $activeUsers = $totalUsers - $inactiveUsers;
            $unverifiedUsers = User::query()->whereNull('email_verified_at')->count();

            $recentUserDates = User::query()
                ->where('created_at', '>=', $windowStart)
                ->pluck('created_at');

            $customerSeries = $this->buildDailySeries($recentUserDates, $windowStart, $days);

            $customers = [
                'total' => $totalUsers,
                'active' => $activeUsers,
                'inactive' => $inactiveUsers,
                'unverified_email' => $unverifiedUsers,
                'new_in_period' => $recentUserDates->count(),
                'series' => $customerSeries,
            ];

            if ($unverifiedUsers > 0) {
                $pendingActions[] = [
                    'key' => 'unverified_customers',
                    'label' => 'pelanggan menunggu pengesahan e-mel',
                    'count' => $unverifiedUsers,
                    'href' => '/users',
                    'action_label' => 'Semak Pelanggan',
                    'tone' => 'amber',
                ];
            }

            if ($inactiveUsers > 0) {
                $pendingActions[] = [
                    'key' => 'suspended_customers',
                    'label' => 'akaun pelanggan tidak aktif / digantung',
                    'count' => $inactiveUsers,
                    'href' => '/users',
                    'action_label' => 'Urus Pelanggan',
                    'tone' => 'rose',
                ];
            }
        }

        if ($canTenants) {
            $totalTenants = Tenant::query()->count();
            $activeTenants = Tenant::query()->where('status', 'active')->count();
            $suspendedTenants = Tenant::query()->where('status', 'suspended')->count();
            $closedTenants = Tenant::query()->where('status', 'closed')->count();

            $businessAccounts = [
                'total' => $totalTenants,
                'active' => $activeTenants,
                'suspended' => $suspendedTenants,
                'closed' => $closedTenants,
            ];

            if ($suspendedTenants > 0) {
                $pendingActions[] = [
                    'key' => 'suspended_business_accounts',
                    'label' => 'Akaun Perniagaan sedang digantung',
                    'count' => $suspendedTenants,
                    'href' => '/tenants',
                    'action_label' => 'Lihat Akaun Perniagaan',
                    'tone' => 'amber',
                ];
            }
        }

        $publishedProjectIds = [];
        if ($canProjects) {
            $totalProjects = Project::query()->count();
            $projectIds = Project::query()->pluck('project_id');

            if ($projectIds->isNotEmpty() && Schema::hasTable('site_publications')) {
                $publishedProjectIds = SitePublication::query()
                    ->whereIn('project_id', $projectIds)
                    ->whereNotNull('active_release_id')
                    ->pluck('project_id')
                    ->unique()
                    ->values()
                    ->all();
            }

            $publishedCount = count($publishedProjectIds);
            $draftCount = max(0, $totalProjects - $publishedCount);
            $failedGenerationCount = $this->countProjectsWithFailedLatestGeneration($projectIds->all());

            $recentProjectDates = Project::query()
                ->where('created_at', '>=', $windowStart)
                ->pluck('created_at');

            $websites = [
                'total' => $totalProjects,
                'published' => $publishedCount,
                'draft' => $draftCount,
                'failed_generation' => $failedGenerationCount,
                'new_in_period' => $recentProjectDates->count(),
                'series' => $this->buildDailySeries($recentProjectDates, $windowStart, $days),
            ];

            if ($draftCount > 0) {
                $pendingActions[] = [
                    'key' => 'draft_websites',
                    'label' => 'Laman Web belum diterbitkan (Draf)',
                    'count' => $draftCount,
                    'href' => '/projects',
                    'action_label' => 'Urus Laman Web',
                    'tone' => 'cyan',
                ];
            }

            if ($failedGenerationCount > 0) {
                $pendingActions[] = [
                    'key' => 'failed_websites',
                    'label' => 'Laman Web mempunyai penjanaan gagal',
                    'count' => $failedGenerationCount,
                    'href' => '/projects',
                    'action_label' => 'Semak Laman Web',
                    'tone' => 'rose',
                ];
            }
        }

        if ($canUsers) {
            $recentCustomers = $this->loadRecentCustomers(
                $canTenants,
                $canProjects,
                array_fill_keys($publishedProjectIds, true),
            );
        }

        return response()->json([
            'data' => [
                'period_days' => $days,
                'generated_at' => $now->toIso8601String(),
                'permissions' => [
                    'users' => $canUsers,
                    'tenants' => $canTenants,
                    'projects' => $canProjects,
                ],
                'customers' => $customers,
                'business_accounts' => $businessAccounts,
                'websites' => $websites,
                'pending_actions' => $pendingActions,
                'recent_customers' => $recentCustomers,
            ],
        ]);
    }

    /**
     * @param  iterable<int, mixed>  $timestamps
     * @return list<array{date: string, label: string, count: int}>
     */
    private function buildDailySeries(iterable $timestamps, Carbon $windowStart, int $days): array
    {
        $buckets = [];
        for ($i = 0; $i < $days; $i++) {
            $day = $windowStart->copy()->addDays($i);
            $key = $day->format('Y-m-d');
            $monthLabel = self::MONTH_LABELS_MS[(int) $day->format('n')] ?? $day->format('M');
            $buckets[$key] = [
                'date' => $key,
                'label' => $day->format('j').' '.$monthLabel,
                'count' => 0,
            ];
        }

        foreach ($timestamps as $ts) {
            if ($ts === null) {
                continue;
            }
            $dayKey = Carbon::parse($ts)->format('Y-m-d');
            if (array_key_exists($dayKey, $buckets)) {
                $buckets[$dayKey]['count']++;
            }
        }

        return array_values($buckets);
    }

    /**
     * @param  list<string>  $projectIds
     */
    private function countProjectsWithFailedLatestGeneration(array $projectIds): int
    {
        if ($projectIds === [] || ! Schema::hasTable('generations')) {
            return 0;
        }

        $latestByProject = [];
        $rows = Generation::query()
            ->select(['project_id', 'status', 'created_at'])
            ->whereIn('project_id', $projectIds)
            ->orderByDesc('created_at')
            ->get();

        foreach ($rows as $row) {
            if (! array_key_exists($row->project_id, $latestByProject)) {
                $latestByProject[$row->project_id] = strtolower((string) $row->status);
            }
        }

        $failed = 0;
        foreach ($latestByProject as $status) {
            if ($status === 'failed') {
                $failed++;
            }
        }

        return $failed;
    }

    /**
     * @param  array<string, bool>  $publishedMap
     * @return list<array<string, mixed>>
     */
    private function loadRecentCustomers(bool $canTenants, bool $canProjects, array $publishedMap): array
    {
        $latestUsers = User::query()
            ->orderByDesc('created_at')
            ->limit(6)
            ->get(['id', 'name', 'email', 'account_status', 'email_verified_at', 'created_at']);

        if ($latestUsers->isEmpty()) {
            return [];
        }

        $userIds = $latestUsers->pluck('id')->all();
        $membershipsByUser = collect();
        $tenantIds = [];

        if ($canTenants || $canProjects) {
            $memberships = TenantMembership::query()
                ->with('tenant:id,name,status')
                ->whereIn('user_id', $userIds)
                ->orderByDesc('joined_at')
                ->get();

            $membershipsByUser = $memberships->groupBy('user_id');
            $tenantIds = $memberships->pluck('tenant_id')->unique()->values()->all();
        }

        $projectsByTenant = collect();
        if ($canProjects && $tenantIds !== []) {
            $projectsByTenant = Project::query()
                ->whereIn('tenant_id', $tenantIds)
                ->get(['tenant_id', 'project_id'])
                ->groupBy('tenant_id');
        }

        return $latestUsers->map(function (User $u) use ($canTenants, $canProjects, $membershipsByUser, $projectsByTenant, $publishedMap): array {
            $userMemberships = $membershipsByUser->get($u->id, collect());
            $primaryMembership = $userMemberships->first();
            $businessAccount = null;

            if ($canTenants && $primaryMembership?->tenant !== null) {
                $businessAccount = [
                    'id' => $primaryMembership->tenant->id,
                    'name' => $primaryMembership->tenant->name,
                    'status' => $primaryMembership->tenant->status,
                ];
            }

            $websitesCount = null;
            $publishedCount = null;
            $draftCount = null;

            if ($canProjects) {
                $userTenantIds = $userMemberships->pluck('tenant_id')->unique();
                $seenProjects = [];
                $pub = 0;
                foreach ($userTenantIds as $tId) {
                    foreach ($projectsByTenant->get($tId, collect()) as $proj) {
                        if (isset($seenProjects[$proj->project_id])) {
                            continue;
                        }
                        $seenProjects[$proj->project_id] = true;
                        if (isset($publishedMap[$proj->project_id])) {
                            $pub++;
                        }
                    }
                }
                $websitesCount = count($seenProjects);
                $publishedCount = $pub;
                $draftCount = max(0, $websitesCount - $pub);
            }

            return [
                'id' => $u->getKey(),
                'name' => $u->name,
                'email' => $u->email,
                'account_status' => $u->getAttribute('account_status') ?? 'active',
                'email_verified' => $u->email_verified_at !== null,
                'created_at' => $u->created_at?->toIso8601String(),
                'business_account' => $businessAccount,
                'business_accounts_count' => $canTenants ? $userMemberships->count() : null,
                'websites_count' => $websitesCount,
                'published_websites_count' => $publishedCount,
                'draft_websites_count' => $draftCount,
            ];
        })->values()->all();
    }
}
