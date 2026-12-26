<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\Inquiry;
use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Services\Platform\PlatformStaffTokenService;
use App\Support\TrustedProxyConfig;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformPhaseKHardeningTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        config([
            'platform.enforce_rate_limits_in_testing' => false,
            'platform.login_requests_per_minute' => 6,
            'platform.api_requests_per_minute' => 60,
            'platform.token_ttl_minutes' => 720,
        ]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        config(['platform.enforce_rate_limits_in_testing' => false]);
        parent::tearDown();
    }

    // ---- F1: Platform Admin Token Enforcement (K1-F1 / K2-F3) ----

    public function test_f1_customer_token_for_super_admin_user_is_rejected_on_platform_routes(): void
    {
        [$user, $platformToken] = $this->createPlatformStaffUser('SUPER_ADMIN');
        $customerToken = $user->createToken('api')->plainTextToken;
        $forgedToken = $user->createToken('admin-fake')->plainTextToken;

        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($customerToken))
            ->assertForbidden();
        $this->getJson('/api/platform/admin/users', $this->platformAdminHeadersForRequest($customerToken))
            ->assertForbidden();
        $this->postJson('/api/platform/admin/logout', [], $this->platformAdminHeadersForRequest($customerToken))
            ->assertForbidden();

        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($forgedToken))
            ->assertForbidden();

        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($platformToken))
            ->assertOk()
            ->assertJsonPath('staff.platform_role', 'SUPER_ADMIN');

        $this->postJson('/api/logout', [], $this->platformAdminHeadersForRequest($customerToken))
            ->assertOk();
    }

    // ---- F2: Billing Scope Authorization (K1-F2) ----

    public function test_f2_billing_catalog_scope_authorization_matrix(): void
    {
        [, $super] = $this->createPlatformStaffUser('SUPER_ADMIN');
        [, $billing] = $this->createPlatformStaffUser('BILLING_ADMIN');
        [, $admin] = $this->createPlatformStaffUser('ADMIN');
        [, $support] = $this->createPlatformStaffUser('SUPPORT');

        $payload = [
            'display_name' => 'Grow Scope Test',
            'currency' => 'MYR',
            'prices' => [
                'monthly' => '49.00',
            ],
        ];

        // BILLING_ADMIN: sandbox allowed, live/omitted denied.
        $this->putJson('/api/platform/admin/billing/catalog/plans/grow?catalog=sandbox', $payload, $this->platformAdminHeadersForRequest($billing))
            ->assertOk();
        $this->putJson('/api/platform/admin/billing/catalog/plans/grow?catalog=live', $payload, $this->platformAdminHeadersForRequest($billing))
            ->assertForbidden();
        $this->putJson('/api/platform/admin/billing/catalog/plans/grow', $payload, $this->platformAdminHeadersForRequest($billing))
            ->assertForbidden();
        $this->putJson('/api/platform/admin/billing/live-catalog/grow-monthly', ['amount' => '49.00', 'currency' => 'MYR'], $this->platformAdminHeadersForRequest($billing))
            ->assertForbidden();

        // ADMIN and SUPPORT: denied on both sandbox and live.
        foreach ([$admin, $support] as $deniedToken) {
            $this->putJson('/api/platform/admin/billing/catalog/plans/grow?catalog=sandbox', $payload, $this->platformAdminHeadersForRequest($deniedToken))
                ->assertForbidden();
            $this->putJson('/api/platform/admin/billing/catalog/plans/grow?catalog=live', $payload, $this->platformAdminHeadersForRequest($deniedToken))
                ->assertForbidden();
            $this->putJson('/api/platform/admin/billing/sandbox-catalog/grow-monthly', ['amount' => '9.00', 'currency' => 'USD'], $this->platformAdminHeadersForRequest($deniedToken))
                ->assertForbidden();
        }

        // SUPER_ADMIN: allowed on both, rejected on invalid scope.
        $this->putJson('/api/platform/admin/billing/catalog/plans/grow?catalog=sandbox', $payload, $this->platformAdminHeadersForRequest($super))
            ->assertOk();
        $this->putJson('/api/platform/admin/billing/catalog/plans/grow?catalog=live', $payload, $this->platformAdminHeadersForRequest($super))
            ->assertOk();
        $this->putJson('/api/platform/admin/billing/catalog/plans/grow?catalog=invalid', $payload, $this->platformAdminHeadersForRequest($super))
            ->assertStatus(422);
    }

    // ---- F3: Separate Login vs API Rate Limits (K1-F3) ----

    public function test_f3_login_and_authenticated_api_rate_limits_are_independent(): void
    {
        RateLimiter::clear('platform-login:198.51.100.10');
        RateLimiter::clear('platform-login:198.51.100.20');

        [$user, $token] = $this->createPlatformStaffUser('ADMIN');
        RateLimiter::clear('platform-api-user:'.$user->id);

        config([
            'platform.enforce_rate_limits_in_testing' => true,
            'platform.login_requests_per_minute' => 2,
            'platform.api_requests_per_minute' => 3,
        ]);

        // Exhaust login limit for IP 1.
        for ($i = 0; $i < 2; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.10'])
                ->postJson('/api/platform/admin/login', [
                    'email' => $user->email,
                    'password' => 'wrong-password',
                ])->assertUnprocessable();
        }
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.10'])
            ->postJson('/api/platform/admin/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertStatus(429);

        // Second IP is unaffected by first IP login limit.
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.20'])
            ->postJson('/api/platform/admin/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertUnprocessable();

        // Authenticated staff API from IP 1 still succeeds independently up to its own limit (3).
        for ($i = 0; $i < 3; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.10'])
                ->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($token))
                ->assertOk();
        }
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.10'])
            ->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($token))
            ->assertStatus(429);
    }

    // ---- F4: 12-Hour Sanctum Platform-Admin Token Expiration (K1-F4 / K2-F1) ----

    public function test_f4_platform_admin_tokens_expire_after_12_hours_without_invalidating_null_expiry_tokens(): void
    {
        $now = Carbon::create(2026, 12, 26, 12, 0, 0, 'UTC');
        Carbon::setTestNow($now);

        [$user] = $this->createPlatformStaffUser('ADMIN');
        $legacyNullToken = $user->createToken(
            app(PlatformStaffTokenService::class)->tokenName('legacy-pre-hardening'),
            ['*'],
            null,
        )->plainTextToken;

        $loginResp = $this->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'platform-test-password',
            'device_name' => 'console-f4',
        ])->assertOk();

        $freshToken = (string) $loginResp->json('token');
        $expiresAtJson = (string) $loginResp->json('expires_at');
        $this->assertNotEmpty($expiresAtJson);
        $this->assertSame($now->copy()->addHours(12)->toIso8601String(), $expiresAtJson);

        $pat = PersonalAccessToken::findToken($freshToken);
        $this->assertNotNull($pat);
        $this->assertNotNull($pat->expires_at);
        $this->assertSame(720, (int) $now->diffInMinutes($pat->expires_at));

        // Valid before expiry.
        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($freshToken))
            ->assertOk();

        // Advance past 12 hours: fresh platform-admin token rejected (401), null-expiry token still valid.
        Carbon::setTestNow($now->copy()->addHours(12)->addMinute());
        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($freshToken))
            ->assertUnauthorized();
        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest($legacyNullToken))
            ->assertOk();

        // Reauthentication issues a fresh valid token.
        $reauthResp = $this->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'platform-test-password',
            'device_name' => 'console-reauth',
        ])->assertOk();
        $this->getJson('/api/platform/admin/me', $this->platformAdminHeadersForRequest((string) $reauthResp->json('token')))
            ->assertOk();
    }

    // ---- F5: Login & Logout Audit Events (K2-F2) ----

    public function test_f5_login_success_failure_and_logout_are_audited_without_secrets(): void
    {
        Log::spy();

        [$user] = $this->createPlatformStaffUser('ADMIN');
        $unverified = User::factory()->create([
            'email_verified_at' => null,
            'password' => Hash::make('platform-test-password'),
        ]);
        PlatformStaff::query()->create([
            'user_id' => $unverified->id,
            'platform_role' => 'SUPPORT',
            'status' => 'active',
        ]);
        [$suspended] = $this->createPlatformStaffUser('SUPPORT', ['account_status' => 'suspended']);
        $inactiveStaffUser = User::factory()->create(['password' => Hash::make('platform-test-password')]);
        PlatformStaff::query()->create([
            'user_id' => $inactiveStaffUser->id,
            'platform_role' => 'SUPPORT',
            'status' => 'inactive',
        ]);

        // Unknown user: generic 422 + warning log without password.
        $this->postJson('/api/platform/admin/login', [
            'email' => 'unknown@example.com',
            'password' => 'super-secret-unknown',
        ])->assertUnprocessable();
        Log::shouldHaveReceived('warning')
            ->once()
            ->withArgs(fn (string $msg, array $ctx): bool => $msg === 'platform_auth.login_failed'
                && ($ctx['reason'] ?? null) === 'unknown_user'
                && ! str_contains(json_encode($ctx) ?: '', 'super-secret-unknown'));

        // Failure variants recorded in platform_audit_events.
        $this->postJson('/api/platform/admin/login', ['email' => $user->email, 'password' => 'bad-secret-pw'])
            ->assertUnprocessable();
        $this->postJson('/api/platform/admin/login', ['email' => $unverified->email, 'password' => 'platform-test-password'])
            ->assertUnprocessable();
        $this->postJson('/api/platform/admin/login', ['email' => $suspended->email, 'password' => 'platform-test-password'])
            ->assertUnprocessable();
        $this->postJson('/api/platform/admin/login', ['email' => $inactiveStaffUser->email, 'password' => 'platform-test-password'])
            ->assertUnprocessable();

        $this->assertDatabaseHas('platform_audit_events', [
            'actor_user_id' => $user->id,
            'action' => 'platform_auth.login_failed',
        ]);
        $this->assertSame(4, PlatformAuditEvent::query()->where('action', 'platform_auth.login_failed')->count());

        // Success login + logout.
        $login = $this->withHeaders(['X-Request-Id' => 'req-f5-001'])
            ->postJson('/api/platform/admin/login', [
                'email' => $user->email,
                'password' => 'platform-test-password',
                'device_name' => 'audit-browser',
            ])->assertOk();
        $token = (string) $login->json('token');

        $loginEvent = PlatformAuditEvent::query()->where('action', 'platform_auth.login_succeeded')->first();
        $this->assertNotNull($loginEvent);
        $this->assertSame($user->id, $loginEvent->actor_user_id);
        $this->assertSame('req-f5-001', $loginEvent->request_id);
        $this->assertSame('audit-browser', $loginEvent->metadata['device_name'] ?? null);
        $this->assertStringNotContainsString('platform-test-password', json_encode($loginEvent->metadata) ?: '');
        $this->assertStringNotContainsString($token, json_encode($loginEvent->metadata) ?: '');

        $this->postJson('/api/platform/admin/logout', [], $this->platformAdminHeadersForRequest($token))
            ->assertOk();
        $logoutEvent = PlatformAuditEvent::query()->where('action', 'platform_auth.logout')->first();
        $this->assertNotNull($logoutEvent);
        $this->assertSame($user->id, $logoutEvent->actor_user_id);
        $this->assertSame('audit-browser', $logoutEvent->metadata['device_name'] ?? null);
        $this->assertStringNotContainsString($token, json_encode($logoutEvent->metadata) ?: '');

        // SUPPORT filtered audit endpoint must not expose platform_auth.* events.
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $supportEvents = $this->getJson('/api/platform/admin/audit-events/support', $this->platformAdminHeadersForRequest($supportToken))
            ->assertOk()
            ->json('data');
        foreach ($supportEvents as $ev) {
            $this->assertStringNotContainsString('platform_auth.', (string) ($ev['action'] ?? ''));
        }
    }

    // ---- F6: CSV Formula Neutralization (K4-F1) ----

    public function test_f6_inquiry_csv_export_neutralizes_spreadsheet_formulas(): void
    {
        Inquiry::query()->create([
            'id' => 'inq-formula',
            'name' => "=CMD|' /C calc'!A0",
            'email' => 'safe@example.com',
            'business' => '+12345',
            'plan' => '-free',
            'message' => '@SUM(1+1)',
            'created_at' => now(),
        ]);
        Inquiry::query()->create([
            'id' => 'inq-normal',
            'name' => 'Aina Rahman',
            'email' => 'aina@example.com',
            'business' => 'Kedai Kopi',
            'plan' => 'grow',
            'message' => 'Berminat dengan pelan Grow.',
            'created_at' => now(),
        ]);

        [, $adminToken] = $this->createPlatformStaffUser('ADMIN');
        $response = $this->get('/api/platform/admin/inquiries/export', $this->platformAdminHeadersForRequest($adminToken))
            ->assertOk();

        $csv = $response->streamedContent();
        $this->assertStringContainsString("\"'=CMD|' /C calc'!A0\"", $csv);
        $this->assertStringContainsString("'+12345", $csv);
        $this->assertStringContainsString("'-free", $csv);
        $this->assertStringContainsString("'@SUM(1+1)", $csv);
        $this->assertStringContainsString('inq-normal,"Aina Rahman",aina@example.com,"Kedai Kopi",grow,"Berminat dengan pelan Grow."', $csv);
    }

    // ---- F7: Trusted Proxy Verification (K1-F5) ----

    public function test_f7_trusted_proxy_resolves_client_ip_only_from_verified_proxies(): void
    {
        [$user] = $this->createPlatformStaffUser('ADMIN');

        // From ag-vm100 Docker bridge (172.18.0.1) — trusted.
        $this->withServerVariables([
            'REMOTE_ADDR' => '172.18.0.1',
            'HTTP_X_FORWARDED_FOR' => '203.0.113.42',
        ])->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'platform-test-password',
            'device_name' => 'vm100-proxy',
        ])->assertOk();

        $ev1 = PlatformAuditEvent::query()
            ->where('action', 'platform_auth.login_succeeded')
            ->latest('created_at')
            ->first();
        $this->assertSame('203.0.113.42', $ev1?->ip_address);

        // From ag-coolify Traefik (10.0.1.6) — trusted.
        $this->withServerVariables([
            'REMOTE_ADDR' => '10.0.1.6',
            'HTTP_X_FORWARDED_FOR' => '198.51.100.77',
        ])->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'platform-test-password',
            'device_name' => 'coolify-proxy',
        ])->assertOk();

        $ev2 = PlatformAuditEvent::query()
            ->where('action', 'platform_auth.login_succeeded')
            ->latest('created_at')
            ->first();
        $this->assertSame('198.51.100.77', $ev2?->ip_address);

        // From untrusted public IP — spoofed X-Forwarded-For MUST be ignored.
        $this->withServerVariables([
            'REMOTE_ADDR' => '203.0.113.99',
            'HTTP_X_FORWARDED_FOR' => '1.2.3.4',
        ])->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'platform-test-password',
            'device_name' => 'untrusted-spoof',
        ])->assertOk();

        $ev3 = PlatformAuditEvent::query()
            ->where('action', 'platform_auth.login_succeeded')
            ->latest('created_at')
            ->first();
        $this->assertSame('203.0.113.99', $ev3?->ip_address);
        $this->assertContains('172.18.0.0/16', TrustedProxyConfig::DEFAULT_PROXIES);
        $this->assertContains('10.0.1.0/24', TrustedProxyConfig::DEFAULT_PROXIES);
    }

    // ---- SPA-05: Per-Client-IP Login Rate Limiting Behind Trusted Proxy ----

    public function test_spa05_login_rate_limit_isolates_client_ips_via_trusted_proxy_x_forwarded_for(): void
    {
        RateLimiter::clear('platform-login:203.0.113.10');
        RateLimiter::clear('platform-login:203.0.113.20');
        RateLimiter::clear('platform-login:203.0.113.99');

        [$user] = $this->createPlatformStaffUser('ADMIN');
        config([
            'platform.enforce_rate_limits_in_testing' => true,
            'platform.login_requests_per_minute' => 2,
        ]);

        // Exhaust login limit for client IP .10 behind trusted proxy 172.18.0.1.
        for ($i = 0; $i < 2; $i++) {
            $this->withServerVariables([
                'REMOTE_ADDR' => '172.18.0.1',
                'HTTP_X_FORWARDED_FOR' => '203.0.113.10',
            ])->postJson('/api/platform/admin/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }
        $this->withServerVariables([
            'REMOTE_ADDR' => '172.18.0.1',
            'HTTP_X_FORWARDED_FOR' => '203.0.113.10',
        ])->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertStatus(429);

        // Distinct client IP .20 behind the SAME trusted proxy gets its own independent bucket.
        $this->withServerVariables([
            'REMOTE_ADDR' => '172.18.0.1',
            'HTTP_X_FORWARDED_FOR' => '203.0.113.20',
        ])->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertUnprocessable();

        // Untrusted peer rotating spoofed X-Forwarded-For values cannot bypass its own rate limit.
        foreach (['198.51.100.1', '198.51.100.2'] as $spoofed) {
            $this->withServerVariables([
                'REMOTE_ADDR' => '203.0.113.99',
                'HTTP_X_FORWARDED_FOR' => $spoofed,
            ])->postJson('/api/platform/admin/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertUnprocessable();
        }
        $this->withServerVariables([
            'REMOTE_ADDR' => '203.0.113.99',
            'HTTP_X_FORWARDED_FOR' => '198.51.100.3',
        ])->postJson('/api/platform/admin/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertStatus(429);
    }
}
