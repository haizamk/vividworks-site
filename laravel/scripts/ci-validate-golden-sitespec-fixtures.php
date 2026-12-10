#!/usr/bin/env php
<?php

declare(strict_types=1);

use App\Support\SiteSpec\ActiveTemplateCatalogue;
use App\Support\SiteSpec\SiteSpecRequestContext;
use App\Support\SiteSpec\SiteSpecSemanticValidator;
use App\Support\SiteSpec\SiteSpecStructuralValidator;

require __DIR__.'/../vendor/autoload.php';

$pattern = $argv[1] ?? dirname(__DIR__, 2).'/packages/sitespec-renderer/fixtures/sitespec/*.json';
/** @var list<string>|false $files */
$files = glob($pattern);
if ($files === false || $files === []) {
    fwrite(STDERR, "No fixture files matched: {$pattern}\n");
    exit(1);
}

sort($files);

$structural = SiteSpecStructuralValidator::fromCanonicalFile();
$semantic = new SiteSpecSemanticValidator();

foreach ($files as $path) {
    $raw = file_get_contents($path);
    if ($raw === false) {
        fwrite(STDERR, "read fail {$path}\n");
        exit(1);
    }

    $obj = json_decode($raw);
    if (! is_object($obj)) {
        fwrite(STDERR, "json fail {$path}\n");
        exit(1);
    }

    if (! $structural->validate($obj)->valid) {
        fwrite(STDERR, "struct fail {$path}\n");
        exit(1);
    }

    $pageCount = count($obj->pages);
    $context = new SiteSpecRequestContext($pageCount, ActiveTemplateCatalogue::ids(), []);
    if (! $semantic->validate($obj, $context)->valid) {
        fwrite(STDERR, "sem fail {$path}\n");
        exit(1);
    }
}

fwrite(STDOUT, 'Validated '.count($files)." golden SiteSpec fixtures.\n");

exit(0);