<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectIdGenerator;
use App\Support\TemplateLab\ProjectTemplatePolicy;
use App\Support\TemplateLab\TenantSubscriptionEntitlementResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StoreProjectController extends Controller
{
    public function __invoke(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        ProjectIdGenerator $projectIdGenerator,
        TenantSubscriptionEntitlementResolver $entitlementResolver,
        ProjectTemplatePolicy $templatePolicy,
    ): JsonResponse {
        $validated = $request->validate([
            'display_name' => ['required', 'string', 'max:255'],
            'selected_template_id' => ['nullable', 'string', 'max:120'],
        ]);

        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);

        $entitlement = $entitlementResolver->resolveForProjectCreate($tenant->id);
        if (isset($entitlement['errors'])) {
            throw ValidationException::withMessages($entitlement['errors']);
        }

        $templateErrors = $templatePolicy->validateProjectCreateTemplate(
            $validated['selected_template_id'] ?? null
        );
        if ($templateErrors !== []) {
            throw ValidationException::withMessages($templateErrors);
        }

        $projectId = $projectIdGenerator->generate($tenant);

        $project = Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => $projectId,
            'public_id' => (string) Str::uuid(),
            'display_name' => $validated['display_name'],
            'selected_template_id' => $validated['selected_template_id'],
            'created_by_user_id' => $user->id,
        ]);

        return response()->json([
            'message' => 'Projek dicipta.',
            'project_id' => $project->project_id,
            'public_id' => $project->public_id,
            'display_name' => $project->display_name,
            'selected_template_id' => $project->selected_template_id,
        ], 201);
    }
}
