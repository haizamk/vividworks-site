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

    public function test_resolve_support_action_filters_drops_non_allowlisted_actions(): void
    {
        $resolved = PlatformAuditFilter::resolveSupportActionFilters([
            'inquiry.viewed',
            'staff.deactivated',
            'billing.catalog.live.write',
            'support.tenant.viewed',
        ]);

        $this->assertSame(['inquiry.viewed', 'support.tenant.viewed'], $resolved);
    }
}