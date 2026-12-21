<?php

namespace App\Support\SiteRender;

use App\Models\Generation;
use App\Models\SiteRelease;
use App\Models\User;
use App\Support\GrapesEditor\GrapesDraftRenderOverlay;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SitePublish\Cloudflare\SitePublishDeliveryCoordinator;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class SiteReleasePublisher
{
    public function __construct(
        private ProjectAuthorizer $projectAuthorizer,
        private PersonalTenantResolver $tenantResolver,
        private SiteRenderService $renderService,
        private SitePublishDeliveryCoordinator $deliveryCoordinator,
        private GrapesDraftRenderOverlay $grapesOverlay,
        private GosmeFooterBadgeEnforcer $badgeEnforcer,
    ) {}

    public function publish(User $user, string $generationId): SiteReleasePublishResult
    {
        $generation = Generation::query()->findOrFail($generationId);

        if ($generation->sitespec === null) {
            return SiteReleasePublishResult::failure('Generation has no SiteSpec; cannot publish.', 'no_sitespec');
        }

        $this->projectAuthorizer->assertUserOwnsProjectId($user, $generation->project_id);
        $tenant = $this->tenantResolver->requireForUser($user);

        $render = $this->renderService->renderGeneration($generationId);
        if (! $render->success || $render->outputDirectory === null) {
            return SiteReleasePublishResult::failure($render->errorMessage ?? 'Render failed.', 'render_failed');
        }

        $hasUserDraft = $this->grapesOverlay->applyToRenderedOutput($generation);

        $releaseId = (string) Str::uuid();
        $prefix = trim((string) config('sitespec-renderer.release_prefix', 'releases'), '/').'/'.$releaseId;

        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        $destination = $disk->path($prefix);
        if (is_dir($destination)) {
            return SiteReleasePublishResult::failure('Release path already exists.', 'release_collision');
        }

        File::ensureDirectoryExists(dirname($destination));
        File::copyDirectory($render->outputDirectory, $destination);
        $this->badgeEnforcer->applyToDirectory($destination, $tenant->plan_code, $hasUserDraft);

        $outputSha = is_array($render->manifest) ? (string) ($render->manifest['output_sha256'] ?? '') : '';
        if ($outputSha === '') {
            File::deleteDirectory($destination);

            return SiteReleasePublishResult::failure('Render manifest missing output_sha256.', 'invalid_manifest');
        }

        $release = SiteRelease::query()->create([
            'id' => $releaseId,
            'tenant_id' => $tenant->id,
            'project_id' => $generation->project_id,
            'generation_id' => $generation->id,
            'output_sha256' => $outputSha,
            'manifest' => $render->manifest ?? [],
            'storage_prefix' => $prefix,
            'created_by_user_id' => $user->id,
        ]);

        $this->deliveryCoordinator->afterReleaseCreated($release);

        return SiteReleasePublishResult::success($release);
    }

    public function entryRelativePath(): string
    {
        return 'pages/index.html';
    }
}