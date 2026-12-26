<?php
// pragma: allowlist secret

namespace Tests\Unit\Platform;

use App\Support\CsvFormulaNeutralizer;
use App\Support\TrustedProxyConfig;
use PHPUnit\Framework\TestCase;

class PhaseKHardeningHelpersTest extends TestCase
{
    public function test_csv_formula_neutralizer_prefixes_dangerous_values(): void
    {
        $this->assertSame("'=CMD|' /C calc'!A0", CsvFormulaNeutralizer::neutralize("=CMD|' /C calc'!A0"));
        $this->assertSame("'+2+3", CsvFormulaNeutralizer::neutralize('+2+3'));
        $this->assertSame("'-2+3", CsvFormulaNeutralizer::neutralize('-2+3'));
        $this->assertSame("'@SUM(1+1)", CsvFormulaNeutralizer::neutralize('@SUM(1+1)'));
        $this->assertSame("'\t=1+1", CsvFormulaNeutralizer::neutralize("\t=1+1"));
        $this->assertSame("'\r=1+1", CsvFormulaNeutralizer::neutralize("\r=1+1"));
        $this->assertSame("' =1+1", CsvFormulaNeutralizer::neutralize(' =1+1'));
    }

    public function test_csv_formula_neutralizer_preserves_ordinary_values(): void
    {
        $this->assertSame('', CsvFormulaNeutralizer::neutralize(null));
        $this->assertSame('', CsvFormulaNeutralizer::neutralize(''));
        $this->assertSame('Aina', CsvFormulaNeutralizer::neutralize('Aina'));
        $this->assertSame('aina@example.com', CsvFormulaNeutralizer::neutralize('aina@example.com'));
        $this->assertSame('Kedai Kopi Jaya', CsvFormulaNeutralizer::neutralize('Kedai Kopi Jaya'));
        $this->assertSame('2026-12-26T04:45:00+00:00', CsvFormulaNeutralizer::neutralize('2026-12-26T04:45:00+00:00'));
    }

    public function test_trusted_proxy_config_resolves_defaults_and_rejects_wildcards(): void
    {
        $this->assertSame(TrustedProxyConfig::DEFAULT_PROXIES, TrustedProxyConfig::resolve(null));
        $this->assertSame(TrustedProxyConfig::DEFAULT_PROXIES, TrustedProxyConfig::resolve('   '));
        $this->assertSame(['127.0.0.1'], TrustedProxyConfig::resolve('*'));
        $this->assertSame(['127.0.0.1'], TrustedProxyConfig::resolve('**, *'));
        $this->assertSame(
            ['127.0.0.1', '10.0.1.0/24'],
            TrustedProxyConfig::resolve('127.0.0.1, *, 10.0.1.0/24, invalid-host, 999.0.0.1/24, 10.0.1.0/33'),
        );
    }

    public function test_trusted_proxy_config_supports_ipv6_cidr(): void
    {
        $this->assertTrue(TrustedProxyConfig::isValidIpOrCidr('::1'));
        $this->assertTrue(TrustedProxyConfig::isValidIpOrCidr('fdcd:ffb1:72f0::/64'));
        $this->assertFalse(TrustedProxyConfig::isValidIpOrCidr('fdcd:ffb1:72f0::/129'));
    }
}
