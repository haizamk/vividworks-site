<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\SitePublish\SitePublicationActivator;
use App\Support\SitePublish\SitePublishHost;
use App\Support\SiteRender\SiteReleasePublisher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PublishGenerationController extends Controller
{
    public function __invoke(
        Request $request,
        string $generationId,
        SiteReleasePublisher $publisher,
        SitePublicationActivator $publicationActivator,
    ): JsonResponse {
        $slugInput = $request->input('slug');
        if ($slugInput !== null) {
            $request->validate([
                'slug' => ['required', 'string', 'max:63'],
            ]);
        }

        $result = $publisher->publish($request->user(), $generationId);

        if (! $result->success || $result->release === null) {
            $status = match ($result->errorCode) {
                'no_sitespec' => 422,
                'render_failed', 'invalid_manifest' => 422,
                default => 422,
            };

            return response()->json([
                'received' => false,
                'error_code' => $result->errorCode,
                'message' => $result->errorMessage,
            ], $status);
        }

        $release = $result->release;
        $entryPath = $publisher->entryRelativePath();

        $payload = [
            'received' => true,
            'release_id' => $release->id,
            'generation_id' => $release->generation_id,
            'project_id' => $release->project_id,
            'output_sha256' => $release->output_sha256,
            'manifest' => $release->manifest,
            'urls' => [
                'entry_path' => $entryPath,
                'entry_url' => url("/api/site-releases/{$release->id}/{$entryPath}"),
                'manifest_url' => url("/api/site-releases/{$release->id}/manifest.json"),
            ],
            'publish_parent_host' => SitePublishHost::parentHost(),
        ];

        if (is_string($slugInput) && $slugInput !== '') {
            try {
                $publication = $publicationActivator->activate(
                    $request->user(),
                    $release->project_id,
                    $slugInput,
                    $release,
                );
                $payload['publication'] = [
                    'slug' => $publication->slug,
                    'parent_host' => $publication->parent_host,
                    'site_url' => $publication->publicBaseUrl().'/',
                ];
                $payload['urls']['site_url'] = $publication->publicBaseUrl().'/';
            } catch (ValidationException $exception) {
                $payload['publication_error'] = $exception->errors();
            }
        }

        return response()->json($payload, 201);
    }
}