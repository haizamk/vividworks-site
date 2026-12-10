<?php

namespace App\Console\Commands;

use App\Support\SiteRender\SiteRenderService;
use Illuminate\Console\Command;

class SiteSpecRenderCommand extends Command
{
    protected $signature = 'sitespec:render {generation_id : UUID of the generation row to render}';

    protected $description = 'Render static HTML/CSS for one generation using the SiteSpec renderer CLI';

    public function handle(SiteRenderService $service): int
    {
        $generationId = (string) $this->argument('generation_id');
        if ($generationId === '') {
            $this->error('generation_id is required.');

            return self::FAILURE;
        }

        $result = $service->renderGeneration($generationId);

        if (! $result->success) {
            $this->error($result->errorMessage ?? 'Render failed.');
            if ($result->stderr !== '') {
                $this->line($result->stderr);
            }
            if ($result->timedOut) {
                $this->warn('Renderer timed out.');
            }
            if ($result->outputDirectory !== null && is_dir($result->outputDirectory)) {
                $this->warn("Partial output may exist at: {$result->outputDirectory}");
            }

            return $result->exitCode !== 0 ? $result->exitCode : self::FAILURE;
        }

        $manifestPath = $result->outputDirectory.'/manifest.json';
        $this->info('Render succeeded.');
        $this->line("Output: {$result->outputDirectory}");
        $this->line("Manifest: {$manifestPath}");
        if (is_array($result->manifest) && isset($result->manifest['output_sha256'])) {
            $this->line('output_sha256: '.$result->manifest['output_sha256']);
        }
        $this->line("Duration: {$result->durationMs} ms");

        return self::SUCCESS;
    }
}