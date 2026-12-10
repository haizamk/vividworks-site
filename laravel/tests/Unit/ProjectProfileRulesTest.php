<?php

namespace Tests\Unit;

use App\Support\ProjectProfile\ProjectProfileRules;
use PHPUnit\Framework\TestCase;

class ProjectProfileRulesTest extends TestCase
{
    public function test_nullable_contact_fields_pass(): void
    {
        $normalized = ProjectProfileRules::normalize([
            'business_name' => null,
            'primary_whatsapp' => '  ',
        ]);
        $this->assertNull($normalized['primary_whatsapp']);
        $this->assertSame([], ProjectProfileRules::validate($normalized));
    }

    public function test_invalid_email_is_rejected(): void
    {
        $errors = ProjectProfileRules::validate([
            'primary_email' => 'not-an-email',
        ]);
        $this->assertArrayHasKey('primary_email', $errors);
    }

    public function test_international_phone_formats_are_preserved(): void
    {
        $raw = '+44 20 7946 0958';
        $normalized = ProjectProfileRules::normalize([
            'primary_phone' => $raw,
            'primary_whatsapp' => '+1 (415) 555-0100',
        ]);
        $this->assertSame($raw, $normalized['primary_phone']);
        $this->assertSame('+1 (415) 555-0100', $normalized['primary_whatsapp']);
        $this->assertSame([], ProjectProfileRules::validate($normalized));
    }
}