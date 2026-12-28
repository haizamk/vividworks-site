<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\AiRouting\AdminAuditLog;
use App\Models\AiRouting\AiGenerationAttempt;
use App\Models\AiRouting\AiJob;
use App\Models\AiRouting\AiPlan;
use App\Models\AiRouting\AiRoutingConfig;
use App\Models\AiRouting\GeneratedImage;
use App\Models\AiRouting\UserQuotaLedger;
use App\Models\AiRouting\UserSubdomain;
use App\Models\AiRouting\UserSubscription;
use App\Models\CustomerMediaUpload;
use App\Models\Project;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\AiRouting\AiQuotaLedgerService;
use App\Services\AiRouting\OpenRouterCatalogValidator;
use App\Services\AiRouting\VividAiHmacSigner;
use Carbon\CarbonImmutable;
use Database\Seeders\DynamicAiRoutingSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi;
use Tests\TestCase;

class DynamicAiRoutingTest extends TestCase
{
    use InteractsWithPlatformAdminApi;
    use RefreshDatabase;

    private const HMAC_SECRET = 'test-hmac-secret-at-least-32-bytes-long-0123456789';

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true);
        $this->seed(DynamicAiRoutingSeeder::class);

        config()->set('ai-routing.enabled', true);
        config()->set('ai-routing.hmac_secret', self::HMAC_SECRET);
        config()->set('ai-routing.hmac_max_skew_seconds', 300);
        config()->set('ai-routing.website_webhook_url', 'https://n8n.test/webhook/vividai/staging/website-generate');
        config()->set('ai-routing.image_webhook_url', 'https://n8n.test/webhook/vividai/staging/image-generate');
        config()->set('ai-routing.job_ttl_seconds', 240);
        Cache::forget(OpenRouterCatalogValidator::CACHE_KEY);
    }

    /**
     * @return array{0: User, 1: Tenant, 2: string}
     */
    private function createCustomerWithPlan(string $planCode = 'starter', ?CarbonImmutable $cycleStart = null): array
    {
        $user = User::factory()->create([
            'email_verified_at' => now(),
            'account_status' => 'active',
        ]);
        $tenant = Tenant::query()->create([
            'name' => 'Test Biz '.Str::random(5),
            'slug' => 'biz-'.strtolower(Str::random(6)),
            'status' => 'active',
        ]);
        TenantMembership::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        $plan = AiPlan::query()->where('code', $planCode)->firstOrFail();
        $start = ($cycleStart ?? CarbonImmutable::now('UTC'))->utc();
        UserSubscription::query()->create([
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'status' => 'active',
            'billing_cycle_start' => $start,
            'billing_cycle_end' => $planCode === 'starter' ? null : $start->addMonth(),
        ]);

        $token = $user->createToken('customer-test')->plainTextToken;

        return [$user, $tenant, $token];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function postSignedCallback(array $payload, ?int $timestamp = null, ?string $secret = null)
    {
        $rawJson = (string) json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $signer = app(VividAiHmacSigner::class);
        $headers = $signer->signedHeaders($rawJson, $timestamp, $secret);

        return $this->call(
            'POST',
            '/api/internal/n8n/callback',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_ACCEPT' => 'application/json',
                'HTTP_X_VIVIDAI_TIMESTAMP' => $headers[VividAiHmacSigner::HEADER_TIMESTAMP],
                'HTTP_X_VIVIDAI_SIGNATURE' => $headers[VividAiHmacSigner::HEADER_SIGNATURE],
            ],
            $rawJson,
        );
    }

    public function test_01_starter_website_create_lifetime_blocks_second_even_after_deletion(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['accepted' => true], 202),
        ]);

        [$user, $tenant, $token] = $this->createCustomerWithPlan('starter');

        // First website create succeeds (202)
        $res1 = $this->withToken($token)->postJson('/api/ai-routing/websites', [
            'idempotency_key' => 'req-starter-web-1',
            'business_name' => 'Kedai Kopi Satu',
            'industry' => 'food_beverage',
        ])->assertStatus(202);

        $jobId = $res1->json('job_id');
        $this->postSignedCallback([
            'job_id' => $jobId,
            'status' => 'succeeded',
            'final_model_used' => 'deepseek/deepseek-v4.1-flash-1214:floor',
            'sitespec' => ['meta' => ['title' => 'Kedai Kopi Satu']],
            'attempts' => [['attempt_no' => 1, 'is_fallback' => false, 'model_requested' => 'deepseek/deepseek-v4.1-flash-1214:floor', 'http_status' => 200, 'cost_usd' => 0.0012]],
        ])->assertOk();

        // Simulate creating and then deleting the website record
        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'vw_starter_1',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Kedai Kopi Satu',
            'created_by_user_id' => $user->id,
        ]);
        $project->delete();

        $ledger = UserQuotaLedger::query()
            ->where('user_id', $user->id)
            ->where('bucket', 'website_create_lifetime')
            ->firstOrFail();
        $this->assertSame(1, $ledger->used_count);

        // Second website create MUST still be rejected (422)
        $this->withToken($token)->postJson('/api/ai-routing/websites', [
            'idempotency_key' => 'req-starter-web-2',
            'business_name' => 'Kedai Kopi Dua',
            'industry' => 'food_beverage',
        ])->assertUnprocessable()->assertJsonValidationErrors(['quota']);
    }

    public function test_02_starter_ai_edit_enforces_2_per_myt_month_and_10_lifetime_cap(): void
    {
        $quotaService = app(AiQuotaLedgerService::class);
        [$user, $tenant] = $this->createCustomerWithPlan('starter');
        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'vw_starter_edit',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Edit Test',
            'created_by_user_id' => $user->id,
        ]);

        // Months 1..5: 2 edits per month = 10 total lifetime edits
        for ($month = 1; $month <= 5; $month++) {
            $now = CarbonImmutable::create(2026, $month, 10, 12, 0, 0, 'Asia/Kuala_Lumpur');

            $r1 = $quotaService->reserveForJob($user, 'website_edit', "m{$month}-e1", [], $project->id, $now);
            $quotaService->commitJob($r1['job']);
            $r2 = $quotaService->reserveForJob($user, 'website_edit', "m{$month}-e2", [], $project->id, $now);
            $quotaService->commitJob($r2['job']);

            // 3rd edit in same MYT month must fail
            $threw = false;
            try {
                $quotaService->reserveForJob($user, 'website_edit', "m{$month}-e3", [], $project->id, $now);
            } catch (ValidationException) {
                $threw = true;
            }
            $this->assertTrue($threw, "Expected 3rd edit in month {$month} MYT to be rejected.");
        }

        // Month 6: monthly bucket resets, BUT lifetime cap (10) MUST block any further re-edits!
        $month6 = CarbonImmutable::create(2026, 6, 10, 12, 0, 0, 'Asia/Kuala_Lumpur');
        $this->expectException(ValidationException::class);
        $quotaService->reserveForJob($user, 'website_edit', 'm6-e1', [], $project->id, $month6);
    }

    public function test_03_grow_active_cap_reopens_slot_when_website_is_deleted(): void
    {
        $quotaService = app(AiQuotaLedgerService::class);
        [$user, $tenant] = $this->createCustomerWithPlan('grow');

        // Fill all 10 active slots for Grow
        $projects = [];
        for ($i = 1; $i <= 10; $i++) {
            $projects[] = Project::query()->create([
                'tenant_id' => $tenant->id,
                'project_id' => "vw_grow_{$i}",
                'public_id' => (string) Str::uuid(),
                'display_name' => "Grow Site {$i}",
                'created_by_user_id' => $user->id,
            ]);
        }

        // 11th must fail
        $blocked = false;
        try {
            $quotaService->reserveForJob($user, 'website_create', 'grow-11', []);
        } catch (ValidationException) {
            $blocked = true;
        }
        $this->assertTrue($blocked);

        // Delete 1 website -> slot reopens!
        $projects[0]->delete();
        $res = $quotaService->reserveForJob($user, 'website_create', 'grow-11-retry', []);
        $this->assertSame('reserved', $res['job']->quota_state);
    }

    public function test_04_grow_image_quota_resets_by_billing_cycle_not_first_of_month(): void
    {
        $quotaService = app(AiQuotaLedgerService::class);
        $cycleStart = CarbonImmutable::create(2026, 12, 15, 0, 0, 0, 'UTC');
        [$user] = $this->createCustomerWithPlan('grow', $cycleStart);

        // Day 16 Dec -> cycle:2026-12-15
        $r1 = $quotaService->reserveForJob($user, 'image', 'img-1', [], null, CarbonImmutable::create(2026, 12, 16, 0, 0, 0, 'UTC'));
        $quotaService->commitJob($r1['job']);

        // Jan 1 (first of month) -> MUST still be same cycle:2026-12-15!
        $r2 = $quotaService->reserveForJob($user, 'image', 'img-2', [], null, CarbonImmutable::create(2027, 1, 1, 0, 0, 0, 'UTC'));
        $quotaService->commitJob($r2['job']);

        $ledgers = UserQuotaLedger::query()
            ->where('user_id', $user->id)
            ->where('bucket', 'image_cycle')
            ->get();

        $this->assertCount(1, $ledgers);
        $this->assertSame('cycle:2026-12-15', $ledgers->first()->period_key);
        $this->assertSame(2, $ledgers->first()->used_count);
    }

    public function test_05_concurrent_requests_on_remaining_quota_1_allow_only_one(): void
    {
        $quotaService = app(AiQuotaLedgerService::class);
        [$user] = $this->createCustomerWithPlan('starter'); // max_websites = 1 lifetime

        $successes = 0;
        $failures = 0;
        for ($i = 1; $i <= 10; $i++) {
            try {
                $quotaService->reserveForJob($user, 'website_create', "race-{$i}", []);
                $successes++;
            } catch (ValidationException) {
                $failures++;
            }
        }

        $this->assertSame(1, $successes);
        $this->assertSame(9, $failures);
    }

    public function test_06_duplicate_idempotency_key_returns_original_job_with_single_reservation(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['accepted' => true], 202),
        ]);

        [$user, , $token] = $this->createCustomerWithPlan('starter');

        $r1 = $this->withToken($token)->postJson('/api/ai-routing/websites', [
            'idempotency_key' => 'same-key-123',
            'business_name' => 'Idempotent Biz',
            'industry' => 'retail',
        ])->assertStatus(202);

        $r2 = $this->withToken($token)->postJson('/api/ai-routing/websites', [
            'idempotency_key' => 'same-key-123',
            'business_name' => 'Idempotent Biz',
            'industry' => 'retail',
        ])->assertOk()->assertJsonPath('reused', true);

        $this->assertSame($r1->json('job_id'), $r2->json('job_id'));
        $this->assertSame(1, AiJob::query()->where('user_id', $user->id)->count());
        $this->assertSame(1, UserQuotaLedger::query()->where('user_id', $user->id)->value('reserved_count'));
    }

    public function test_07_primary_fallback_records_two_attempts_with_is_fallback_true(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['accepted' => true], 202),
        ]);

        [$user, , $token] = $this->createCustomerWithPlan('starter');

        $res = $this->withToken($token)->postJson('/api/ai-routing/websites', [
            'idempotency_key' => 'fb-key-1',
            'business_name' => 'Fallback Biz',
            'industry' => 'services',
        ])->assertStatus(202);

        $jobId = $res->json('job_id');
        $this->postSignedCallback([
            'job_id' => $jobId,
            'status' => 'succeeded',
            'final_model_used' => 'openai/gpt-oss-20b:floor',
            'sitespec' => ['meta' => ['title' => 'Fallback Biz']],
            'attempts' => [
                [
                    'attempt_no' => 1,
                    'is_fallback' => false,
                    'model_requested' => 'deepseek/deepseek-v4.1-flash-1214:floor',
                    'http_status' => 429,
                    'error_code' => 'http_429',
                    'latency_ms' => 420,
                    'cost_usd' => 0,
                ],
                [
                    'attempt_no' => 2,
                    'is_fallback' => true,
                    'fallback_reason' => 'http_429',
                    'model_requested' => 'openai/gpt-oss-20b:floor',
                    'model_served' => 'openai/gpt-oss-20b',
                    'provider_name' => 'DeepInfra',
                    'http_status' => 200,
                    'tokens_in' => 1000,
                    'tokens_out' => 2000,
                    'cost_usd' => 0.0045,
                    'latency_ms' => 3100,
                ],
            ],
        ])->assertOk();

        $job = AiJob::query()->findOrFail($jobId);
        $this->assertSame('succeeded', $job->status);
        $this->assertSame('committed', $job->quota_state);
        $this->assertTrue($job->used_fallback);
        $this->assertSame(2, AiGenerationAttempt::query()->where('job_id', $jobId)->count());
        $this->assertTrue(AiGenerationAttempt::query()->where('job_id', $jobId)->where('attempt_no', 2)->value('is_fallback'));
    }

    public function test_08_primary_and_backup_both_fail_releases_quota_zero_deduction(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['accepted' => true], 202),
        ]);

        [$user, , $token] = $this->createCustomerWithPlan('starter');

        $res = $this->withToken($token)->postJson('/api/ai-routing/websites', [
            'idempotency_key' => 'fail-both-1',
            'business_name' => 'Fail Biz',
            'industry' => 'services',
        ])->assertStatus(202);

        $jobId = $res->json('job_id');
        $this->postSignedCallback([
            'job_id' => $jobId,
            'status' => 'failed',
            'error_code' => 'all_models_failed',
            'error_message' => 'Primary 503 & Backup timeout.',
            'attempts' => [
                ['attempt_no' => 1, 'is_fallback' => false, 'model_requested' => 'm1', 'http_status' => 503, 'error_code' => 'http_503'],
                ['attempt_no' => 2, 'is_fallback' => true, 'fallback_reason' => 'http_503', 'model_requested' => 'm2', 'http_status' => 504, 'error_code' => 'timeout'],
            ],
        ])->assertOk();

        $job = AiJob::query()->findOrFail($jobId);
        $this->assertSame('failed', $job->status);
        $this->assertSame('released', $job->quota_state);

        $ledger = UserQuotaLedger::query()->where('user_id', $user->id)->firstOrFail();
        $this->assertSame(0, $ledger->used_count);
        $this->assertSame(0, $ledger->reserved_count);
    }

    public function test_09_duplicate_callback_is_idempotent_no_double_charge_or_duplicate_images(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['accepted' => true], 202),
        ]);

        [$user, $tenant, $token] = $this->createCustomerWithPlan('starter');
        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'vw_img_dup',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Image Dup',
            'created_by_user_id' => $user->id,
        ]);

        $res = $this->withToken($token)->postJson('/api/ai-routing/images', [
            'idempotency_key' => 'img-dup-1',
            'website_id' => $project->id,
            'asset_id' => 'hero-image-1',
            'prompt_en' => 'Editorial cafe table, warm light, no text',
            'aspect_ratio' => '16:9',
        ])->assertStatus(202);

        $callback = [
            'job_id' => $res->json('job_id'),
            'status' => 'succeeded',
            'final_model_used' => 'google/gemini-3.1-flash-lite-image',
            'image' => [
                'asset_id' => 'hero-image-1',
                'storage_key' => "tenants/{$user->id}/projects/{$project->id}/assets/hero-image-1.webp",
                'public_url' => "https://assets.gosme.my/tenants/{$user->id}/projects/{$project->id}/assets/hero-image-1.webp",
                'prompt_en' => 'Editorial cafe table, warm light, no text',
                'aspect_ratio' => '16:9',
                'mime_type' => 'image/webp',
                'size_bytes' => 45000,
            ],
            'attempts' => [['attempt_no' => 1, 'is_fallback' => false, 'model_requested' => 'google/gemini-3.1-flash-lite-image', 'http_status' => 200]],
        ];

        $this->postSignedCallback($callback)->assertOk()->assertJsonPath('status', 'succeeded');
        $this->postSignedCallback($callback)->assertOk()->assertJsonPath('status', 'already_processed');

        $this->assertSame(1, GeneratedImage::query()->where('job_id', $res->json('job_id'))->count());
        $ledger = UserQuotaLedger::query()->where('user_id', $user->id)->where('bucket', 'image_lifetime')->firstOrFail();
        $this->assertSame(1, $ledger->used_count);
        $this->assertSame(0, $ledger->reserved_count);
    }

    public function test_flat_top_level_image_callback_persists_generated_image_and_commits_quota(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['status' => 'accepted'], 202),
        ]);

        [$user, $tenant, $token] = $this->createCustomerWithPlan('starter');
        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'vw_img_flat',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Image Flat',
            'created_by_user_id' => $user->id,
        ]);

        $res = $this->withToken($token)->postJson('/api/ai-routing/images', [
            'idempotency_key' => 'img-flat-1',
            'website_id' => $project->id,
            'asset_id' => 'hero-flat-1',
            'prompt_en' => 'Editorial cafe table, warm light, no text',
            'aspect_ratio' => '16:9',
        ])->assertStatus(202);

        $flatCallback = [
            'job_id' => $res->json('job_id'),
            'status' => 'succeeded',
            'asset_id' => 'hero-flat-1',
            'storage_key' => "tenants/{$user->id}/projects/{$project->id}/assets/hero-flat-1.png",
            'public_url' => "https://assets.gosme.my/tenants/{$user->id}/projects/{$project->id}/assets/hero-flat-1.png",
            'prompt_en' => 'Editorial cafe table, warm light, no text',
            'aspect_ratio' => '16:9',
            'mime_type' => 'image/png',
            'size_bytes' => 52000,
            'final_model_used' => 'google/gemini-3.1-flash-lite-image',
            'attempts' => [['attempt_no' => 1, 'is_fallback' => false, 'model_requested' => 'google/gemini-3.1-flash-lite-image', 'http_status' => 200]],
        ];

        $this->postSignedCallback($flatCallback)->assertOk()->assertJsonPath('status', 'succeeded');

        $saved = GeneratedImage::query()->where('job_id', $res->json('job_id'))->firstOrFail();
        $this->assertSame('hero-flat-1', $saved->asset_id);
        $this->assertSame('image/png', $saved->mime_type);
        $this->assertSame(52000, $saved->size_bytes);
        $ledger = UserQuotaLedger::query()->where('user_id', $user->id)->where('bucket', 'image_lifetime')->firstOrFail();
        $this->assertSame(1, $ledger->used_count);
        $this->assertSame(0, $ledger->reserved_count);
    }

    public function test_10_regular_user_and_admin_cannot_modify_models_or_plans(): void
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN');
        [, , $customerToken] = $this->createCustomerWithPlan('starter');
        $config = AiRoutingConfig::query()->firstOrFail();

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->patchJson('/api/platform/admin/ai-routing/configs/'.$config->id, ['is_enabled' => false])
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->patchJson('/api/platform/admin/ai-routing/plans/starter', ['max_websites' => 99])
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($customerToken))
            ->patchJson('/api/platform/admin/ai-routing/configs/'.$config->id, ['is_enabled' => false])
            ->assertForbidden();
    }

    public function test_11_super_admin_updates_model_with_openrouter_validation_and_audit_log(): void
    {
        Http::fake([
            'https://openrouter.ai/api/v1/models' => Http::response([
                'data' => [
                    ['id' => 'qwen/qwen4-35b-a3b'],
                    ['id' => 'deepseek/deepseek-v4.1-flash-1214'],
                    ['id' => 'openai/gpt-oss-20b'],
                ],
            ], 200),
        ]);

        [$superAdmin, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN');
        $config = AiRoutingConfig::query()->firstOrFail();
        $oldVersion = $config->config_version;

        // Unknown model rejected (422)
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->patchJson('/api/platform/admin/ai-routing/configs/'.$config->id, [
                'primary_model_id' => 'nonexistent/fake-model:floor',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['primary_model_id']);

        // Valid model + kill switch succeeds, bumps config_version, logs before/after
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->patchJson('/api/platform/admin/ai-routing/configs/'.$config->id, [
                'primary_model_id' => 'qwen/qwen4-35b-a3b:floor',
                'is_enabled' => false,
                'reason' => 'Ujian kill switch oleh Super Admin',
            ])
            ->assertOk()
            ->assertJsonPath('data.config_version', $oldVersion + 1)
            ->assertJsonPath('data.is_enabled', false);

        $audit = AdminAuditLog::query()
            ->where('actor_user_id', $superAdmin->id)
            ->where('action', 'ai_routing_config.updated')
            ->firstOrFail();
        $this->assertNotNull($audit->before_state);
        $this->assertNotNull($audit->after_state);
        $this->assertFalse($audit->after_state['is_enabled']);
    }

    public function test_12_unsafe_sitespec_payload_rejected_and_quota_released(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['accepted' => true], 202),
        ]);

        [$user, , $token] = $this->createCustomerWithPlan('starter');
        $res = $this->withToken($token)->postJson('/api/ai-routing/websites', [
            'idempotency_key' => 'xss-spec-1',
            'business_name' => 'XSS Test',
            'industry' => 'services',
        ])->assertStatus(202);

        $this->postSignedCallback([
            'job_id' => $res->json('job_id'),
            'status' => 'succeeded',
            'sitespec' => [
                'html' => '<script>alert(1)</script><a href="javascript:void(0)">x</a><img onerror="x" src="data:image/png;base64,abc">',
            ],
            'attempts' => [['attempt_no' => 1, 'is_fallback' => false, 'model_requested' => 'm1', 'http_status' => 200]],
        ])->assertOk()->assertJsonPath('error_code', 'spec_invalid');

        $job = AiJob::query()->findOrFail($res->json('job_id'));
        $this->assertSame('failed', $job->status);
        $this->assertSame('released', $job->quota_state);
    }

    public function test_13_website_create_with_3_image_requests_does_not_call_image_webhook_or_charge_image_quota(): void
    {
        Http::fake([
            'https://n8n.test/*' => Http::response(['accepted' => true], 202),
        ]);

        [$user, , $token] = $this->createCustomerWithPlan('starter');
        $this->withToken($token)->postJson('/api/ai-routing/websites', [
            'idempotency_key' => 'lazy-img-1',
            'business_name' => 'Lazy Image Biz',
            'industry' => 'food_beverage',
            'image_requests' => [
                ['asset_id' => 'hero-1', 'prompt_en' => 'Hero photo 1'],
                ['asset_id' => 'hero-2', 'prompt_en' => 'Hero photo 2'],
                ['asset_id' => 'hero-3', 'prompt_en' => 'Hero photo 3'],
            ],
        ])->assertStatus(202);

        Http::assertNotSent(fn ($req) => str_contains($req->url(), 'image-generate'));
        $this->assertSame(
            0,
            UserQuotaLedger::query()->where('user_id', $user->id)->where('bucket', 'image_lifetime')->count(),
        );
    }

    public function test_hmac_anti_replay_and_invalid_signature_return_401(): void
    {
        $this->postSignedCallback(['job_id' => 'fake'], time() - 301)
            ->assertStatus(401)
            ->assertJsonPath('error_code', 'signature_expired');

        $this->postSignedCallback(['job_id' => 'fake'], time(), 'wrong-secret')
            ->assertStatus(401)
            ->assertJsonPath('error_code', 'invalid_signature');
    }

    public function test_subdomain_validation_blocks_punycode_reserved_and_plan_cap(): void
    {
        [$user, , $token] = $this->createCustomerWithPlan('starter');

        $this->withToken($token)->postJson('/api/ai-routing/subdomains/validate', ['subdomain' => 'xn--bcher-kva'])
            ->assertUnprocessable();
        $this->withToken($token)->postJson('/api/ai-routing/subdomains/validate', ['subdomain' => 'admin'])
            ->assertUnprocessable();
        $this->withToken($token)->postJson('/api/ai-routing/subdomains/validate', ['subdomain' => 'kopi-sedap'])
            ->assertOk()
            ->assertJsonPath('valid', true);

        UserSubdomain::query()->create([
            'user_id' => $user->id,
            'subdomain' => 'kopi-sedap',
            'status' => 'active',
        ]);

        // Starter max_subdomains = 1
        $this->withToken($token)->postJson('/api/ai-routing/subdomains/validate', ['subdomain' => 'kopi-kedua'])
            ->assertUnprocessable();
    }

    public function test_reconciliation_sweeper_times_out_expired_jobs_and_releases_quota(): void
    {
        $quotaService = app(AiQuotaLedgerService::class);
        [$user] = $this->createCustomerWithPlan('starter');

        $expiredNow = CarbonImmutable::now('UTC')->subMinutes(10);
        ['job' => $job] = $quotaService->reserveForJob($user, 'website_create', 'sweep-1', [], null, $expiredNow);
        $this->assertSame('reserved', $job->quota_state);

        Artisan::call('ai-routing:reconcile-expired');

        $job->refresh();
        $this->assertSame('timed_out', $job->status);
        $this->assertSame('released', $job->quota_state);
        $this->assertSame(0, UserQuotaLedger::query()->where('user_id', $user->id)->value('reserved_count'));
    }

    public function test_quota_and_admin_log_endpoints_enforce_auth_and_return_expected_shapes(): void
    {
        [$superAdmin, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN');
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN');
        [$user, , $customerToken] = $this->createCustomerWithPlan('starter');

        $this->withToken($customerToken)
            ->getJson('/api/ai-routing/quota')
            ->assertOk()
            ->assertJsonPath('plan.code', 'starter')
            ->assertJsonPath('plan.max_websites', 1)
            ->assertJsonPath('plan.image_quota_limit', 6)
            ->assertJsonStructure(['enabled', 'plan', 'ledgers', 'generated_images']);

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/ai-routing/attempts')
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/ai-routing/audit-logs')
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->getJson('/api/platform/admin/ai-routing/attempts')
            ->assertOk()
            ->assertJsonStructure(['data']);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->getJson('/api/platform/admin/ai-routing/audit-logs')
            ->assertOk()
            ->assertJsonStructure(['data']);
    }

    public function test_timeout_limits_support_100000_default_up_to_300000_and_dynamic_job_ttl(): void
    {
        Http::fake([
            'https://openrouter.ai/api/v1/models' => Http::response([
                'data' => [
                    ['id' => 'deepseek/deepseek-v4.1-flash-1214'],
                    ['id' => 'openai/gpt-oss-20b'],
                    ['id' => 'qwen/qwen4-35b-a3b'],
                    ['id' => 'google/gemini-3.1-flash-lite-image'],
                    ['id' => 'google/gemini-3.1-flash-image'],
                ],
            ], 200),
        ]);

        [$superAdmin, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN');
        $config = AiRoutingConfig::query()->firstOrFail();

        $this->assertSame(100000, $config->primary_timeout_ms);
        $this->assertSame(100000, $config->backup_timeout_ms);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->patchJson('/api/platform/admin/ai-routing/configs/'.$config->id, [
                'primary_timeout_ms' => 300000,
                'backup_timeout_ms' => 300000,
                'reason' => 'Ujian had maksimum 5 minit',
            ])
            ->assertOk()
            ->assertJsonPath('data.primary_timeout_ms', 300000)
            ->assertJsonPath('data.backup_timeout_ms', 300000);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->patchJson('/api/platform/admin/ai-routing/configs/'.$config->id, [
                'primary_timeout_ms' => 300001,
                'backup_timeout_ms' => 300001,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['primary_timeout_ms', 'backup_timeout_ms']);

        $quotaService = app(AiQuotaLedgerService::class);
        [$user] = $this->createCustomerWithPlan('starter');
        $now = CarbonImmutable::now('UTC');
        ['job' => $job] = $quotaService->reserveForJob(
            $user,
            'website_create',
            'timeout-ttl-1',
            [
                'primary_timeout_ms' => 300000,
                'backup_timeout_ms' => 300000,
            ],
            null,
            $now,
        );

        $this->assertGreaterThanOrEqual($now->addSeconds(660)->getTimestamp(), $job->expires_at->getTimestamp());
        $this->assertSame(
            1,
            AdminAuditLog::query()
                ->where('actor_user_id', $superAdmin->id)
                ->where('action', 'ai_routing_config.updated')
                ->where('target_id', (string) $config->id)
                ->count(),
        );
    }

    public function test_renderer_input_factory_injects_project_generated_images_into_media_and_sitespec(): void
    {
        [$user, $tenant] = $this->createCustomerWithPlan('starter');
        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'vw_ai_render_test',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'AI Render Test',
            'created_by_user_id' => $user->id,
        ]);

        $job = AiJob::query()->create([
            'id' => (string) Str::uuid(),
            'user_id' => $user->id,
            'website_id' => $project->id,
            'plan_code' => 'starter',
            'capability' => 'image',
            'idempotency_key' => 'render-img-1',
            'status' => 'succeeded',
            'quota_state' => 'committed',
            'reserved_ledgers' => [],
            'routing_snapshot' => [],
            'used_fallback' => false,
            'total_cost_usd' => 0,
            'expires_at' => now()->addMinutes(5),
        ]);

        GeneratedImage::query()->create([
            'user_id' => $user->id,
            'website_id' => $project->id,
            'job_id' => $job->id,
            'asset_id' => 'wizard-hero',
            'storage_key' => "tenants/{$user->id}/projects/{$project->id}/assets/wizard-hero.jpg",
            'public_url' => "https://assets.gosme.my/tenants/{$user->id}/projects/{$project->id}/assets/wizard-hero.jpg",
            'prompt_en' => 'Modern architecture hero photo, no text',
            'aspect_ratio' => '16:9',
            'mime_type' => 'image/jpeg',
            'size_bytes' => 123456,
        ]);

        $factory = app(\App\Support\SiteRender\RendererInputFactory::class);
        $ref = new \ReflectionClass($factory);

        $getImages = $ref->getMethod('projectGeneratedImages');
        $images = $getImages->invoke($factory, $project);
        $this->assertCount(1, $images);

        $apply = $ref->getMethod('applyGeneratedImagesToSiteSpec');
        $patched = $apply->invoke($factory, [
            'pages' => [
                [
                    'slug' => 'home',
                    'sections' => [
                        ['type' => 'hero', 'heading' => 'Hero Title'],
                        ['type' => 'about', 'heading' => 'About Title'],
                    ],
                ],
            ],
        ], $images);

        $this->assertSame('wizard-hero', $patched['pages'][0]['sections'][0]['image_ref']);
        $this->assertArrayNotHasKey('image_ref', $patched['pages'][0]['sections'][1]);
    }

    public function test_customer_media_upload_requires_authentication(): void
    {
        $this->postJson('/api/media/upload')->assertUnauthorized();
        $this->getJson('/api/media/uploads')->assertUnauthorized();
    }

    public function test_customer_media_upload_stores_image_to_r2_and_rejects_non_images(): void
    {
        config()->set('site-publishing.r2.enabled', true);
        config()->set('site-publishing.r2.bucket', 'vividworks-site-releases-production');
        config()->set('site-publishing.r2.account_id', 'test-account-id');
        config()->set('site-publishing.r2.api_token', 'test-api-token');
        config()->set('site-publishing.kv.namespace_id', 'test-kv-ns');
        config()->set('ai-routing.r2_public_base_url', 'https://assets.gosme.my');

        Http::fake([
            'api.cloudflare.com/*' => Http::response(['success' => true, 'result' => []], 200),
        ]);

        [$user, $tenant, $token] = $this->createCustomerWithPlan('starter');

        // Valid 1x1 PNG upload succeeds
        $pngBytes = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
            true,
        );
        $validFile = \Illuminate\Http\UploadedFile::fake()->createWithContent('rumah-hero.png', (string) $pngBytes);

        $upload = $this->withToken($token)
            ->post('/api/media/upload', ['file' => $validFile, 'alt_text' => 'Rumah Impian'], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.mime_type', 'image/png')
            ->assertJsonPath('data.label', 'Rumah Impian');

        $publicUrl = (string) $upload->json('data.public_url');
        $this->assertStringStartsWith("https://assets.gosme.my/tenants/{$user->id}/uploads/", $publicUrl);
        $this->assertSame(1, CustomerMediaUpload::query()->where('tenant_id', $tenant->id)->count());

        $this->withToken($token)
            ->getJson('/api/media/uploads')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.0.public_url', $publicUrl);

        // SVG disguised upload rejected (422)
        $svgFile = \Illuminate\Http\UploadedFile::fake()->createWithContent(
            'evil.svg',
            '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
        );

        $this->withToken($token)
            ->post('/api/media/upload', ['file' => $svgFile], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file']);
    }
}
