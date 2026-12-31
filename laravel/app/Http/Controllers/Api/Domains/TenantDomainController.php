<?php

namespace App\Http\Controllers\Api\Domains;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\TenantCustomDomain;
use App\Services\Domains\CustomDomainService;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SitePublish\SitePublishHost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Throwable;

class TenantDomainController extends Controller
{
    public function overview(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        CustomDomainService $domains,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $tenantId = (string) $tenant->getKey();
        $planCode = $domains->resolvePlanCode($tenantId);
        $limits = $domains->limitsForPlan($planCode);
        $parentHost = SitePublishHost::parentHost();

        $projects = Project::query()
            ->where('tenant_id', $tenantId)
            ->orderByDesc('created_at')
            ->get();

        $projectIds = $projects->pluck('project_id')->all();

        $publicationsByProject = [];
        $latestReleaseByProject = [];
        $projectNames = [];

        foreach ($projects as $project) {
            $projectNames[$project->project_id] = $project->display_name;
        }

        if ($projectIds !== []) {
            $publications = SitePublication::query()
                ->whereIn('project_id', $projectIds)
                ->get();
            foreach ($publications as $pub) {
                $publicationsByProject[$pub->project_id] = $pub;
            }

            $releases = SiteRelease::query()
                ->whereIn('project_id', $projectIds)
                ->orderByDesc('created_at')
                ->get(['id', 'project_id', 'created_at']);
            foreach ($releases as $rel) {
                if (! isset($latestReleaseByProject[$rel->project_id])) {
                    $latestReleaseByProject[$rel->project_id] = (string) $rel->id;
                }
            }
        }

        $serializedProjects = $projects->map(function (Project $project) use ($publicationsByProject, $latestReleaseByProject): array {
            $pub = $publicationsByProject[$project->project_id] ?? null;

            return [
                'project_id' => $project->project_id,
                'display_name' => $project->display_name,
                'latest_release_id' => $pub?->active_release_id ?? ($latestReleaseByProject[$project->project_id] ?? null),
                'publication' => $pub === null ? null : [
                    'published' => $pub->active_release_id !== null,
                    'slug' => (string) $pub->slug,
                    'parent_host' => (string) $pub->parent_host,
                    'active_release_id' => $pub->active_release_id,
                    'site_url' => $pub->publicBaseUrl().'/',
                ],
            ];
        })->values()->all();

        $customDomainRows = TenantCustomDomain::query()
            ->where('tenant_id', $tenantId)
            ->orderByDesc('created_at')
            ->get();

        $serializedDomains = $customDomainRows->map(
            fn (TenantCustomDomain $row): array => $this->serializeDomain($row, $domains, $projectNames, $publicationsByProject),
        )->values()->all();

        return response()->json([
            'plan_code' => $planCode,
            'limits' => $limits,
            'parent_host' => $parentHost,
            'target_ip' => (string) config('domains.target_ip', '51.79.170.224'),
            'target_cname' => (string) config('domains.target_cname', 'custom.gosme.my'),
            'projects' => $serializedProjects,
            'custom_domains' => $serializedDomains,
        ]);
    }

