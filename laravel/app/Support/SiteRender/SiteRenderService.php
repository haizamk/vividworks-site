<?php

namespace App\Support\SiteRender;

use App\Models\Generation;
use App\Models\Project;

final class SiteRenderService
{
    public function __construct(
        private RendererInputFactory $inputFactory,
        private RendererRunner $runner,
    ) {}

    public function renderGeneration(string $generationId): RenderResult
    {
        $generation = Generation::query()->find($generationId);
        if ($generation === null) {
            return RenderResult::failure("Generation not found: {$generationId}", exitCode: 2);
        }

        $project = Project::query()
            ->where('project_id', $generation->project_id)
            ->first();

        if ($project === null) {
            return RenderResult::failure(
                "No Project row matches generation project_id \"{$generation->project_id}\".",
                exitCode: 2,
            );
        }

        try {
            $prepared = $this->inputFactory->prepare($generation, $project);
        } catch (SiteRenderException $exception) {
            return RenderResult::failure($exception->getMessage(), exitCode: 2);
        }

        try {
            return $this->runner->run($prepared);
        } finally {
            $this->inputFactory->cleanupTemp($prepared);
        }
    }
}