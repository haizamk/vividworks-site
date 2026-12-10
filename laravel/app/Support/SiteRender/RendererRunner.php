<?php

namespace App\Support\SiteRender;

use JsonException;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Symfony\Component\Process\Process;

class RendererRunner
{
    public function run(RendererPreparedInput $input): RenderResult
    {
        $node = (string) config('sitespec-renderer.node_binary');
        $cli = (string) config('sitespec-renderer.cli_path');
        $timeout = (int) config('sitespec-renderer.timeout_seconds', 120);

        if (! is_file($cli)) {
            return RenderResult::failure(
                "Renderer CLI not found at {$cli}. Build packages/sitespec-renderer or set SITE_SPEC_RENDERER_CLI.",
                exitCode: 127,
            );
        }

        $process = new Process([
            $node,
            $cli,
            '--spec',
            $input->specPath,
            '--profile',
            $input->profilePath,
            '--out',
            $input->outputDirectory,
            '--media',
            $input->mediaPath,
        ]);
        $process->setTimeout($timeout);

        $started = microtime(true);

        try {
            $process->run();
        } catch (ProcessTimedOutException) {
            $durationMs = (int) round((microtime(true) - $started) * 1000);

            return RenderResult::failure(
                "Renderer timed out after {$timeout} seconds.",
                exitCode: 124,
                stderr: $process->getErrorOutput(),
                durationMs: $durationMs,
                timedOut: true,
                outputDirectory: $input->outputDirectory,
            );
        }

        $durationMs = (int) round((microtime(true) - $started) * 1000);
        $stderr = $process->getErrorOutput();
        $exitCode = $process->getExitCode() ?? 1;

        if (! $process->isSuccessful()) {
            return RenderResult::failure(
                'Renderer process failed.',
                exitCode: $exitCode,
                stderr: $stderr,
                durationMs: $durationMs,
                outputDirectory: $input->outputDirectory,
            );
        }

        try {
            /** @var array<string, mixed> $manifest */
            $manifest = json_decode($process->getOutput(), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $exception) {
            return RenderResult::failure(
                'Renderer stdout was not valid manifest JSON: '.$exception->getMessage(),
                exitCode: $exitCode,
                stderr: $stderr,
                durationMs: $durationMs,
                outputDirectory: $input->outputDirectory,
            );
        }

        $manifestPath = $input->outputDirectory.'/manifest.json';
        if (! is_file($manifestPath)) {
            return RenderResult::failure(
                'Renderer reported success but manifest.json is missing on disk.',
                exitCode: $exitCode,
                stderr: $stderr,
                durationMs: $durationMs,
                outputDirectory: $input->outputDirectory,
            );
        }

        return new RenderResult(
            success: true,
            outputDirectory: $input->outputDirectory,
            manifest: $manifest,
            stderr: $stderr,
            exitCode: $exitCode,
            durationMs: $durationMs,
        );
    }
}