<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $isPgsql = Schema::getConnection()->getDriverName() === 'pgsql';

        if (! Schema::hasTable('stayloka_properties')) {
            Schema::create('stayloka_properties', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('tenant_id');
                $table->string('project_id', 64)->unique();
                $table->string('property_name', 180);
                $table->text('logo_url')->nullable();
                $table->string('primary_color', 16)->default('#075B46');
                $table->string('hero_title', 180)->nullable();
                $table->string('hero_subtitle', 320)->nullable();
                $table->text('hero_image_url')->nullable();
                $table->text('address')->nullable();
                $table->text('google_maps_url')->nullable();
                $table->string('operating_hours', 180)->nullable();
                $table->string('currency', 8)->default('MYR');
                $table->string('whatsapp_number', 32)->nullable();
                $table->boolean('whatsapp_booking_enabled')->default(true);
                $table->text('whatsapp_webhook_url')->nullable();
                $table->text('whatsapp_webhook_secret_encrypted')->nullable();
                $table->boolean('online_payment_enabled')->default(false);
                $table->string('payment_provider', 32)->nullable();
                $table->boolean('payment_sandbox')->default(true);
                $table->text('payment_credentials_encrypted')->nullable();
                $table->unsignedTinyInteger('deposit_percent')->default(30);
                $table->json('weekend_days_json')->nullable();
                $table->string('check_in_time', 10)->default('15:00');
                $table->string('check_out_time', 10)->default('12:00');
                $table->text('cancellation_policy')->nullable();
                $table->unsignedSmallInteger('hold_minutes')->default(15);
                $table->unsignedSmallInteger('min_lead_days')->default(0);
                $table->unsignedSmallInteger('max_advance_days')->default(180);
                $table->string('template_version', 16)->default('1.0');
                $table->string('status', 24)->default('active');
                $table->timestampsTz();

                $table->index(['tenant_id', 'status'], 'stayloka_properties_tenant_status_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE stayloka_properties ADD CONSTRAINT stayloka_properties_status_check CHECK (status IN ('active','paused'))");
                DB::statement("ALTER TABLE stayloka_properties ADD CONSTRAINT stayloka_properties_provider_check CHECK (payment_provider IS NULL OR payment_provider IN ('toyyibpay','billplz'))");
                DB::statement('ALTER TABLE stayloka_properties ADD CONSTRAINT stayloka_properties_deposit_check CHECK (deposit_percent >= 0 AND deposit_percent <= 100)');
            }
        }

        if (! Schema::hasTable('stayloka_units')) {
            Schema::create('stayloka_units', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('property_id');
                $table->string('name', 180);
                $table->string('slug', 180);
                $table->string('unit_type', 60)->default('Chalet');
                $table->text('description')->nullable();
                $table->unsignedTinyInteger('bedrooms')->default(1);
                $table->unsignedSmallInteger('max_guests')->default(4);
                $table->json('amenities_json')->nullable();
                $table->text('address')->nullable();
                $table->text('google_maps_url')->nullable();
                $table->text('image_url')->nullable();
                $table->json('gallery_urls')->nullable();
                $table->unsignedInteger('weekday_rate_sen');
                $table->unsignedInteger('weekend_rate_sen');
                $table->unsignedInteger('cleaning_fee_sen')->default(0);
                $table->unsignedSmallInteger('min_nights')->default(1);
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestampsTz();

                $table->foreign('property_id')->references('id')->on('stayloka_properties')->cascadeOnDelete();
                $table->unique(['property_id', 'slug'], 'stayloka_units_property_slug_uq');
                $table->index(['property_id', 'is_active', 'sort_order'], 'stayloka_units_property_active_sort_idx');
            });
        }

        if (! Schema::hasTable('stayloka_seasonal_rates')) {
            Schema::create('stayloka_seasonal_rates', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('unit_id');
                $table->string('label', 120);
                $table->date('start_date');
                $table->date('end_date');
                $table->unsignedInteger('nightly_rate_sen');
                $table->timestampsTz();

                $table->foreign('unit_id')->references('id')->on('stayloka_units')->cascadeOnDelete();
                $table->index(['unit_id', 'start_date', 'end_date'], 'stayloka_seasonal_unit_dates_idx');
            });
        }

        if (! Schema::hasTable('stayloka_bookings')) {
            Schema::create('stayloka_bookings', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('property_id');
                $table->uuid('unit_id');
                $table->string('booking_number', 40)->unique();
                $table->string('tracking_token', 64)->unique();
                $table->string('guest_name', 160);
                $table->string('guest_phone', 40);
                $table->string('guest_email', 180)->nullable();
                $table->unsignedSmallInteger('adults_count')->default(2);
                $table->unsignedSmallInteger('children_count')->default(0);
                $table->unsignedSmallInteger('guests_count')->default(2);
                $table->date('check_in_date');
                $table->date('check_out_date');
                $table->unsignedSmallInteger('nights_count');
                $table->unsignedInteger('accommodation_sen');
                $table->unsignedInteger('cleaning_fee_sen')->default(0);
                $table->unsignedInteger('total_sen');
                $table->unsignedTinyInteger('deposit_percent');
                $table->unsignedInteger('deposit_sen');
                $table->unsignedInteger('balance_sen');
                $table->timestampTz('balance_paid_at')->nullable();
                $table->json('price_breakdown_json')->nullable();
                $table->timestampTz('policy_accepted_at')->nullable();
                $table->string('status', 40)->default('pending_payment');
                $table->string('payment_method', 32)->default('whatsapp');
                $table->string('payment_status', 24)->default('unpaid');
                $table->string('payment_reference', 120)->nullable();
                $table->timestampTz('paid_at')->nullable();
                $table->timestampTz('hold_expires_at')->nullable();
                $table->timestampTz('whatsapp_sent_at')->nullable();
                $table->text('notes')->nullable();
                $table->timestampsTz();

                $table->foreign('property_id')->references('id')->on('stayloka_properties')->cascadeOnDelete();
                $table->foreign('unit_id')->references('id')->on('stayloka_units')->restrictOnDelete();
                $table->index(['property_id', 'status', 'created_at'], 'stayloka_bookings_prop_status_idx');
                $table->index(['unit_id', 'check_in_date', 'check_out_date'], 'stayloka_bookings_unit_dates_idx');
                $table->index(['status', 'hold_expires_at'], 'stayloka_bookings_hold_exp_idx');
                $table->index(['payment_reference'], 'stayloka_bookings_pay_ref_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE stayloka_bookings ADD CONSTRAINT stayloka_bookings_status_check CHECK (status IN ('pending_payment','confirmed','checked_in','completed','cancelled','expired','paid_conflict_refund_required'))");
                DB::statement("ALTER TABLE stayloka_bookings ADD CONSTRAINT stayloka_bookings_payment_method_check CHECK (payment_method IN ('toyyibpay','billplz','whatsapp'))");
                DB::statement("ALTER TABLE stayloka_bookings ADD CONSTRAINT stayloka_bookings_payment_status_check CHECK (payment_status IN ('unpaid','paid','failed','refunded'))");
            }
        }

        if (! Schema::hasTable('stayloka_unit_nights')) {
            Schema::create('stayloka_unit_nights', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('property_id');
                $table->uuid('unit_id');
                $table->date('night_date');
                $table->uuid('booking_id')->nullable();
                $table->string('night_type', 24)->default('booking');
                $table->unsignedInteger('rate_sen')->default(0);
                $table->string('block_reason', 180)->nullable();
                $table->timestampTz('created_at')->useCurrent();

                $table->foreign('property_id')->references('id')->on('stayloka_properties')->cascadeOnDelete();
                $table->foreign('unit_id')->references('id')->on('stayloka_units')->cascadeOnDelete();
                $table->foreign('booking_id')->references('id')->on('stayloka_bookings')->cascadeOnDelete();
                // Mathematical guarantee against concurrent double-booking for the same unit & night.
                $table->unique(['unit_id', 'night_date'], 'stayloka_unit_nights_unit_date_uq');
                $table->index(['booking_id'], 'stayloka_unit_nights_booking_idx');
                $table->index(['property_id', 'night_date'], 'stayloka_unit_nights_prop_date_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE stayloka_unit_nights ADD CONSTRAINT stayloka_unit_nights_type_check CHECK (night_type IN ('booking','owner_block'))");
            }
        }

        if (! Schema::hasTable('stayloka_payment_logs')) {
            Schema::create('stayloka_payment_logs', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('booking_id');
                $table->string('provider', 32);
                $table->string('event_type', 48);
                $table->string('reference', 120)->nullable();
                $table->unsignedInteger('amount_sen')->nullable();
                $table->json('payload_json')->nullable();
                $table->timestampTz('created_at')->useCurrent();

                $table->foreign('booking_id')->references('id')->on('stayloka_bookings')->cascadeOnDelete();
                $table->index(['booking_id', 'created_at'], 'stayloka_pay_logs_booking_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('stayloka_payment_logs');
        Schema::dropIfExists('stayloka_unit_nights');
        Schema::dropIfExists('stayloka_bookings');
        Schema::dropIfExists('stayloka_seasonal_rates');
        Schema::dropIfExists('stayloka_units');
        Schema::dropIfExists('stayloka_properties');
    }
};
