<?php

namespace App\Support\DesignAgent;

use App\Support\SiteSpec\SiteSpecStructuralValidator;
use stdClass;

/**
 * Structural validation for a synchronous Design Agent (W1) JSON body.
 *
 * This is not the async callback envelope: no job_id, stage, or generation_id.
 */
final class DesignAgentSyncResponseRules
{
    /**
     * @var list<string>
     */
    private const PACKAGES = ['free', 'grow', 'pro', 'elite'];

    /**
     * @return array{errors: array<string, string>, success: DesignAgentSyncSuccess|null}
     */
    public static function parseSuccess(mixed $decoded): array
    {
        if (! $decoded instanceof stdClass) {
            return self::failed(['body' => 'Response must be a JSON object.']);
        }

        $errors = [];

        if (($decoded->schema_version ?? null) !== '1.1') {
            $errors['schema_version'] = 'schema_version must be 1.1.';
        }

        if (($decoded->status ?? null) !== 'ok') {
            $errors['status'] = 'status must be ok.';
        }

        $projectId = self::requiredString($decoded->project_id ?? null);
        $requestId = self::requiredString($decoded->request_id ?? null);
        if ($projectId === null) {
            $errors['project_id'] = 'project_id is required.';
        }
        if ($requestId === null) {
            $errors['request_id'] = 'request_id is required.';
        }

        $package = $decoded->package ?? null;
        if (! is_string($package) || ! in_array($package, self::PACKAGES, true)) {
            $errors['package'] = 'package must be one of free, grow, pro or elite.';
        }

        $sitespec = $decoded->sitespec ?? null;
        if (! $sitespec instanceof stdClass) {
            $errors['sitespec'] = 'sitespec must be an object.';
        } elseif ($errors === []) {
            foreach (SiteSpecStructuralValidator::fromCanonicalFile()->validate($sitespec)->violations as $violation) {
                $suffix = $violation->path === '' ? '' : '/'.$violation->path;
                $errors['sitespec'.$suffix] = $violation->message;
            }
        }

        $revisionMetadata = $decoded->revision_metadata ?? null;
        if (! $revisionMetadata instanceof stdClass) {
            $errors['revision_metadata'] = 'revision_metadata must be an object.';
        }

        $mediaAllowlist = [];
        if (! property_exists($decoded, 'media_allowlist') || ! is_array($decoded->media_allowlist)) {
            $errors['media_allowlist'] = 'media_allowlist must be an array.';
        } else {
            foreach ($decoded->media_allowlist as $index => $entry) {
                if (! is_string($entry)) {
                    $errors['media_allowlist['.$index.']'] = 'media_allowlist entries must be strings.';

                    break;
                }
                $mediaAllowlist[] = $entry;
            }
        }

        if ($errors !== [] || $projectId === null || $requestId === null || ! is_string($package)) {
            return self::failed($errors);
        }

        return [
            'errors' => [],
            'success' => new DesignAgentSyncSuccess(
                $projectId,
                $requestId,
                $package,
                $sitespec,
                $mediaAllowlist,
                $revisionMetadata,
            ),
        ];
    }

    /**
     * @param  array<string, string>  $errors
     * @return array{errors: array<string, string>, success: null}
     */
    private static function failed(array $errors): array
    {
        return ['errors' => $errors, 'success' => null];
    }

    private static function requiredString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }
}