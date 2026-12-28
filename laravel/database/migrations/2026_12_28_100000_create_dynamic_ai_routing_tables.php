<?php
// pragma: allowlist secret

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $isPgsql = Schema::getConnection()->getDriverName() === 'pgsql';

        Schema::create('plans', function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->string('code', 32)->unique();
            $table->string('name', 64);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_public')->default(false);
            $table->integer('max_websites');
            $table->string('website_quota_mode', 24);
            $table->integer('max_subdomains');
            $table->integer('image_quota_limit');
            $table->string('image_quota_mode', 24);
            $table->integer('ai_edit_daily_limit')->nullable();
            $table->integer('ai_edit_monthly_limit')->nullable();
            $table->integer('ai_edit_lifetime_limit')->nullable();
            $table->timestampsTz();
        });

        Schema::create('ai_routing_configs', function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->foreignId('plan_id')->constrained('plans');
            $table->string('capability', 24);
            $table->string('primary_model_id', 128);
            $table->string('backup_model_id', 128);
            $table->integer('primary_timeout_ms')->default(75000);
            $table->integer('backup_timeout_ms')->default(75000);
            $table->integer('max_output_tokens')->nullable()->default(4500);
            $table->decimal('temperature', 3, 2)->nullable()->default(0.30);
            $table->json('provider_options');
            $table->json('fallback_http_codes');
            $table->boolean('allow_spec_repair')->default(false);
            $table->boolean('is_enabled')->default(true);
            $table->integer('config_version')->default(1);
            $table->uuid('updated_by')->nullable();
            $table->timestampsTz();

            $table->unique(['plan_id', 'capability'], 'ai_routing_configs_plan_capability_unique');
            $table->foreign('updated_by', 'ai_routing_configs_updated_by_foreign')
                ->references('id')
                ->on('users')
                ->nullOnDelete();
        });

        if ($isPgsql) {
            DB::statement("ALTER TABLE ai_routing_configs ADD CONSTRAINT ai_routing_configs_capability_check CHECK (capability IN ('website_create', 'website_edit', 'image'))");
            DB::statement('ALTER TABLE ai_routing_configs ADD CONSTRAINT ai_routing_configs_primary_timeout_check CHECK (primary_timeout_ms BETWEEN 5000 AND 75000)');
            DB::statement('ALTER TABLE ai_routing_configs ADD CONSTRAINT ai_routing_configs_backup_timeout_check CHECK (backup_timeout_ms BETWEEN 5000 AND 75000)');
        }

        Schema::create('user_subscriptions', function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->uuid('user_id');
            $table->foreignId('plan_id')->constrained('plans');
            $table->string('status', 24);
            $table->timestampTz('billing_cycle_start');
            $table->timestampTz('billing_cycle_end')->nullable();
            $table->string('external_sub_id', 128)->nullable();
            $table->timestampsTz();

            $table->index(['user_id', 'status'], 'user_subscriptions_user_status_index');
            $table->foreign('user_id', 'user_subscriptions_user_id_foreign')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();
        });

        Schema::create('user_quota_ledgers', function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->uuid('user_id');
            $table->string('bucket', 32);
            $table->string('period_key', 32);
            $table->integer('quota_limit');
            $table->integer('used_count')->default(0);
            $table->integer('reserved_count')->default(0);
            $table->timestampTz('resets_at')->nullable();
            $table->timestampsTz();

            $table->unique(['user_id', 'bucket', 'period_key'], 'user_quota_ledgers_unique');
            $table->foreign('user_id', 'user_quota_ledgers_user_id_foreign')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();
        });

        if ($isPgsql) {
            DB::statement("ALTER TABLE user_quota_ledgers ADD CONSTRAINT user_quota_ledgers_bucket_check CHECK (bucket IN ('website_create_lifetime','image_lifetime','image_cycle','ai_edit_lifetime','ai_edit_monthly_myt','ai_edit_daily_myt'))");
            DB::statement('ALTER TABLE user_quota_ledgers ADD CONSTRAINT user_quota_ledgers_counts_check CHECK (used_count >= 0 AND reserved_count >= 0 AND used_count + reserved_count <= quota_limit)');
        }

        Schema::create('ai_jobs', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->uuid('user_id');
            $table->uuid('website_id')->nullable();
            $table->string('plan_code', 32);
            $table->string('capability', 24);
            $table->string('idempotency_key', 128);
            $table->string('status', 24);
            $table->string('quota_state', 16);
            $table->json('reserved_ledgers');
            $table->json('routing_snapshot');
            $table->string('final_model_used', 128)->nullable();
            $table->boolean('used_fallback')->default(false);
            $table->decimal('total_cost_usd', 12, 6)->default(0);
            $table->string('error_code', 64)->nullable();
            $table->text('error_message')->nullable();
            $table->timestampTz('expires_at');
            $table->timestampTz('completed_at')->nullable();
            $table->timestampsTz();

            $table->unique(['user_id', 'idempotency_key'], 'ai_jobs_user_idempotency_unique');
            $table->index(['status', 'quota_state', 'expires_at'], 'ai_jobs_sweeper_index');
            $table->index(['user_id', 'created_at'], 'ai_jobs_user_created_index');
            $table->foreign('user_id', 'ai_jobs_user_id_foreign')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();
            $table->foreign('website_id', 'ai_jobs_website_id_foreign')
                ->references('id')
                ->on('projects')
                ->nullOnDelete();
        });

        if ($isPgsql) {
            DB::statement("ALTER TABLE ai_jobs ADD CONSTRAINT ai_jobs_capability_check CHECK (capability IN ('website_create', 'website_edit', 'image'))");
        }

        Schema::create('ai_generation_attempts', function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->uuid('job_id');
            $table->unsignedSmallInteger('attempt_no');
            $table->boolean('is_fallback')->default(false);
            $table->string('fallback_reason', 64)->nullable();
            $table->string('model_requested', 128);
            $table->string('model_served', 128)->nullable();
            $table->string('provider_name', 64)->nullable();
            $table->string('openrouter_gen_id', 128)->nullable();
            $table->integer('http_status')->nullable();
            $table->integer('tokens_in')->default(0);
            $table->integer('tokens_out')->default(0);
            $table->decimal('cost_usd', 12, 6)->nullable();
            $table->integer('latency_ms')->nullable();
            $table->string('error_code', 64)->nullable();
            $table->text('error_detail')->nullable();
            $table->timestampTz('created_at')->useCurrent();

            $table->unique(['job_id', 'attempt_no'], 'ai_generation_attempts_job_attempt_unique');
            $table->foreign('job_id', 'ai_generation_attempts_job_id_foreign')
                ->references('id')
                ->on('ai_jobs')
                ->cascadeOnDelete();
        });

        Schema::create('generated_images', function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->uuid('user_id');
            $table->uuid('website_id')->nullable();
            $table->uuid('job_id');
            $table->string('asset_id', 64);
            $table->string('storage_key', 255);
            $table->text('public_url');
            $table->text('prompt_en');
            $table->string('alt_text', 240)->nullable();
            $table->string('aspect_ratio', 8);
            $table->string('mime_type', 32);
            $table->integer('size_bytes');
            $table->timestampTz('created_at')->useCurrent();

            $table->unique(['job_id', 'asset_id'], 'generated_images_job_asset_unique');
            $table->index(['user_id', 'website_id', 'created_at'], 'generated_images_user_website_created_index');
            $table->foreign('user_id', 'generated_images_user_id_foreign')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();
            $table->foreign('website_id', 'generated_images_website_id_foreign')
                ->references('id')
                ->on('projects')
                ->nullOnDelete();
            $table->foreign('job_id', 'generated_images_job_id_foreign')
                ->references('id')
                ->on('ai_jobs')
                ->cascadeOnDelete();
        });

        Schema::create('subdomains', function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->uuid('user_id');
            $table->uuid('website_id')->nullable()->unique();
            $table->string('subdomain', 63)->unique();
            $table->string('status', 24)->default('active');
            $table->timestampsTz();

            $table->index(['user_id', 'status'], 'subdomains_user_status_index');
            $table->foreign('user_id', 'subdomains_user_id_foreign')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();
            $table->foreign('website_id', 'subdomains_website_id_foreign')
                ->references('id')
                ->on('projects')
                ->nullOnDelete();
        });

        Schema::create('admin_audit_logs', function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->uuid('actor_user_id');
            $table->string('action', 64);
            $table->string('target_type', 64);
            $table->string('target_id', 64);
            $table->json('before_state')->nullable();
            $table->json('after_state')->nullable();
            $table->text('reason')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['actor_user_id', 'created_at'], 'admin_audit_logs_actor_created_index');
            $table->index(['target_type', 'target_id'], 'admin_audit_logs_target_index');
            $table->foreign('actor_user_id', 'admin_audit_logs_actor_user_id_foreign')
                ->references('id')
                ->on('users')
                ->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_audit_logs');
        Schema::dropIfExists('subdomains');
        Schema::dropIfExists('generated_images');
        Schema::dropIfExists('ai_generation_attempts');
        Schema::dropIfExists('ai_jobs');
        Schema::dropIfExists('user_quota_ledgers');
        Schema::dropIfExists('user_subscriptions');
        Schema::dropIfExists('ai_routing_configs');
        Schema::dropIfExists('plans');
    }
};
