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

        if (! Schema::hasTable('servisloka_businesses')) {
            Schema::create('servisloka_businesses', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('tenant_id');
                $table->string('project_id', 64)->unique();
                $table->string('business_name', 180);
                $table->string('tagline', 220)->nullable();
                $table->text('logo_url')->nullable();
                $table->string('primary_color', 16)->default('#0E746D');
                $table->string('hero_title', 180)->nullable();
                $table->string('hero_subtitle', 320)->nullable();
                $table->text('hero_image_url')->nullable();
                $table->string('phone', 40)->nullable();
                $table->string('email', 180)->nullable();
                $table->string('whatsapp_number', 40)->nullable();
                $table->boolean('whatsapp_enabled')->default(true);
                $table->text('fonnte_token_encrypted')->nullable();
                $table->string('fonnte_device_label', 120)->nullable();
                $table->string('notify_email', 180)->nullable();
                $table->string('operating_days', 120)->default('Isnin – Sabtu');
                $table->string('operating_hours', 120)->default('9.00 pagi – 6.00 petang');
                $table->text('service_areas')->nullable();
                $table->text('address')->nullable();
                $table->boolean('online_payment_enabled')->default(false);
                $table->string('payment_provider', 32)->nullable();
                $table->boolean('payment_sandbox')->default(true);
                $table->text('payment_credentials_encrypted')->nullable();
                $table->string('currency', 8)->default('MYR');
                $table->unsignedInteger('default_travel_fee_sen')->default(0);
                $table->string('template_version', 16)->default('1.0');
                $table->string('status', 24)->default('active');
                $table->timestampsTz();

                $table->index(['tenant_id', 'status'], 'servisloka_businesses_tenant_status_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE servisloka_businesses ADD CONSTRAINT servisloka_businesses_status_check CHECK (status IN ('active','paused'))");
                DB::statement("ALTER TABLE servisloka_businesses ADD CONSTRAINT servisloka_businesses_provider_check CHECK (payment_provider IS NULL OR payment_provider IN ('toyyibpay','billplz'))");
            }
        }

        if (! Schema::hasTable('servisloka_packages')) {
            Schema::create('servisloka_packages', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('business_id');
                $table->string('category', 32)->default('service');
                $table->string('name', 180);
                $table->string('slug', 180);
                $table->text('description')->nullable();
                $table->text('image_url')->nullable();
                $table->string('price_type', 24)->default('fixed');
                $table->unsignedInteger('base_price_sen')->default(0);
                $table->string('price_unit_label', 40)->default('/unit');
                $table->unsignedSmallInteger('duration_minutes')->default(60);
                $table->json('supported_ac_types_json')->nullable();
                $table->json('included_items_json')->nullable();
                $table->string('confirmation_mode', 24)->default('auto_confirm');
                $table->string('payment_mode', 24)->default('pay_on_site');
                $table->boolean('is_popular')->default(false);
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestampsTz();

                $table->foreign('business_id')->references('id')->on('servisloka_businesses')->cascadeOnDelete();
                $table->unique(['business_id', 'slug'], 'servisloka_packages_biz_slug_uq');
                $table->index(['business_id', 'is_active', 'sort_order'], 'servisloka_packages_biz_active_sort_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE servisloka_packages ADD CONSTRAINT servisloka_packages_category_check CHECK (category IN ('service','repair'))");
                DB::statement("ALTER TABLE servisloka_packages ADD CONSTRAINT servisloka_packages_price_type_check CHECK (price_type IN ('fixed','starting_from','inspection'))");
                DB::statement("ALTER TABLE servisloka_packages ADD CONSTRAINT servisloka_packages_confirm_mode_check CHECK (confirmation_mode IN ('auto_confirm','owner_approval'))");
                DB::statement("ALTER TABLE servisloka_packages ADD CONSTRAINT servisloka_packages_pay_mode_check CHECK (payment_mode IN ('pay_on_site','fpx_prepay'))");
            }
        }

        if (! Schema::hasTable('servisloka_time_slots')) {
            Schema::create('servisloka_time_slots', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('business_id');
                $table->string('label', 60);
                $table->string('start_time', 8);
                $table->string('end_time', 8);
                $table->unsignedSmallInteger('capacity')->default(2);
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestampsTz();

                $table->foreign('business_id')->references('id')->on('servisloka_businesses')->cascadeOnDelete();
                $table->index(['business_id', 'is_active', 'sort_order'], 'servisloka_slots_biz_active_idx');
            });

            if ($isPgsql) {
                DB::statement('ALTER TABLE servisloka_time_slots ADD CONSTRAINT servisloka_slots_capacity_check CHECK (capacity >= 1 AND capacity <= 50)');
            }
        }

        if (! Schema::hasTable('servisloka_blocked_dates')) {
            Schema::create('servisloka_blocked_dates', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('business_id');
                $table->date('blocked_date');
                $table->string('reason', 180)->nullable();
                $table->timestampTz('created_at')->useCurrent();

                $table->foreign('business_id')->references('id')->on('servisloka_businesses')->cascadeOnDelete();
                $table->unique(['business_id', 'blocked_date'], 'servisloka_blocked_biz_date_uq');
            });
        }

        if (! Schema::hasTable('servisloka_bookings')) {
            Schema::create('servisloka_bookings', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('business_id');
                $table->uuid('package_id');
                $table->uuid('time_slot_id')->nullable();
                $table->string('booking_number', 40)->unique();
                $table->string('tracking_token', 64)->unique();
                $table->string('customer_name', 160);
                $table->string('customer_phone', 40);
                $table->string('customer_email', 180)->nullable();
                $table->text('service_address');
                $table->string('postcode', 16)->nullable();
                $table->string('area', 120)->nullable();
                $table->date('preferred_date');
                $table->string('slot_label', 60)->nullable();
                $table->string('confirmation_mode', 24)->default('auto_confirm');
                $table->boolean('slot_locked')->default(false);
                $table->string('status', 40)->default('request_received');
                $table->string('payment_mode', 24)->default('pay_on_site');
                $table->string('payment_status', 24)->default('unpaid');
                $table->string('payment_provider', 32)->nullable();
                $table->string('payment_reference', 120)->nullable();
                $table->timestampTz('paid_at')->nullable();
                $table->unsignedSmallInteger('unit_count')->default(1);
                $table->string('ac_type', 80)->nullable();
                $table->string('ac_brand_model', 120)->nullable();
                $table->text('problem_description')->nullable();
                $table->json('damage_photo_urls')->nullable();
                $table->text('customer_notes')->nullable();
                $table->string('assigned_technician', 120)->nullable();
                $table->unsignedInteger('estimated_total_sen')->default(0);
                $table->unsignedInteger('travel_fee_sen')->default(0);
                $table->unsignedInteger('final_total_sen')->default(0);
                $table->timestampsTz();

                $table->foreign('business_id')->references('id')->on('servisloka_businesses')->cascadeOnDelete();
                $table->foreign('package_id')->references('id')->on('servisloka_packages')->restrictOnDelete();
                $table->foreign('time_slot_id')->references('id')->on('servisloka_time_slots')->nullOnDelete();
                $table->index(['business_id', 'status', 'preferred_date'], 'servisloka_bookings_biz_status_date_idx');
                $table->index(['time_slot_id', 'preferred_date', 'slot_locked'], 'servisloka_bookings_slot_cap_idx');
                $table->index(['payment_reference'], 'servisloka_bookings_pay_ref_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE servisloka_bookings ADD CONSTRAINT servisloka_bookings_status_check CHECK (status IN ('request_received','awaiting_confirmation','confirmed','awaiting_schedule','technician_en_route','inspection_in_progress','work_in_progress','awaiting_parts','awaiting_quote_approval','completed','cancelled'))");
                DB::statement("ALTER TABLE servisloka_bookings ADD CONSTRAINT servisloka_bookings_pay_mode_check CHECK (payment_mode IN ('pay_on_site','fpx_prepay'))");
                DB::statement("ALTER TABLE servisloka_bookings ADD CONSTRAINT servisloka_bookings_pay_status_check CHECK (payment_status IN ('unpaid','paid','failed','refunded'))");
                DB::statement("ALTER TABLE servisloka_bookings ADD CONSTRAINT servisloka_bookings_confirm_mode_check CHECK (confirmation_mode IN ('auto_confirm','owner_approval'))");
            }
        }

        if (! Schema::hasTable('servisloka_status_logs')) {
            Schema::create('servisloka_status_logs', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('booking_id');
                $table->string('from_status', 40)->nullable();
                $table->string('to_status', 40);
                $table->string('actor_type', 24)->default('owner');
                $table->string('actor_name', 120)->nullable();
                $table->text('public_note')->nullable();
                $table->timestampTz('created_at')->useCurrent();

                $table->foreign('booking_id')->references('id')->on('servisloka_bookings')->cascadeOnDelete();
                $table->index(['booking_id', 'created_at'], 'servisloka_status_logs_booking_idx');
            });
        }

        if (! Schema::hasTable('servisloka_quotes')) {
            Schema::create('servisloka_quotes', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('booking_id')->unique();
                $table->string('status', 24)->default('pending');
                $table->unsignedInteger('total_sen')->default(0);
                $table->text('owner_note')->nullable();
                $table->text('customer_note')->nullable();
                $table->timestampTz('sent_at')->nullable();
                $table->timestampTz('decided_at')->nullable();
                $table->timestampsTz();

                $table->foreign('booking_id')->references('id')->on('servisloka_bookings')->cascadeOnDelete();
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE servisloka_quotes ADD CONSTRAINT servisloka_quotes_status_check CHECK (status IN ('pending','approved','rejected'))");
            }
        }

        if (! Schema::hasTable('servisloka_quote_items')) {
            Schema::create('servisloka_quote_items', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('quote_id');
                $table->string('item_type', 24)->default('part');
                $table->string('label', 180);
                $table->unsignedSmallInteger('qty')->default(1);
                $table->unsignedInteger('unit_price_sen')->default(0);
                $table->unsignedInteger('line_total_sen')->default(0);
                $table->unsignedInteger('sort_order')->default(0);

                $table->foreign('quote_id')->references('id')->on('servisloka_quotes')->cascadeOnDelete();
                $table->index(['quote_id', 'sort_order'], 'servisloka_quote_items_quote_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE servisloka_quote_items ADD CONSTRAINT servisloka_quote_items_type_check CHECK (item_type IN ('package','inspection','travel','part','addon'))");
            }
        }

        if (! Schema::hasTable('servisloka_whatsapp_logs')) {
            Schema::create('servisloka_whatsapp_logs', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('business_id');
                $table->uuid('booking_id')->nullable();
                $table->string('channel', 24)->default('wa_me');
                $table->string('event_type', 40);
                $table->string('recipient_phone', 40);
                $table->string('status', 24)->default('manual_link');
                $table->text('message_preview')->nullable();
                $table->string('provider_message_id', 120)->nullable();
                $table->text('error_message')->nullable();
                $table->timestampTz('created_at')->useCurrent();

                $table->foreign('business_id')->references('id')->on('servisloka_businesses')->cascadeOnDelete();
                $table->foreign('booking_id')->references('id')->on('servisloka_bookings')->cascadeOnDelete();
                $table->index(['business_id', 'created_at'], 'servisloka_wa_logs_biz_idx');
                $table->index(['booking_id', 'created_at'], 'servisloka_wa_logs_booking_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE servisloka_whatsapp_logs ADD CONSTRAINT servisloka_wa_logs_channel_check CHECK (channel IN ('fonnte','wa_me','email'))");
                DB::statement("ALTER TABLE servisloka_whatsapp_logs ADD CONSTRAINT servisloka_wa_logs_status_check CHECK (status IN ('pending','confirmed_sent','failed','manual_link'))");
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('servisloka_whatsapp_logs');
        Schema::dropIfExists('servisloka_quote_items');
        Schema::dropIfExists('servisloka_quotes');
        Schema::dropIfExists('servisloka_status_logs');
        Schema::dropIfExists('servisloka_bookings');
        Schema::dropIfExists('servisloka_blocked_dates');
        Schema::dropIfExists('servisloka_time_slots');
        Schema::dropIfExists('servisloka_packages');
        Schema::dropIfExists('servisloka_businesses');
    }
};
