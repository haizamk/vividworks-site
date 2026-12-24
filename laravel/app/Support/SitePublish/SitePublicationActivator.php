<?php

namespace App\Support\SitePublish;

use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\User;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SitePublish\Cloudflare\SitePublishDeliveryCoordinator;
use App\Support\SitePublish\Cloudflare\SitePublishKvIndex;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class SitePublicationActivator
{
    public function __construct(
        private ProjectAuthorizer $projectAuthorizer,
        private PersonalTenantResolver $tenantResolver,
        private SitePublishDeliveryCoordinator $deliveryCoordinator,
    ) {}

    /**
     * Bind a slug to a project and point it at the given immutable release.
     *
     * @throws ValidationException
     */
    public function activate(User $user, string $projectId, string $slugRaw, SiteRelease $release): SitePublication
    {
        $slug = SitePublishSlug::normalize($slugRaw);
        if ($slug !== null) {
            $slug = SitePublishSlug::withPublicationPrefix($slug);
        }
        if ($slug === null) {
            throw ValidationException::withMessages([
                'slug' => ['Slug tidak sah. Gunakan huruf kecil, nombor, dan sempang (contoh: kedai-demo).'],
            ]);
        }

        if ($release->project_id !== $projectId) {
            throw ValidationException::withMessages([
                'release_id' => ['Release tidak sepadan dengan projek ini.'],
            ]);
        }

        $this->projectAuthorizer->assertUserOwnsProjectId($user, $projectId);
        $tenant = $this->tenantResolver->requireForUser($user);

        $parentHost = SitePublishHost::parentHost();

        $existingSlugOwner = SitePublication::query()
            ->where('parent_host', $parentHost)
            ->where('slug', $slug)
            ->where('project_id', '!=', $projectId)
            ->first();
        if ($existingSlugOwner !== null) {
            throw ValidationException::withMessages([
                'slug' => ['Slug ini sudah digunakan pada host penerbitan.'],
            ]);
        }

        $publication = SitePublication::query()->firstOrNew(['project_id' => $projectId]);
        $previousSlug = $publication->exists ? (string) $publication->slug : null;
        $previousParentHost = $publication->exists ? (string) $publication->parent_host : null;
        if (! $publication->exists) {
            $publication->id = (string) Str::uuid();
            $publication->tenant_id = $tenant->id;
            $publication->created_by_user_id = $user->id;
            $publication->parent_host = $parentHost;
        }

        $publication->slug = $slug;
        $publication->parent_host = $parentHost;
        $publication->active_release_id = $release->id;
        $publication->save();
        $this->deliveryCoordinator->afterPublicationChanged($publication);

        // OD-05-05: remove stale KV key when an existing publication changes slug or parent_host.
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

    public function forProject(string $projectId): ?SitePublication
    {
        return SitePublication::query()->where('project_id', $projectId)->first();
    }

    /**
     * Point the existing publication slug at another immutable release (rollback / roll-forward).
     *
     * @throws ValidationException
     */
    public function rollbackToRelease(User $user, string $projectId, SiteRelease $release): SitePublication
    {
        if ($release->project_id !== $projectId) {
            throw ValidationException::withMessages([
                'release_id' => ['Release tidak sepadan dengan projek ini.'],
            ]);
        }

        $this->projectAuthorizer->assertUserOwnsProjectId($user, $projectId);

        $publication = $this->forProject($projectId);
        if ($publication === null) {
            throw ValidationException::withMessages([
                'publication' => ['Projek ini belum mempunyai publikasi. Terbitkan dengan slug dahulu.'],
            ]);
        }

        $publication->active_release_id = $release->id;
        $publication->save();
        $this->deliveryCoordinator->afterPublicationChanged($publication);

        return $publication;
    }

    /**
     * Stop serving the public subdomain (slug registry remains; re-activate with rollback).
     */
    public function unpublish(User $user, string $projectId): SitePublication
    {
        $this->projectAuthorizer->assertUserOwnsProjectId($user, $projectId);

        $publication = $this->forProject($projectId);
        if ($publication === null) {
            throw ValidationException::withMessages([
                'publication' => ['Tiada rekod publikasi untuk projek ini.'],
            ]);
        }

        $publication->active_release_id = null;
        $publication->save();
        $this->deliveryCoordinator->afterPublicationChanged($publication);

        return $publication;
    }
}