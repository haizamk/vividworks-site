<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table): void {
            if (! Schema::hasColumn('subscriptions', 'payment_provider')) {
                $table->string('payment_provider', 32)->nullable()->after('status');
            }
            if (! Schema::hasColumn('subscriptions', 'provider_subscription_id')) {
                $table->string('provider_subscription_id', 64)->nullable()->after('payment_provider');
            }
            if (! Schema::hasColumn('subscriptions', 'provider_plan_id')) {
                $table->string('provider_plan_id', 64)->nullable()->after('provider_subscription_id');
            }
        });

        Schema::create('billing_catalog_prices', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('plan_code', 16);
            $table->string('interval_unit', 16);
            $table->unsignedSmallInteger('interval_count');
            $table->decimal('amount', 12, 2);
            $table->string('currency', 3);
            $table->boolean('sandbox_test_only')->default(true);
            $table->timestampsTz();
            $table->unique(['plan_code', 'interval_unit', 'interval_count', 'sandbox_test_only'], 'billing_catalog_sku_unique');
        });

        Schema::create('billing_price_snapshots', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('plan_code', 16);
            $table->string('interval_unit', 16);
            $table->unsignedSmallInteger('interval_count');
            $table->decimal('amount', 12, 2);
            $table->string('currency', 3);
            $table->string('catalog_version', 64)->nullable();
            $table->boolean('sandbox_test_only')->default(true);
            $table->timestampTz('created_at');
        });

        Schema::create('billing_recurring_consents', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('plan_code', 16);
            $table->string('interval_unit', 16);
            $table->unsignedSmallInteger('interval_count');
            $table->decimal('amount', 12, 2);
            $table->string('currency', 3);
            $table->string('consent_text_version', 64);
            $table->timestampTz('accepted_at');
            $table->timestampsTz();
        });

        Schema::create('billing_checkout_sessions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('billing_price_snapshot_id')->constrained('billing_price_snapshots')->cascadeOnDelete();
            $table->foreignUuid('billing_recurring_consent_id')->constrained('billing_recurring_consents')->cascadeOnDelete();
            $table->string('plan_code', 16);
            $table->string('payment_provider', 32);
            $table->string('status', 32);
            $table->string('provider_subscription_id', 64)->nullable();
            $table->text('approve_url')->nullable();
            $table->timestampTz('expires_at')->nullable();
            $table->timestampTz('completed_at')->nullable();
            $table->timestampsTz();
        });

        Schema::create('billing_webhook_events', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('payment_provider', 32);
            $table->string('provider_event_id', 128);
            $table->string('event_type', 128)->nullable();
            $table->string('transmission_id', 128)->nullable();
            $table->string('processing_status', 32);
            $table->json('payload_summary')->nullable();
            $table->timestampTz('processed_at')->nullable();
            $table->timestampsTz();
            $table->unique(['payment_provider', 'provider_event_id'], 'billing_webhook_provider_event_unique');
        });

        $driver = Schema::getConnection()->getDriverName();
        // ARCH-SUB-1: enforce on hub Postgres; SQLite test DB keeps app-level entitlement tests insertable.
        if ($driver === 'pgsql') {
            DB::statement(
                "CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_one_active_per_tenant ON subscriptions (tenant_id) WHERE status = 'active'",
            );
        }
    }

    public function down(): void
    {
        $driver = Schema::getConnection()->getDriverName();
        if ($driver === 'pgsql') {
            DB::statement('DROP INDEX IF EXISTS subscriptions_one_active_per_tenant');
        }

        Schema::dropIfExists('billing_webhook_events');
        Schema::dropIfExists('billing_checkout_sessions');
        Schema::dropIfExists('billing_recurring_consents');
        Schema::dropIfExists('billing_price_snapshots');
        Schema::dropIfExists('billing_catalog_prices');

        Schema::table('subscriptions', function (Blueprint $table): void {
            foreach (['provider_plan_id', 'provider_subscription_id', 'payment_provider'] as $column) {
                if (Schema::hasColumn('subscriptions', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};