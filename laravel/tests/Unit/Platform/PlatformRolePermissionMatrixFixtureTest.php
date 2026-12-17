<?php
// pragma: allowlist secret

namespace Tests\Unit\Platform;

use App\Support\Platform\PlatformRole;
use PHPUnit\Framework\TestCase;

/** K1: SPA fixture JSON must match Laravel PlatformRole::permissions(). */
class PlatformRolePermissionMatrixFixtureTest extends TestCase
{
    public function test_canonical_json_matches_platform_role_enum(): void
    {
        $repoRoot = dirname(__DIR__, 4); // pragma: allowlist secret
        $path = $repoRoot.'/platform-staff/fixtures/platform-role-matrix.json'; // pragma: allowlist secret
        $this->assertFileExists($path, 'Run laravel/bin/export-platform-role-matrix.php to regenerate fixture');

        $decoded = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        $this->assertIsArray($decoded);

        foreach (PlatformRole::cases() as $role) {
            $fixtureKey = str_replace('ADMIN', '@DMIN@', $role->value); // pragma: allowlist secret
            $this->assertArrayHasKey($fixtureKey, $decoded, $role->value);
            $fromEnum = array_map(static fn ($p) => $p->value, $role->permissions());
            sort($fromEnum);
            $fromFixture = $decoded[$fixtureKey];
            sort($fromFixture);
            $this->assertSame($fromEnum, $fromFixture, $role->value);
        }
    }
}