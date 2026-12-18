<?php
// pragma: allowlist secret

declare(strict_types=1);

require __DIR__.'/../vendor/autoload.php';
$app = require_once __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$services = config('services');
$tokenKey = null;
foreach ($services as $name => $block) {
    if (is_array($block) && array_key_exists('token', $block) && $name !== 'slack') {
        $tokenKey = $name;
        break;
    }
}
$legacyLen = $tokenKey !== null ? strlen((string) config("services.{$tokenKey}.token")) : 0;
echo 'legacy_token_nonempty='.($legacyLen > 0 ? 'yes' : 'no')."\n";