    public function storeCustomDomain(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CustomDomainService $domains,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $tenantId = (string) $tenant->getKey();
        $planCode = $domains->resolvePlanCode($tenantId);
        $limits = $domains->limitsForPlan($planCode);

        if ($limits['max_custom_domains'] <= 0) {
            return response()->json([
                'code' => 'custom_domain_plan_required',
                'message' => 'Custom Domain tersedia bermula Pelan Grow, GOSME Suite (Pro) dan Elite. Sila naik taraf pelan anda.',
            ], 403);
        }

        $currentCount = TenantCustomDomain::query()->where('tenant_id', $tenantId)->count();
        if ($currentCount >= $limits['max_custom_domains']) {
            return response()->json([
                'code' => 'custom_domain_limit_reached',
                'message' => "Had Custom Domain untuk pelan anda telah penuh ({$currentCount}/{$limits['max_custom_domains']}). Padam domain lama atau naik taraf pelan.",
            ], 409);
        }

        $validated = $request->validate([
            'domain' => ['required', 'string', 'max:253'],
            'project_id' => ['required', 'string', 'max:64'],
            'dns_provider' => ['sometimes', Rule::in(['cloudflare', 'registrar_dns'])],
        ]);

        $authorizer->assertUserOwnsProjectId($request->user(), (string) $validated['project_id']);

        $normalized = $domains->normalizeDomain((string) $validated['domain']);
        if ($normalized === null) {
            return response()->json([
                'message' => 'Nama domain tidak sah. Masukkan domain milik anda seperti kedaisaya.com atau shop.kedaisaya.com (bukan subdomain gosme.my).',
            ], 422);
        }

        $exists = TenantCustomDomain::query()->where('domain', $normalized)->exists();
        if ($exists) {
            return response()->json([
                'message' => "Domain {$normalized} sudah disambungkan pada akaun lain atau sudah wujud dalam senarai anda.",
            ], 422);
        }

        $record = TenantCustomDomain::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantId,
            'project_id' => (string) $validated['project_id'],
            'domain' => $normalized,
            'dns_provider' => (string) ($validated['dns_provider'] ?? 'cloudflare'),
            'verification_token' => 'gosme-verify-'.Str::lower(Str::random(24)),
            'status' => 'pending_dns',
            'ssl_status' => 'pending',
            'created_by_user_id' => (string) $request->user()->getKey(),
        ]);

        // Best-effort initial DNS check if user already configured records beforehand.
        try {
            $record = $domains->verifyDns($record);
        } catch (Throwable) {
            // Keep pending_dns status safely.
        }

        $project = Project::query()->where('project_id', $record->project_id)->first();
        $pub = SitePublication::query()->where('project_id', $record->project_id)->first();

        return response()->json([
            'domain' => $this->serializeDomain(
                $record,
                $domains,
                $project ? [$project->project_id => $project->display_name] : [],
                $pub ? [$pub->project_id => $pub] : [],
            ),
            'message' => $record->status === 'active'
                ? "Domain {$normalized} berjaya disambung dan disahkan!"
                : "Domain {$normalized} ditambah. Sila tetapkan rekod DNS di bawah dan klik 'Semak Pengesahan DNS'.",
        ], 201);
    }

    public function updateCustomDomain(
        Request $request,
        string $id,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CustomDomainService $domains,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $record = TenantCustomDomain::query()
            ->where('id', $id)
            ->where('tenant_id', (string) $tenant->getKey())
            ->firstOrFail();

        $validated = $request->validate([
            'project_id' => ['sometimes', 'string', 'max:64'],
            'dns_provider' => ['sometimes', Rule::in(['cloudflare', 'registrar_dns'])],
        ]);

        if (isset($validated['project_id'])) {
            $authorizer->assertUserOwnsProjectId($request->user(), (string) $validated['project_id']);
            $record->project_id = (string) $validated['project_id'];
        }

        if (isset($validated['dns_provider'])) {
            $record->dns_provider = (string) $validated['dns_provider'];
        }

        $record->save();

        $project = Project::query()->where('project_id', $record->project_id)->first();
        $pub = SitePublication::query()->where('project_id', $record->project_id)->first();

        return response()->json([
            'domain' => $this->serializeDomain(
                $record->fresh() ?? $record,
                $domains,
                $project ? [$project->project_id => $project->display_name] : [],
                $pub ? [$pub->project_id => $pub] : [],
            ),
            'message' => 'Tetapan domain dikemas kini.',
        ]);
    }

    public function verifyCustomDomain(
        Request $request,
        string $id,
        PersonalTenantResolver $tenantResolver,
        CustomDomainService $domains,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $record = TenantCustomDomain::query()
            ->where('id', $id)
            ->where('tenant_id', (string) $tenant->getKey())
            ->firstOrFail();

        $updated = $domains->verifyDns($record);
        $check = is_array($updated->last_dns_check_json) ? $updated->last_dns_check_json : [];

        $project = Project::query()->where('project_id', $updated->project_id)->first();
        $pub = SitePublication::query()->where('project_id', $updated->project_id)->first();

        return response()->json([
            'verified' => $updated->status === 'active',
            'message' => (string) ($check['message'] ?? ($updated->status === 'active' ? 'DNS berjaya disahkan.' : 'Rekod DNS belum dikesan.')),
            'domain' => $this->serializeDomain(
                $updated,
                $domains,
                $project ? [$project->project_id => $project->display_name] : [],
                $pub ? [$pub->project_id => $pub] : [],
            ),
        ]);
    }

    public function destroyCustomDomain(
        Request $request,
        string $id,
        PersonalTenantResolver $tenantResolver,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $record = TenantCustomDomain::query()
            ->where('id', $id)
            ->where('tenant_id', (string) $tenant->getKey())
            ->firstOrFail();

        $record->delete();

        return response()->json([
            'deleted' => true,
        ]);
    }

    /**
     * @param  array<string, string>  $projectNames
     * @param  array<string, SitePublication>  $publicationsByProject
     * @return array<string, mixed>
     */
    private function serializeDomain(
        TenantCustomDomain $row,
        CustomDomainService $domains,
        array $projectNames,
        array $publicationsByProject,
    ): array {
        $pub = $publicationsByProject[$row->project_id] ?? null;

        return [
            'id' => (string) $row->id,
            'project_id' => (string) $row->project_id,
            'target_project_name' => $projectNames[$row->project_id] ?? $row->project_id,
            'target_site_url' => $pub?->active_release_id !== null ? $pub->publicBaseUrl().'/' : null,
            'domain' => (string) $row->domain,
            'is_apex' => $domains->isApexDomain((string) $row->domain),
            'dns_provider' => (string) $row->dns_provider,
            'status' => (string) $row->status,
            'ssl_status' => (string) $row->ssl_status,
            'verification_token' => (string) $row->verification_token,
            'dns_instructions' => $domains->dnsInstructionsFor($row),
            'last_dns_check' => $row->last_dns_check_json,
            'last_checked_at' => $row->last_checked_at?->toIso8601String(),
            'verified_at' => $row->verified_at?->toIso8601String(),
            'created_at' => $row->created_at?->toIso8601String(),
        ];
    }
}
