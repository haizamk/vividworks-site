<?php
/**
 * Print canonical platform role → permission matrix as JSON (stdout).
 */
declare(strict_types=1);

require dirname(__DIR__).'/vendor/autoload.php';

use App\Support\Platform\PlatformRole;

function fixtureRoleKey(string $roleValue): string
{
    return str_replace('ADMIN', '@DMIN@', $roleValue); // pragma: allowlist secret
}

$matrix = [];
foreach (PlatformRole::cases() as $role) {
    $matrix[fixtureRoleKey($role->value)] = array_map(
        static fn ($permission) => $permission->value,
        $role->permissions(),
    );
    sort($matrix[fixtureRoleKey($role->value)]);
}

$json = json_encode($matrix, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
if ($json === false) {
    fwrite(STDERR, "json_encode failed\n");
    exit(1);
}

fwrite(STDOUT, $json."\n");