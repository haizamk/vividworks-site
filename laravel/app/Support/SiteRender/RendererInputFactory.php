<?php

namespace App\Support\SiteRender;

use App\Models\AiRouting\GeneratedImage;
use App\Models\Generation;
use App\Models\GenerationContext;
use App\Models\Project;
use App\Support\SiteSpec\GenerationSemanticTemplateScope;
use App\Support\SiteSpec\SiteSpecRequestContext;
use App\Support\SiteSpec\SiteSpecSemanticValidator;
use App\Support\SiteSpec\SiteSpecStructuralValidator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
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
            $generatedImages = $this->projectGeneratedImages($project);
            $sitespecArray = $this->applyGeneratedImagesToSiteSpec(
                $this->sitespecForRenderer($sitespecObject),
                $generatedImages,
            );
            file_put_contents(
                $specPath,
                json_encode($sitespecArray, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            );
            file_put_contents(
                $profilePath,
                json_encode($profile, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            );
            $mediaMap = $this->resolveMediaMap($sitespecObject, $generation, $project, $generatedImages);
            file_put_contents(
                $mediaPath,
                json_encode($mediaMap === [] ? new stdClass : $mediaMap, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            );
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

        $semanticErrors = $this->semanticValidationErrors($generation, $object);
        if ($semanticErrors !== []) {
            $path = (string) array_key_first($semanticErrors);
            $message = $semanticErrors[$path];

            throw new SiteRenderException("SiteSpec failed semantic validation ({$path}): {$message}");
        }

        return $object;
    }

    /**
     * @return array<string, string>
     */
    private function semanticValidationErrors(Generation $generation, stdClass $sitespec): array
    {
        $stored = GenerationContext::query()
            ->where('generation_id', $generation->id)
            ->where('project_id', $generation->project_id)
            ->where('request_id', $generation->request_id)
            ->first();

        if ($stored === null) {
            return [
                'context' => 'No generation context is stored for this generation.',
            ];
        }

        $activeTemplates = GenerationSemanticTemplateScope::activeTemplatesForValidation($generation, $stored);

        $result = (new SiteSpecSemanticValidator)->validate(
            $sitespec,
            new SiteSpecRequestContext(
                $stored->page_count,
                $activeTemplates,
                $stored->media_allowlist,
            ),
        );

        $errors = [];
        foreach ($result->violations as $violation) {
            $errors[$violation->path] = $violation->message;
        }

        return $errors;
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

    /**
     * Load AI-generated images linked to this project (safe when table is absent in legacy test schemas).
     *
     * @return Collection<int, GeneratedImage>
     */
    private function projectGeneratedImages(Project $project): Collection
    {
        if (! Schema::hasTable('generated_images')) {
            return collect();
        }

        return GeneratedImage::query()
            ->where('website_id', (string) $project->id)
            ->where('public_url', '!=', '')
            ->orderBy('created_at')
            ->orderBy('id')
            ->get();
    }

    /**
     * Attach project-scoped AI-generated image asset IDs into renderer-bound SiteSpec copy
     * without mutating the stored/validated canonical SiteSpec document.
     *
     * @param  array<string, mixed>  $sitespec
     * @param  Collection<int, GeneratedImage>  $generatedImages
     * @return array<string, mixed>
     */
    private function applyGeneratedImagesToSiteSpec(array $sitespec, Collection $generatedImages): array
    {
        if ($generatedImages->isEmpty()) {
            return $sitespec;
        }

        $byAssetId = [];
        foreach ($generatedImages as $img) {
            $assetId = trim((string) $img->asset_id);
            if ($assetId !== '') {
                $byAssetId[$assetId] = $assetId;
            }
        }
        $orderedIds = array_values($byAssetId);
        if ($orderedIds === []) {
            return $sitespec;
        }

        $heroRef = $byAssetId['wizard-hero'] ?? ($orderedIds[0] ?? null);
        $aboutRef = $byAssetId['wizard-about'] ?? ($orderedIds[1] ?? null);
        $reserved = array_filter([$heroRef, $aboutRef]);
        $itemQueue = array_values(array_filter(
            $orderedIds,
            static fn (string $id): bool => ! in_array($id, $reserved, true),
        ));
        $itemCursor = 0;

        if (! isset($sitespec['pages']) || ! is_array($sitespec['pages'])) {
            return $sitespec;
        }

        foreach ($sitespec['pages'] as $pageIdx => $page) {
            if (! is_array($page) || ! isset($page['sections']) || ! is_array($page['sections'])) {
                continue;
            }
            foreach ($page['sections'] as $secIdx => $section) {
                if (! is_array($section)) {
                    continue;
                }
                $type = strtolower((string) ($section['type'] ?? ''));

                if ($type === 'hero' && $heroRef !== null && empty($section['image_ref'])) {
                    $sitespec['pages'][$pageIdx]['sections'][$secIdx]['image_ref'] = $heroRef;
                    continue;
                }

                if ($type === 'about' && $aboutRef !== null && empty($section['image_ref'])) {
                    $sitespec['pages'][$pageIdx]['sections'][$secIdx]['image_ref'] = $aboutRef;
                    continue;
                }

                if (
                    in_array($type, ['services', 'products', 'menu', 'gallery', 'features'], true) &&
                    isset($section['items']) &&
                    is_array($section['items'])
                ) {
                    foreach ($section['items'] as $itemIdx => $item) {
                        if ($itemCursor >= count($itemQueue)) {
                            break;
                        }
                        if (is_array($item) && empty($item['image_ref'])) {
                            $sitespec['pages'][$pageIdx]['sections'][$secIdx]['items'][$itemIdx]['image_ref'] = $itemQueue[$itemCursor];
                            $itemCursor += 1;
                        }
                    }
                }
            }
        }

        return $sitespec;
    }

    /**
     * Resolve `image_ref` entries from SiteSpec into real renderable URLs when available.
     *
     * @param  Collection<int, GeneratedImage>  $generatedImages
     * @return array<string, string>
     */
    private function resolveMediaMap(
        stdClass $sitespec,
        Generation $generation,
        Project $project,
        Collection $generatedImages,
    ): array {
        $refs = $this->collectImageRefs($sitespec);
        $media = [];

        foreach ($generatedImages as $img) {
            $url = trim((string) $img->public_url);
            $assetId = trim((string) $img->asset_id);
            if ($url === '') {
                continue;
            }
            if ($assetId !== '') {
                $media[$assetId] = $url;
            }
            $media[$url] = $url;
        }

        if ($refs === []) {
            ksort($media);

            return $media;
        }

        $storedContext = GenerationContext::query()
            ->where('generation_id', $generation->id)
            ->first();
        $allowlist = is_array($storedContext?->media_allowlist) ? $storedContext->media_allowlist : [];

        // Allow direct https:// URLs or absolute relative paths already present on the allowlist.
        foreach ($refs as $ref) {
            if ($allowlist !== [] && ! in_array($ref, $allowlist, true)) {
                continue;
            }
            if (str_starts_with($ref, 'https://') || str_starts_with($ref, 'http://') || str_starts_with($ref, '/')) {
                $media[$ref] = $ref;
            }
        }

        // Resolve matching MediaAsset records when the table exists in the local schema.
        if (class_exists(\App\Models\MediaAsset::class) && Schema::hasTable('media_assets')) {
            $unresolved = array_values(array_filter($refs, fn (string $ref) => ! isset($media[$ref])));
            if ($unresolved !== []) {
                $publicBase = rtrim((string) config('services.r2.public_base_url', config('filesystems.disks.r2.url', '')), '/');
                $assets = \App\Models\MediaAsset::query()
                    ->where(function ($query) use ($project): void {
                        $query->where('is_shared_library', true);
                        if ($project->tenant_id !== null) {
                            $query->orWhere('tenant_id', (string) $project->tenant_id);
                        }
                    })
                    ->whereIn('r2_key', $unresolved)
                    ->get();

                foreach ($assets as $asset) {
                    $key = (string) $asset->r2_key;
                    if ($key !== '' && $publicBase !== '') {
                        $media[$key] = $publicBase.'/'.ltrim($key, '/');
                    }
                }
            }
        }

        ksort($media);

        return $media;
    }

    /**
     * @return list<string>
     */
    private function collectImageRefs(stdClass $sitespec): array
    {
        $refs = [];
        $pages = property_exists($sitespec, 'pages') && is_array($sitespec->pages) ? $sitespec->pages : [];
        foreach ($pages as $page) {
            if (! $page instanceof stdClass) {
                continue;
            }
            $sections = property_exists($page, 'sections') && is_array($page->sections) ? $page->sections : [];
            foreach ($sections as $section) {
                if (! $section instanceof stdClass) {
                    continue;
                }
                if (property_exists($section, 'image_ref') && is_string($section->image_ref) && trim($section->image_ref) !== '') {
                    $refs[trim($section->image_ref)] = true;
                }
                $items = property_exists($section, 'items') && is_array($section->items) ? $section->items : [];
                foreach ($items as $item) {
                    if ($item instanceof stdClass && property_exists($item, 'image_ref') && is_string($item->image_ref) && trim($item->image_ref) !== '') {
                        $refs[trim($item->image_ref)] = true;
                    }
                }
            }
        }

        return array_keys($refs);
    }

    public function cleanupTemp(RendererPreparedInput $input): void
    {
        if (is_dir($input->tempDirectory)) {
            File::deleteDirectory($input->tempDirectory);
        }
    }
}