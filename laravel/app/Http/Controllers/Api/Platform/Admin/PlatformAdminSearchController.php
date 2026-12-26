<?php
// pragma: allowlist secret

declare(strict_types=1);

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Platform\PlatformAuthorizer;
use App\Support\Platform\PlatformPermission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class PlatformAdminSearchController extends Controller // pragma: allowlist secret
{
    public function __invoke(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $rawQuery = trim((string) $request->query('q', ''));
        if (mb_strlen($rawQuery) < 2) {
            return response()->json([
                'data' => [
                    'query' => $rawQuery,
                    'customers' => [],
                    'business_accounts' => [],
                    'websites' => [],
                ],
            ]);
        }

        $needle = '%'.Str::lower($rawQuery).'%';
        $user = $request->user();

        $customers = [];
        if ($authorizer->hasPermission($user, PlatformPermission::UsersView)) {
            $customers = User::query()
                ->where(function ($query) use ($needle): void {
                    $query->whereRaw('LOWER(email) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(name) LIKE ?', [$needle]);
                })
                ->orderByDesc('created_at')
                ->limit(5)
                ->get(['id', 'name', 'email', 'account_status'])
                ->map(static fn (User $u): array => [
                    'id' => $u->getKey(),
                    'name' => $u->name,
                    'email' => $u->email,
                    'account_status' => $u->getAttribute('account_status') ?? 'active',
                    'href' => '/users/'.$u->getKey(),
                ])
                ->values()
                ->all();
        }

        $businessAccounts = [];
        if ($authorizer->hasPermission($user, PlatformPermission::TenantsView)) {
            $businessAccounts = Tenant::query()
                ->where(function ($query) use ($needle): void {
                    $query->whereRaw('LOWER(name) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(slug) LIKE ?', [$needle]);
                })
                ->orderByDesc('created_at')
                ->limit(5)
                ->get(['id', 'name', 'slug', 'status'])
                ->map(static fn (Tenant $t): array => [
                    'id' => $t->getKey(),
                    'name' => $t->name,
                    'slug' => $t->slug,
                    'status' => $t->status,
                    'href' => '/tenants/'.$t->getKey(),
                ])
                ->values()
                ->all();
        }

        $websites = [];
        if ($authorizer->hasPermission($user, PlatformPermission::ProjectsView)) {
            $matchedPubProjectIds = [];
            if (Schema::hasTable('site_publications')) {
                $matchedPubProjectIds = SitePublication::query()
                    ->whereRaw('LOWER(slug) LIKE ?', [$needle])
                    ->pluck('project_id')
                    ->all();
            }

            $projects = Project::query()
                ->with('tenant:id,name')
                ->where(function ($query) use ($needle, $matchedPubProjectIds): void {
                    $query->whereRaw('LOWER(display_name) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(project_id) LIKE ?', [$needle]);
                    if ($matchedPubProjectIds !== []) {
                        $query->orWhereIn('project_id', $matchedPubProjectIds);
                    }
                })
                ->orderByDesc('created_at')
                ->limit(5)
                ->get(['project_id', 'tenant_id', 'display_name']);

            $pubsByProject = collect();
            if ($projects->isNotEmpty() && Schema::hasTable('site_publications')) {
                $pubsByProject = SitePublication::query()
                    ->whereIn('project_id', $projects->pluck('project_id'))
                    ->get(['project_id', 'slug', 'parent_host', 'active_release_id'])
                    ->keyBy('project_id');
            }

            $websites = $projects->map(static function (Project $p) use ($pubsByProject): array {
                /** @var SitePublication|null $pub */
                $pub = $pubsByProject->get($p->project_id);
                $isPublished = $pub !== null && $pub->active_release_id !== null;

                return [
                    'project_id' => $p->project_id,
                    'display_name' => $p->display_name,
                    'tenant_id' => $p->tenant_id,
                    'tenant_name' => $p->tenant?->name,
                    'publication_status' => $isPublished ? 'published' : 'draft',
                    'public_url' => $isPublished ? $pub->publicBaseUrl() : null,
                    'href' => '/projects?tenantId='.$p->tenant_id,
                ];
            })->values()->all();
        }

        return response()->json([
            'data' => [
                'query' => $rawQuery,
                'customers' => $customers,
                'business_accounts' => $businessAccounts,
                'websites' => $websites,
            ],
        ]);
    }
}
