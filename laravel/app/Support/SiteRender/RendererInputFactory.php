<?php

namespace App\Support\SiteRender;

use App\Models\Generation;
use App\Models\Project;
use App\Support\SiteSpec\SiteSpecStructuralValidator;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use JsonException;
use stdClass;

final class RendererInputFactory
{
    public function __construct(
        private ProjectProfileProvider $profileProvider,
    ) {}

    public function prepare(Generation $generation, Project $project): RendererPreparedInput
    {
        $businessProjectId = $generation->project_id;
        if ($businessProjectId !== $project->project_id) {
            throw new SiteRenderException(
                'Generation project_id does not match the resolved Project record.',
            );
        }

        $sitespecObject = $this->validatedSiteSpecObject($generation);

        $profile = $this->profileProvider->profileJsonForProject($project);

        $generationId = (string) $generation->id;
        $outputRelative = $this->outputRelativePath($businessProjectId, $generationId);
        $disk = Storage::disk(config('sitespec-renderer.output_disk', 'local'));
        $outputDirectory = $disk->path($outputRelative);

        File::ensureDirectoryExists($outputDirectory);

        $tempDirectory = storage_path('framework/cache/site-render/'.uniqid('prep-', true));
        File::ensureDirectoryExists($tempDirectory);

        $specPath = $tempDirectory.'/sitespec.json';
        $profilePath = $tempDirectory.'/profile.json';
        $mediaPath = $tempDirectory.'/media.json';

        try {
            file_put_contents(
                $specPath,
                json_encode($this->sitespecForRenderer($sitespecObject), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            );
            file_put_contents(
                $profilePath,
                json_encode($profile, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            );
            file_put_contents($mediaPath, '{}');
        } catch (JsonException $exception) {
            throw new SiteRenderException('Failed to encode renderer input JSON: '.$exception->getMessage(), 0, $exception);
        }

        return new RendererPreparedInput(
            specPath: $specPath,
            profilePath: $profilePath,
            mediaPath: $mediaPath,
            outputDirectory: $outputDirectory,
            tempDirectory: $tempDirectory,
            businessProjectId: $businessProjectId,
            generationId: $generationId,
        );
    }

    public function outputRelativePath(string $businessProjectId, string $generationId): string
    {
        $prefix = trim((string) config('sitespec-renderer.output_prefix', 'renders'), '/');

        return $prefix.'/'.$businessProjectId.'/'.$generationId;
    }

    private function validatedSiteSpecObject(Generation $generation): stdClass
    {
        $sitespec = $generation->sitespec;
        if ($sitespec === null) {
            throw new SiteRenderException('Generation has no sitespec; cannot render.');
        }

        try {
            $object = json_decode(json_encode($sitespec, JSON_THROW_ON_ERROR), false, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $exception) {
            throw new SiteRenderException('Generation sitespec is not valid JSON.', 0, $exception);
        }

        if (! $object instanceof stdClass) {
            throw new SiteRenderException('Generation sitespec must be a JSON object.');
        }

        $result = SiteSpecStructuralValidator::fromCanonicalFile()->validate($object);
        if (! $result->valid) {
            $message = $result->messages()[0] ?? 'SiteSpec failed structural validation.';

            throw new SiteRenderException($message);
        }

        return $object;
    }

    /**
     * Preserve object shape for the Node validator (associative PHP arrays become JSON objects).
     *
     * @return array<string, mixed>
     */
    private function sitespecForRenderer(stdClass $sitespec): array
    {
        /** @var array<string, mixed> $decoded */
        $decoded = json_decode(json_encode($sitespec, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);

        return $decoded;
    }

    public function cleanupTemp(RendererPreparedInput $input): void
    {
        if (is_dir($input->tempDirectory)) {
            File::deleteDirectory($input->tempDirectory);
        }
    }
}