<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectProfile;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\ProjectProfile\ProjectProfileRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class UpdateProjectProfileController extends Controller
{
    public function __invoke(
        Request $request,
        string $projectId,
        ProjectAuthorizer $projectAuthorizer,
    ): JsonResponse {
        $projectAuthorizer->assertUserOwnsProjectId($request->user(), $projectId);

        $project = Project::query()->where('project_id', $projectId)->firstOrFail();

        $validated = $request->validate([
            'business_name' => ['nullable', 'string', 'max:120'],
            'primary_whatsapp' => ['nullable', 'string', 'max:32'],
            'primary_email' => ['nullable', 'string', 'max:255'],
            'primary_phone' => ['nullable', 'string', 'max:32'],
            'business_address' => ['nullable', 'string', 'max:4000'],
        ]);

        $normalized = ProjectProfileRules::normalize($validated);
        $errors = ProjectProfileRules::validate($normalized);
        if ($errors !== []) {
            $wrapped = [];
            foreach ($errors as $field => $message) {
                $wrapped[$field] = [$message];
            }
            throw ValidationException::withMessages($wrapped);
        }

        $profile = ProjectProfile::query()->updateOrCreate(
            ['project_id' => $project->id],
            $normalized,
        );

        return response()->json([
            'received' => true,
            'project_id' => $project->project_id,
            'profile' => [
                'business_name' => $profile->business_name,
                'primary_whatsapp' => $profile->primary_whatsapp,
                'primary_email' => $profile->primary_email,
                'primary_phone' => $profile->primary_phone,
                'business_address' => $profile->business_address,
            ],
        ]);
    }
}
