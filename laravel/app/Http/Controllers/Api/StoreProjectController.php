<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectIdGenerator;
use App\Support\TemplateLab\ProjectTemplatePolicy;
use App\Support\TemplateLab\TenantSubscriptionEntitlementResolver;
use Illuminate\Database\QueryException;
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
            'creation_request_id' => ['nullable', 'string', 'max:100', 'regex:/^wpc-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i'],
        ]);

        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);

        $creationRequestId = $validated['creation_request_id'] ?? null;
        if ($creationRequestId !== null) {
            $existing = Project::query()
                ->where('tenant_id', $tenant->id)
                ->where('creation_request_id', $creationRequestId)
                ->first();
            if ($existing !== null) {
                return $this->projectJson($existing, 200, 'Projek sedia wujud untuk kunci penciptaan ini.');
            }
        }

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

        try {
            $project = Project::create([
                'tenant_id' => $tenant->id,
                'project_id' => $projectId,
                'public_id' => (string) Str::uuid(),
                'display_name' => $validated['display_name'],
                'selected_template_id' => $validated['selected_template_id'],
                'creation_request_id' => $creationRequestId,
                'created_by_user_id' => $user->id,
            ]);
        } catch (QueryException $exception) {
            if ($creationRequestId !== null && $this->isCreationRequestDuplicate($exception)) {
                $existing = Project::query()
                    ->where('tenant_id', $tenant->id)
                    ->where('creation_request_id', $creationRequestId)
                    ->first();
                if ($existing !== null) {
                    return $this->projectJson($existing, 200, 'Projek sedia wujud untuk kunci penciptaan ini.');
                }
            }

            throw $exception;
        }

        return $this->projectJson($project, 201, 'Projek dicipta.');
    }

    private function projectJson(Project $project, int $status, string $message): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'project_id' => $project->project_id,
            'public_id' => $project->public_id,
            'display_name' => $project->display_name,
            'selected_template_id' => $project->selected_template_id,
        ], $status);
    }

    private function isCreationRequestDuplicate(QueryException $exception): bool
    {
        $sqlState = (string) ($exception->errorInfo[0] ?? $exception->getCode());
        $message = $exception->getMessage();

        return ($sqlState === '23505' || $sqlState === '23000')
            && (str_contains($message, 'creation_request') || str_contains($message, 'projects_tenant_creation_request'));
    }
}