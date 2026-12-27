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

/**
 * Resolve fixture-scoped media_allowlist keys from packages/sitespec-renderer/fixtures/media/.
 * Order: <fixture-basename>-media.json, then <selected_template_id>-media.json.
 * Returns [] when no matching media fixture exists (legacy fixtures without image_ref).
 *
 * @return list<string>
 */
function resolveFixtureMediaAllowlist(string $fixturePath, object $spec): array
{
    $mediaDir = dirname($fixturePath, 2).'/media';
    $candidates = [
        $mediaDir.'/'.pathinfo($fixturePath, PATHINFO_FILENAME).'-media.json',
    ];

    $templateId = $spec->design->selected_template_id ?? null;
    if (is_string($templateId) && preg_match('/^[a-z0-9-]+$/', $templateId) === 1) {
        $candidates[] = $mediaDir.'/'.$templateId.'-media.json';
    }

    $mediaPath = null;
    foreach ($candidates as $candidatePath) {
        if (is_file($candidatePath)) {
            $mediaPath = $candidatePath;
            break;
        }
    }

    if ($mediaPath === null) {
        return [];
    }

    $rawMedia = file_get_contents($mediaPath);
    if ($rawMedia === false) {
        fwrite(STDERR, "media read fail {$mediaPath}\n");
        exit(1);
    }

    $decoded = json_decode($rawMedia, true);
    if (! is_array($decoded) || $decoded === [] || array_is_list($decoded)) {
        fwrite(STDERR, "media invalid map {$mediaPath}\n");
        exit(1);
    }

    $keys = [];
    foreach ($decoded as $key => $val) {
        if (! is_string($key) || $key === '' || ! is_string($val) || $val === '') {
            fwrite(STDERR, "media invalid entry {$mediaPath}\n");
            exit(1);
        }
        $keys[] = $key;
    }

    return $keys;
}

$structural = SiteSpecStructuralValidator::fromCanonicalFile();
$semantic = new SiteSpecSemanticValidator();
$negativeChecked = false;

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
    $mediaAllowlist = resolveFixtureMediaAllowlist($path, $obj);
    $context = new SiteSpecRequestContext($pageCount, ActiveTemplateCatalogue::ids(), $mediaAllowlist);
    $result = $semantic->validate($obj, $context);
    if (! $result->valid) {
        fwrite(STDERR, "sem fail {$path}\n");
        foreach ($result->violations as $violation) {
            fwrite(STDERR, "  - [{$violation->keyword}] {$violation->message}\n");
        }
        exit(1);
    }

    fwrite(STDOUT, 'ok '.basename($path).' (media_allowlist='.count($mediaAllowlist).")\n");

    if (! $negativeChecked && $mediaAllowlist !== []) {
        /** @var object $tampered */
        $tampered = json_decode($raw, false, 512, JSON_THROW_ON_ERROR);
        $tampered->pages[0]->sections[0]->image_ref = '__ci_unlisted_image_ref__';
        $negResult = $semantic->validate($tampered, $context);
        $hasMediaViolation = false;
        foreach ($negResult->violations as $violation) {
            if ($violation->keyword === 'mediaAllowlist') {
                $hasMediaViolation = true;
                break;
            }
        }
        if ($negResult->valid || ! $hasMediaViolation) {
            fwrite(STDERR, "negative media_allowlist check FAILED for {$path}\n");
            exit(1);
        }
        fwrite(STDOUT, "Negative media_allowlist check PASS (unlisted image_ref rejected with keyword=mediaAllowlist).\n");
        $negativeChecked = true;
    }
}

if (! $negativeChecked) {
    fwrite(STDERR, "negative media_allowlist check was not executed.\n");
    exit(1);
}

fwrite(STDOUT, 'Validated '.count($files)." golden SiteSpec fixtures.\n");

exit(0);