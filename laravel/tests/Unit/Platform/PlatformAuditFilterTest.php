<?php
// pragma: allowlist secret

namespace Tests\Unit\Platform;

use App\Support\Platform\PlatformAuditFilter;
use PHPUnit\Framework\TestCase;

class PlatformAuditFilterTest extends TestCase
{
    public function test_support_allowlist_matches_phase_b_oq3_examples(): void
    {
        $this->assertSame(
            [
                'inquiry.viewed',
                'inquiry.exported',
                'support.customer.viewed',
                'support.tenant.viewed',
                'support.project.viewed',
            ],
            PlatformAuditFilter::supportAllowlist(),
        );
    }
}