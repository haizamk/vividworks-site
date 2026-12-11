<?php

$repoRendererCli = dirname(__DIR__, 2)
    .DIRECTORY_SEPARATOR.'packages'
    .DIRECTORY_SEPARATOR.'sitespec-renderer'
    .DIRECTORY_SEPARATOR.'dist'
    .DIRECTORY_SEPARATOR.'cli.js';

$dockerCli = '/opt/sitespec-renderer/dist/cli.js';

$defaultCli = is_file($dockerCli) ? $dockerCli : $repoRendererCli;

return [

    'node_binary' => env('SITE_SPEC_RENDERER_NODE', 'node'),

    'cli_path' => env('SITE_SPEC_RENDERER_CLI', $defaultCli),

    'timeout_seconds' => (int) env('SITE_SPEC_RENDERER_TIMEOUT', 120),

    'output_disk' => env('SITE_SPEC_RENDERER_OUTPUT_DISK', 'local'),

    'output_prefix' => env('SITE_SPEC_RENDERER_OUTPUT_PREFIX', 'renders'),

    'release_prefix' => env('SITE_SPEC_RENDERER_RELEASE_PREFIX', 'releases'),

];