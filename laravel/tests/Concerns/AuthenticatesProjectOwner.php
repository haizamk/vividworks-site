<?php

namespace Tests\Concerns;

use App\Models\Project;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

trait AuthenticatesProjectOwner
{
    protected const DEFAULT_MAIN_TEMPLATE = 'minimal-clean';

    protected function authenticateForProject(
        string $projectId,
        ?string $selectedTemplateId = self::DEFAULT_MAIN_TEMPLATE,
        string $planCode = 'free',
    ): User {
        $user = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 't-'.Str::lower(Str::random(8)),
            'name' => $user->name,
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => $planCode,
            'status' => 'active',
            'starts_at' => now(),
        ]);
        Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => $projectId,
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Test project',
            'selected_template_id' => $selectedTemplateId,
            'created_by_user_id' => $user->id,
        ]);

        Sanctum::actingAs($user);

        return $user;
    }

    protected function authenticateGrowProject(
        string $projectId,
        ?string $selectedTemplateId = self::DEFAULT_MAIN_TEMPLATE,
    ): User {
        return $this->authenticateForProject($projectId, $selectedTemplateId, 'grow');
    }
}
