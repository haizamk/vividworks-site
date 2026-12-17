<?php
// pragma: allowlist secret

namespace Tests\Unit\Platform;

use App\Support\Platform\PlatformAuditFilter;
use PHPUnit\Framework\TestCase;

/**
 * K4: SUPPORT-facing audit actions recorded in app code must stay on the allowlist.
 */
class PlatformAuditSupportAllowlistCompletenessTest extends TestCase
{
    /** @return list<string> */
    private static function supportFacingRecordedActions(): array
    {
        return [
            'inquiry.viewed',
            'inquiry.exported',
            'support.customer.viewed',
            'support.tenant.viewed',
            'support.project.viewed',
        ];
    }

    /** @return list<string> */
    private static function sensitiveRecordedActions(): array
    {
        return [
            'platform_staff.created',
            'platform_staff.role_changed',
            'platform_staff.deactivated',
            'platform_staff.reactivated',
            'billing.subscription_adjusted',
            'billing.webhook_replayed',
            'billing.sandbox_catalog_updated',
            'billing.live_catalog_updated',
            'tenant.status_changed',
            'customer.user.suspended',
            'project.deleted',
        ];
    }

    public function test_support_facing_recorded_actions_are_allowlisted(): void
    {
        $allowlist = PlatformAuditFilter::supportAllowlist();

        foreach (self::supportFacingRecordedActions() as $action) {
            $this->assertContains($action, $allowlist, $action);
            $this->assertTrue(PlatformAuditFilter::isSupportAllowlisted($action), $action);
        }
    }

    public function test_allowlist_has_no_billing_or_staff_mutations(): void
    {
        foreach (PlatformAuditFilter::supportAllowlist() as $action) {
            $this->assertStringNotContainsString('platform_staff.', $action);
            $this->assertStringNotContainsString('billing.', $action);
            $this->assertStringNotContainsString('tenant.status', $action);
        }

        foreach (self::sensitiveRecordedActions() as $action) {
            $this->assertFalse(PlatformAuditFilter::isSupportAllowlisted($action), $action);
        }
    }
}