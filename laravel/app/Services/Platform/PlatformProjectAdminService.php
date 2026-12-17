<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\Project;
use App\Models\Tenant;
use App\Models\User;
use App\Support\Identity\ProjectIdGenerator;
use App\Support\TemplateLab\ProjectTemplatePolicy;
use App\Support\TemplateLab\TenantSubscriptionEntitlementResolver;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PlatformProjectAdminService // pragma: allowlist secret
{
    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
        private ProjectIdGenerator $projectIdGenerator,
        private TenantSubscriptionEntitlementResolver $entitlementResolver,
        private ProjectTemplatePolicy $templatePolicy,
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

    public function deleteProject(User $actor, Project $project, ?string $reason = null): void
    {
        DB::transaction(function () use ($actor, $project, $reason): void {
            $this->auditRecorder->recordProjectDeleted($actor, $project);
            $project->delete();
        });
    }

    private function isCreationRequestDuplicate(QueryException $exception): bool
    {
        $sqlState = (string) ($exception->errorInfo[0] ?? $exception->getCode());
        $message = $exception->getMessage();

        return ($sqlState === '23505' || $sqlState === '23000')
            && (str_contains($message, 'creation_request') || str_contains($message, 'projects_tenant_creation_request'));
    }
}