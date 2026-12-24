<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Support\SitePublish\SitePublicationActivator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class SitePublicationUnpublishGuardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Config::set('site-publishing.parent_host', 'gosme.my');
        Config::set('site-publishing.slug_prefix', '');
        Config::set('site-publishing.r2.enabled', true);
        Config::set('site-publishing.r2.account_id', 'cf-acct-test');
        Config::set('site-publishing.r2.api_token', 'cf-token-test');
        Config::set('site-publishing.kv.namespace_id', 'cf-kv-test');
        Http::fake(['api.cloudflare.com/*' => Http::response(['success' => true], 200)]);
    }

    public function test_unpublish_removes_kv_key_and_preserves_release_project_tenant_and_user(): void
    {
        [$user, $tenant, $project, $release, $pub] = $this->seedPublishedProject('kafe-unpub');

        $updated = app(SitePublicationActivator::class)->unpublish($user, $project->project_id);

        $this->assertNull($updated->active_release_id);
        $this->assertDatabaseHas('site_releases', ['id' => $release->id]);
        $this->assertDatabaseHas('projects', ['id' => $project->id]);
        $this->assertDatabaseHas('tenants', ['id' => $tenant->id]);
        $this->assertDatabaseHas('users', ['id' => $user->id]);
        $this->assertDatabaseHas('site_publications', ['id' => $pub->id, 'slug' => 'kafe-unpub', 'active_release_id' => null]);

        Http::assertSent(fn (HttpRequest $req): bool => $req->method() === 'DELETE'
            && str_contains($req->url(), rawurlencode('pub:gosme.my:kafe-unpub')));
    }

    public function test_deleting_site_publication_removes_kv_key(): void
    {
        [, , , , $pub] = $this->seedPublishedProject('kafe-del-pub');

        $pub->delete();

        $this->assertDatabaseMissing('site_publications', ['id' => $pub->id]);
        Http::assertSent(fn (HttpRequest $req): bool => $req->method() === 'DELETE'
            && str_contains($req->url(), rawurlencode('pub:gosme.my:kafe-del-pub')));
    }

    public function test_deleting_project_removes_kv_key_before_cascade(): void
    {
        [, , $project] = $this->seedPublishedProject('kafe-del-proj');

        $project->delete();

        $this->assertDatabaseMissing('projects', ['id' => $project->id]);
        Http::assertSent(fn (HttpRequest $req): bool => $req->method() === 'DELETE'
            && str_contains($req->url(), rawurlencode('pub:gosme.my:kafe-del-proj')));
    }

    public function test_deleting_tenant_removes_kv_key_before_cascade(): void
    {
        [, $tenant] = $this->seedPublishedProject('kafe-del-tenant');

        $tenant->delete();

        $this->assertDatabaseMissing('tenants', ['id' => $tenant->id]);
        Http::assertSent(fn (HttpRequest $req): bool => $req->method() === 'DELETE'
            && str_contains($req->url(), rawurlencode('pub:gosme.my:kafe-del-tenant')));
    }

    public function test_renaming_publication_slug_removes_old_kv_key_and_writes_new_key(): void
    {
        [$user, , $project, $release] = $this->seedPublishedProject('kafe-lama');

        app(SitePublicationActivator::class)->activate($user, $project->project_id, 'kafe-baru', $release);

        Http::assertSent(fn (HttpRequest $req): bool => $req->method() === 'DELETE'
            && str_contains($req->url(), rawurlencode('pub:gosme.my:kafe-lama')));
        Http::assertSent(fn (HttpRequest $req): bool => $req->method() === 'PUT'
            && str_contains($req->url(), rawurlencode('pub:gosme.my:kafe-baru')));
    }

    /**
     * @return array{0: User, 1: Tenant, 2: Project, 3: SiteRelease, 4: SitePublication}
     */
    private function seedPublishedProject(string $slug): array
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $tenant = Tenant::query()->create([
            'slug' => 't-'.Str::lower(Str::random(8)),
            'name' => 'Tenant Guard',
            'status' => 'active',
        ]);
        TenantMembership::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'vw_guard_'.Str::lower(Str::random(8)),
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Guard Test Site',
            'selected_template_id' => 'minimal-clean',
            'creation_request_id' => (string) Str::uuid(),
            'created_by_user_id' => $user->id,
        ]);
        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('c', 64),
            'manifest' => ['pages' => ['index.html']],
            'storage_prefix' => 'releases/'.Str::uuid(),
            'created_by_user_id' => $user->id,
        ]);
        $pub = SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'slug' => $slug,
            'parent_host' => 'gosme.my',
            'active_release_id' => $release->id,
            'created_by_user_id' => $user->id,
        ]);

        return [$user, $tenant, $project, $release, $pub];
    }
}
