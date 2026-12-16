<?php

namespace Tests\Feature\Billing;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BillingSandboxCatalogTokenTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_follows_inquiry_bearer_token_contract(): void
    {
        config(['services.admin.token' => '']); // pragma: allowlist secret
        $this->putJson('/api/billing/sandbox-catalog/grow-monthly', [
            'amount' => '1.00',
            'currency' => 'USD',
        ], ['Authorization' => 'Bearer test-admin-token']) // pragma: allowlist secret
            ->assertNotFound()
            ->assertExactJson(['message' => 'Tidak dijumpai.']);

        config(['services.admin.token' => 'test-admin-token']); // pragma: allowlist secret
        $this->putJson('/api/billing/sandbox-catalog/grow-monthly', [
            'amount' => '1.00',
            'currency' => 'USD',
        ])
            ->assertUnauthorized()
            ->assertExactJson(['message' => 'Tidak dibenarkan.']);

        $this->putJson('/api/billing/sandbox-catalog/grow-monthly', [
            'amount' => '1.00',
            'currency' => 'USD',
        ], ['Authorization' => 'Bearer salah'])
            ->assertUnauthorized();

        $this->putJson('/api/billing/sandbox-catalog/grow-monthly', [
            'amount' => '1.00',
            'currency' => 'USD',
        ], ['Authorization' => 'Bearer test-admin-token']) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('plan_code', 'grow')
            ->assertJsonPath('amount', '1.00')
            ->assertJsonPath('currency', 'USD')
            ->assertJsonPath('sandbox_test_only', true);
    }
}
