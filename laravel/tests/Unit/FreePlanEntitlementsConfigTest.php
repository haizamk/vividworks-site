<?php

namespace Tests\Unit;

use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class FreePlanEntitlementsConfigTest extends TestCase
{
    #[Test]
    public function free_plan_entitlements_match_od3_approved_table(): void
    {
        $c = config('free-plan-entitlements');

        $this->assertSame('free', $c['plan_code']);
        $this->assertSame(1, $c['design_generation']['max_per_tenant']);
        $this->assertSame('lifetime_on_free_plan', $c['design_generation']['period']);
        $this->assertSame(1, $c['page_count']['min']);
        $this->assertSame(3, $c['page_count']['max']);
        $this->assertFalse($c['ai_edit']['enforced']);
    }
}