<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Tenant;
use App\Models\User;
use App\Support\Identity\ProjectIdGenerator;
use App\Support\SitePublish\Cloudflare\SitePublishDeliveryCoordinator;
use App\Support\SitePublish\Cloudflare\SitePublishKvIndex;
use App\Support\SitePublish\SitePublishHost;
use App\Support\SitePublish\SitePublishSlug;
use App\Support\TemplateLab\ProjectTemplatePolicy;
use App\Support\TemplateLab\TenantSubscriptionEntitlementResolver;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class PlatformProjectAdminService // pragma: allowlist secret
{
    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
        private ProjectIdGenerator $projectIdGenerator,
        private TenantSubscriptionEntitlementResolver $entitlementResolver,
        private ProjectTemplatePolicy $templatePolicy,
        private SitePublishDeliveryCoordinator $deliveryCoordinator,
        private PlatformAuthorizer $authorizer,
    ) {}

    /**
     * @param  array{display_name: string, selected_template_id?: ?string, creation_request_id?: ?string}  $input
     */
    public function createForTenant(User $actor, Tenant $tenant, array $input, ?User $createdBy = null): Project
    {
        $entitlement = $this->entitlementResolver->resolveForProjectCreate($tenant->id);
        if (isset($entitlement['errors'])) {
            throw ValidationException::withMessages($entitlement['errors']);
        }

        $templateErrors = $this->templatePolicy->validateProjectCreateTemplate(
            $input['selected_template_id'] ?? null
        );
        if ($templateErrors !== []) {
            throw ValidationException::withMessages($templateErrors);
        }

        $creationRequestId = $input['creation_request_id'] ?? null;
        if ($creationRequestId !== null) {
            $existing = Project::query()
                ->where('tenant_id', $tenant->id)
                ->where('creation_request_id', $creationRequestId)
                ->first();
            if ($existing !== null) {
                return $existing;
            }
        }

        $projectId = $this->projectIdGenerator->generate($tenant);

        return DB::transaction(function () use ($actor, $tenant, $input, $createdBy, $projectId, $creationRequestId): Project {
            try {
                $project = Project::create([
                    'tenant_id' => $tenant->id,
                    'project_id' => $projectId,
                    'public_id' => (string) Str::uuid(),
                    'display_name' => $input['display_name'],
                    'selected_template_id' => $input['selected_template_id'] ?? null,
                    'creation_request_id' => $creationRequestId,
                    'created_by_user_id' => $createdBy?->getKey(),
                ]);
            } catch (QueryException $exception) {
                if ($creationRequestId !== null && $this->isCreationRequestDuplicate($exception)) {
                    $existing = Project::query()
                        ->where('tenant_id', $tenant->id)
                        ->where('creation_request_id', $creationRequestId)
                        ->first();
                    if ($existing !== null) {
                        return $existing;
                    }
                }

                throw $exception;
            }

            $this->auditRecorder->recordProjectCreated($actor, $project);

            return $project;
        });
    }

    /**
     * @param  array{display_name?: string, selected_template_id?: ?string}  $input
     */
    public function updateProject(User $actor, Project $project, array $input): Project
    {
        return DB::transaction(function () use ($actor, $project, $input): Project {
            $changes = [];
            if (array_key_exists('display_name', $input)) {
                $project->display_name = $input['display_name'];
                $changes['display_name'] = $input['display_name'];
            }
            if (array_key_exists('selected_template_id', $input)) {
                $project->selected_template_id = $input['selected_template_id'];
                $changes['selected_template_id'] = $input['selected_template_id'];
            }
            $project->save();
            $this->auditRecorder->recordProjectUpdated($actor, $project, $changes);

            return $project->fresh();
        });
    }

    /**
     * Publish or re-publish an existing project using one of its immutable SiteRelease records.
     *
     * @throws ValidationException
     */
    public function publishProject(
        User $actor,
        Project $project,
        ?string $slugRaw = null,
        ?string $releaseId = null,
        ?string $reason = null,
    ): SitePublication {
        if (! Schema::hasTable('site_releases') || ! Schema::hasTable('site_publications')) {
            throw ValidationException::withMessages([
                'publication' => ['Sistem penerbitan tidak tersedia buat masa ini.'],
            ]);
        }

        $releaseQuery = SiteRelease::query()->where('project_id', $project->project_id);
        if ($releaseId !== null && trim($releaseId) !== '') {
            $release = $releaseQuery->whereKey(trim($releaseId))->first();
            if ($release === null) {
                throw ValidationException::withMessages([
                    'release_id' => ['Keluaran (release) yang dipilih tidak sepadan dengan laman web ini.'],
                ]);
            }
        } else {
            $release = $releaseQuery->orderByDesc('created_at')->first();
            if ($release === null) {
                throw ValidationException::withMessages([
                    'release_id' => ['Laman web belum mempunyai keluaran (release) yang siap diterbitkan.'],
                ]);
            }
        }

        $existingPublication = SitePublication::query()
            ->where('project_id', $project->project_id)
            ->first();

        $previousSlug = $existingPublication?->slug;
        $previousParentHost = $existingPublication?->parent_host;

        if ($slugRaw !== null && trim($slugRaw) !== '') {
            $normalized = SitePublishSlug::normalize($slugRaw);
            if ($normalized !== null) {
                $normalized = SitePublishSlug::withPublicationPrefix($normalized);
            }
            if ($normalized === null) {
                throw ValidationException::withMessages([
                    'slug' => ['Subdomain tidak sah atau dikhaskan. Gunakan huruf kecil, nombor dan sempang sahaja.'],
                ]);
            }
            $slug = $normalized;
        } elseif ($existingPublication !== null && (string) $existingPublication->slug !== '') {
            $slug = (string) $existingPublication->slug;
        } else {
            throw ValidationException::withMessages([
                'slug' => ['Sila masukkan subdomain yang sah untuk menerbitkan laman web ini buat kali pertama.'],
            ]);
        }

        $parentHost = SitePublishHost::parentHost();

        $conflict = SitePublication::query()
            ->where('parent_host', $parentHost)
            ->where('slug', $slug)
            ->where('project_id', '!=', $project->project_id)
            ->exists();
        if ($conflict) {
            throw ValidationException::withMessages([
                'slug' => ['Subdomain ini sudah digunakan oleh laman web lain.'],
            ]);
        }

        $publication = DB::transaction(function () use ($actor, $project, $existingPublication, $slug, $parentHost, $release, $reason): SitePublication {
            $pub = $existingPublication ?? new SitePublication();
            if (! $pub->exists) {
                $pub->id = (string) Str::uuid();
                $pub->tenant_id = $project->tenant_id;
                $pub->project_id = $project->project_id;
                $pub->created_by_user_id = $project->created_by_user_id ?? (string) $actor->getKey();
            }

            $pub->slug = $slug;
            $pub->parent_host = $parentHost;
            $pub->active_release_id = $release->id;
            $pub->save();

            $metadata = [
                'slug' => $pub->slug,
                'parent_host' => $pub->parent_host,
                'release_id' => $release->id,
                'public_url' => $pub->publicBaseUrl(),
            ];
            if ($reason !== null && trim($reason) !== '') {
                $metadata['reason'] = trim($reason);
            }

            $this->auditRecorder->recordProjectPublished($actor, $project, $metadata);

            return $pub->fresh();
        });

        $this->deliveryCoordinator->afterPublicationChanged($publication);

        // OD-05-05: remove stale KV key when slug or parent_host changes.
        if (
            $previousSlug !== null &&
            $previousSlug !== '' &&
            ($previousSlug !== $slug || ($previousParentHost !== null && $previousParentHost !== $parentHost))
        ) {
            $stale = new SitePublication([
                'slug' => $previousSlug,
                'parent_host' => $previousParentHost ?? $parentHost,
            ]);
            app(SitePublishKvIndex::class)->removeIfEnabled($stale);
        }

        return $publication;
    }

    /**
     * Take a published website offline while preserving its subdomain registry and release history.
     *
     * @throws ValidationException
     */
    public function unpublishProject(User $actor, Project $project, ?string $reason = null): SitePublication
    {
        if (! Schema::hasTable('site_publications')) {
            throw ValidationException::withMessages([
                'publication' => ['Sistem penerbitan tidak tersedia buat masa ini.'],
            ]);
        }

        $publication = SitePublication::query()
            ->where('project_id', $project->project_id)
            ->first();

        if ($publication === null || $publication->active_release_id === null) {
            throw ValidationException::withMessages([
                'publication' => ['Laman web ini tidak sedang diterbitkan.'],
            ]);
        }

        $previousReleaseId = $publication->active_release_id;

        $updated = DB::transaction(function () use ($actor, $project, $publication, $previousReleaseId, $reason): SitePublication {
            $publication->active_release_id = null;
            $publication->save();

            $metadata = [
                'slug' => $publication->slug,
                'parent_host' => $publication->parent_host,
                'previous_release_id' => $previousReleaseId,
            ];
            if ($reason !== null && trim($reason) !== '') {
                $metadata['reason'] = trim($reason);
            }

            $this->auditRecorder->recordProjectUnpublished($actor, $project, $metadata);

            return $publication->fresh();
        });

        $this->deliveryCoordinator->afterPublicationChanged($updated);

        return $updated;
    }

    /**
     * @return array{
     *     can_delete: bool,
     *     can_force_delete: bool,
     *     blocking_reasons: list<string>,
     *     force_blocking_reasons: list<string>,
     *     counts: array{
     *         active_publications: int,
     *         unpublished_publications: int,
     *         site_releases: int,
     *         active_generations: int,
     *         generations: int
     *     }
     * }
     */
    public function deletionEligibility(Project $project): array
    {
        $projectId = $project->project_id;
        $blockingReasons = [];
        $forceBlockingReasons = [];

        $activePubs = 0;
        $unpublishedPubs = 0;
        if (Schema::hasTable('site_publications')) {
            $activePubs = DB::table('site_publications')
                ->where('project_id', $projectId)
                ->whereNotNull('active_release_id')
                ->count();
            $unpublishedPubs = DB::table('site_publications')
                ->where('project_id', $projectId)
                ->whereNull('active_release_id')
                ->count();
        }

        $releasesCount = Schema::hasTable('site_releases')
            ? DB::table('site_releases')->where('project_id', $projectId)->count()
            : 0;

        $generationsCount = 0;
        $activeGens = 0;
        if (Schema::hasTable('generations')) {
            $generationsCount = DB::table('generations')->where('project_id', $projectId)->count();
            $activeGens = DB::table('generations')
                ->where('project_id', $projectId)
                ->whereIn(DB::raw('LOWER(status)'), ['queued', 'processing', 'running'])
                ->count();
        }

        if ($activePubs > 0) {
            $blockingReasons[] = 'Laman web sedang diterbitkan secara aktif. Batalkan penerbitan terlebih dahulu.';
        }
        if ($unpublishedPubs > 0) {
            $blockingReasons[] = 'Laman web mempunyai rekod pendaftaran subdomain / penerbitan yang masih tersimpan.';
        }
        if ($releasesCount > 0) {
            $blockingReasons[] = 'Laman web mempunyai rekod keluaran (release) yang masih tersimpan.';
        }
        if ($activeGens > 0) {
            $msg = 'Laman web sedang dalam proses penjanaan aktif.';
            $blockingReasons[] = $msg;
            $forceBlockingReasons[] = $msg;
        } elseif ($generationsCount > 0) {
            $blockingReasons[] = 'Laman web mempunyai sejarah penjanaan kandungan yang masih tersimpan.';
        }

        return [
            'can_delete' => $blockingReasons === [],
            'can_force_delete' => $forceBlockingReasons === [],
            'blocking_reasons' => $blockingReasons,
            'force_blocking_reasons' => $forceBlockingReasons,
            'counts' => [
                'active_publications' => $activePubs,
                'unpublished_publications' => $unpublishedPubs,
                'site_releases' => $releasesCount,
                'active_generations' => $activeGens,
                'generations' => $generationsCount,
            ],
        ];
    }

    /**
     * Permanently purge a project and all FK-dependent child rows inside an active DB transaction.
     * Returns detached SitePublication models so the caller can remove Cloudflare KV keys after commit.
     *
     * @return array{
     *     publications_for_kv: list<SitePublication>,
     *     purged: array{
     *         site_publications: int,
     *         site_releases: int,
     *         generations: int,
     *         generation_attempts: int,
     *         generation_contexts: int,
     *         generation_outbox: int,
     *         generation_audit_events: int,
     *         generation_reopens: int,
     *         callback_inbox: int
     *     }
     * }
     */
    public function purgeProjectRecordsInTransaction(Project $project): array
    {
        $projectId = $project->project_id;
        $publicationsForKv = [];
        $purged = [
            'site_publications' => 0,
            'site_releases' => 0,
            'generations' => 0,
            'generation_attempts' => 0,
            'generation_contexts' => 0,
            'generation_outbox' => 0,
            'generation_audit_events' => 0,
            'generation_reopens' => 0,
            'callback_inbox' => 0,
        ];

        if (Schema::hasTable('site_publications')) {
            $pubs = SitePublication::query()
                ->where('project_id', $projectId)
                ->get();
            foreach ($pubs as $pub) {
                $publicationsForKv[] = new SitePublication([
                    'slug' => $pub->slug,
                    'parent_host' => $pub->parent_host,
                ]);
            }
            $purged['site_publications'] = DB::table('site_publications')
                ->where('project_id', $projectId)
                ->delete();
        }

        if (Schema::hasTable('site_releases')) {
            $purged['site_releases'] = DB::table('site_releases')
                ->where('project_id', $projectId)
                ->delete();
        }

        $generationIds = Schema::hasTable('generations')
            ? DB::table('generations')->where('project_id', $projectId)->pluck('id')->all()
            : [];

        $attemptIds = ($generationIds !== [] && Schema::hasTable('generation_attempts'))
            ? DB::table('generation_attempts')->whereIn('generation_id', $generationIds)->pluck('id')->all()
            : [];

        if (Schema::hasTable('generation_audit_events') && ($generationIds !== [] || $attemptIds !== [])) {
            $purged['generation_audit_events'] = DB::table('generation_audit_events')
                ->where(function ($query) use ($generationIds, $attemptIds): void {
                    if ($generationIds !== []) {
                        $query->whereIn('generation_id', $generationIds);
                    }
                    if ($attemptIds !== []) {
                        if ($generationIds !== []) {
                            $query->orWhereIn('attempt_id', $attemptIds);
                        } else {
                            $query->whereIn('attempt_id', $attemptIds);
                        }
                    }
                })
                ->delete();
        }

        if ($generationIds !== [] && Schema::hasTable('generation_reopens')) {
            $purged['generation_reopens'] = DB::table('generation_reopens')
                ->whereIn('generation_id', $generationIds)
                ->delete();
        }

        if ($attemptIds !== [] && Schema::hasTable('generation_outbox')) {
            $purged['generation_outbox'] = DB::table('generation_outbox')
                ->whereIn('attempt_id', $attemptIds)
                ->delete();
        }

        if (Schema::hasTable('generation_contexts')) {
            $purged['generation_contexts'] = DB::table('generation_contexts')
                ->where(function ($query) use ($generationIds, $projectId): void {
                    $query->where('project_id', $projectId);
                    if ($generationIds !== []) {
                        $query->orWhereIn('generation_id', $generationIds);
                    }
                })
                ->delete();
        }

        if ($generationIds !== [] && Schema::hasTable('generations') && Schema::hasColumn('generations', 'current_attempt_id')) {
            DB::table('generations')
                ->whereIn('id', $generationIds)
                ->update(['current_attempt_id' => null]);
        }

        if ($generationIds !== [] && Schema::hasTable('generation_attempts')) {
            $purged['generation_attempts'] = DB::table('generation_attempts')
                ->whereIn('generation_id', $generationIds)
                ->delete();
        }

        if ($generationIds !== [] && Schema::hasTable('generations')) {
            $purged['generations'] = DB::table('generations')
                ->whereIn('id', $generationIds)
                ->delete();
        }

        if (Schema::hasTable('callback_inbox')) {
            $purged['callback_inbox'] = DB::table('callback_inbox')
                ->where('project_id', $projectId)
                ->delete();
        }

        if (Schema::hasTable('project_profiles')) {
            DB::table('project_profiles')
                ->where('project_id', $project->getKey())
                ->delete();
        }

        $project->delete();

        return [
            'publications_for_kv' => $publicationsForKv,
            'purged' => $purged,
        ];
    }

    /**
     * @param  list<SitePublication>  $publications
     */
    public function removePublicationsFromKv(array $publications): void
    {
        if ($publications === []) {
            return;
        }

        $kvIndex = app(SitePublishKvIndex::class);
        foreach ($publications as $publication) {
            if (trim((string) $publication->slug) === '') {
                continue;
            }
            try {
                $kvIndex->removeIfEnabled($publication);
            } catch (Throwable $exception) {
                report($exception);
            }
        }
    }

    public function deleteProject(User $actor, Project $project, ?string $reason = null, bool $force = false): void
    {
        $this->authorizer->authorizeSuperAdmin($actor);

        $normalizedReason = $reason !== null ? trim($reason) : '';
        if ($force && mb_strlen($normalizedReason) < 3) {
            throw ValidationException::withMessages([
                'reason' => ['Sebab pemadaman paksa wajib diisi (sekurang-kurangnya 3 aksara).'],
            ]);
        }

        $eligibility = $this->deletionEligibility($project);
        if (! $force && ! $eligibility['can_delete']) {
            throw ValidationException::withMessages([
                'project' => $eligibility['blocking_reasons'],
            ]);
        }
        if ($force && ! $eligibility['can_force_delete']) {
            throw ValidationException::withMessages([
                'project' => $eligibility['force_blocking_reasons'],
            ]);
        }

        $publicationsForKv = DB::transaction(function () use ($actor, $project, $normalizedReason, $force): array {
            $freshProject = Project::query()->whereKey($project->getKey())->lockForUpdate()->firstOrFail();
            $freshEligibility = $this->deletionEligibility($freshProject);
            if (! $force && ! $freshEligibility['can_delete']) {
                throw ValidationException::withMessages([
                    'project' => $freshEligibility['blocking_reasons'],
                ]);
            }
            if ($force && ! $freshEligibility['can_force_delete']) {
                throw ValidationException::withMessages([
                    'project' => $freshEligibility['force_blocking_reasons'],
                ]);
            }

            if ($force) {
                $result = $this->purgeProjectRecordsInTransaction($freshProject);
                $this->auditRecorder->recordProjectDeleted(
                    $actor,
                    $freshProject,
                    $normalizedReason,
                    ['force' => true, 'purged' => $result['purged']],
                );

                return $result['publications_for_kv'];
            }

            $this->auditRecorder->recordProjectDeleted($actor, $freshProject, $normalizedReason !== '' ? $normalizedReason : null);
            $freshProject->delete();

            return [];
        });

        $this->removePublicationsFromKv($publicationsForKv);
    }

    private function isCreationRequestDuplicate(QueryException $exception): bool
    {
        $sqlState = (string) ($exception->errorInfo[0] ?? $exception->getCode());
        $message = $exception->getMessage();

        return ($sqlState === '23505' || $sqlState === '23000')
            && (str_contains($message, 'creation_request') || str_contains($message, 'projects_tenant_creation_request'));
    }
}