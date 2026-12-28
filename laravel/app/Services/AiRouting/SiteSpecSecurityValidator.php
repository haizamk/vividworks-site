<?php
// pragma: allowlist secret

namespace App\Services\AiRouting;

final class SiteSpecSecurityValidator
{
    /** @var list<string> */
    private const FORBIDDEN_PATTERNS = [
        '<script',
        'javascript:',
        'vbscript:',
        'data:image/',
        'onerror=',
        'onload=',
        'onclick=',
    ];

    /**
     * @param  array<string, mixed>  $siteSpec
     * @return array{valid: bool, reason?: string}
     */
    public function validate(array $siteSpec): array
    {
        $serialized = json_encode($siteSpec, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        if (! is_string($serialized)) {
            return ['valid' => false, 'reason' => 'SiteSpec tidak dapat diserialisasi sebagai JSON.'];
        }

        $lower = strtolower($serialized);
        foreach (self::FORBIDDEN_PATTERNS as $pattern) {
            if (str_contains($lower, $pattern)) {
                return ['valid' => false, 'reason' => "Corak tidak selamat dikesan dalam SiteSpec: {$pattern}"];
            }
        }

        if (isset($siteSpec['image_requests'])) {
            if (! is_array($siteSpec['image_requests'])) {
                return ['valid' => false, 'reason' => 'Medan image_requests mestilah senarai (array).'];
            }
            if (count($siteSpec['image_requests']) > 3) {
                return ['valid' => false, 'reason' => 'Maksimum 3 item image_requests dibenarkan.'];
            }
        }

        return ['valid' => true];
    }
}
