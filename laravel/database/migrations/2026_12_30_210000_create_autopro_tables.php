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

        if (! Schema::hasTable('autopro_workshops')) {
            Schema::create('autopro_workshops', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('tenant_id');
                $table->string('project_id', 64)->unique();
                $table->string('workshop_name', 180);
                $table->string('tagline', 220)->nullable();
                $table->text('logo_url')->nullable();
                $table->string('primary_color', 16)->default('#F06418');
                $table->string('hero_title', 180)->nullable();
                $table->string('hero_subtitle', 320)->nullable();
                $table->text('hero_image_url')->nullable();
                $table->string('phone', 40)->nullable();
                $table->string('email', 180)->nullable();
                $table->string('whatsapp_number', 40)->nullable();
                $table->boolean('whatsapp_enabled')->default(true);
                $table->text('fonnte_token_encrypted')->nullable();
                $table->string('notify_email', 180)->nullable();
                $table->json('wa_templates_json')->nullable();
                $table->string('operating_days', 120)->default('Isnin – Sabtu');
                $table->string('operating_hours', 120)->default('9.00 pagi – 6.00 petang');
                $table->text('service_areas')->nullable();
                $table->text('address')->nullable();
                $table->unsignedSmallInteger('max_daily_vehicles')->default(12);
                $table->string('currency', 8)->default('MYR');
                $table->string('template_version', 16)->default('1.0');
                $table->string('status', 24)->default('active');
                $table->timestampsTz();

                $table->index(['tenant_id', 'status'], 'autopro_workshops_tenant_status_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE autopro_workshops ADD CONSTRAINT autopro_workshops_status_check CHECK (status IN ('active','paused'))");
                DB::statement('ALTER TABLE autopro_workshops ADD CONSTRAINT autopro_workshops_daily_cap_check CHECK (max_daily_vehicles >= 1 AND max_daily_vehicles <= 200)');
            }
        }

        if (! Schema::hasTable('autopro_service_categories')) {
            Schema::create('autopro_service_categories', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->string('name', 120);
                $table->string('slug', 120);
                $table->text('description')->nullable();
                $table->text('image_url')->nullable();
                $table->string('icon_key', 32)->default('wrench');
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestampsTz();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->unique(['workshop_id', 'slug'], 'autopro_cat_workshop_slug_uq');
            });
        }

        if (! Schema::hasTable('autopro_service_packages')) {
            Schema::create('autopro_service_packages', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->uuid('category_id')->nullable();
                $table->string('name', 180);
                $table->string('slug', 180);
                $table->text('description')->nullable();
                $table->text('image_url')->nullable();
                $table->string('price_type', 24)->default('starting_from');
                $table->unsignedInteger('base_price_sen')->default(0);
                $table->unsignedSmallInteger('estimated_minutes')->default(60);
                $table->string('confirmation_mode', 24)->default('owner_approval');
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestampsTz();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->foreign('category_id')->references('id')->on('autopro_service_categories')->nullOnDelete();
                $table->unique(['workshop_id', 'slug'], 'autopro_pkg_workshop_slug_uq');
                $table->index(['workshop_id', 'category_id', 'is_active'], 'autopro_pkg_ws_cat_active_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE autopro_service_packages ADD CONSTRAINT autopro_pkg_price_type_check CHECK (price_type IN ('fixed','starting_from','inspection'))");
                DB::statement("ALTER TABLE autopro_service_packages ADD CONSTRAINT autopro_pkg_confirm_mode_check CHECK (confirmation_mode IN ('auto_confirm','owner_approval'))");
            }
        }

        if (! Schema::hasTable('autopro_customers')) {
            Schema::create('autopro_customers', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->string('name', 160);
                $table->string('phone', 40);
                $table->string('phone_normalized', 32);
                $table->string('email', 180)->nullable();
                $table->text('notes')->nullable();
                $table->timestampsTz();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->unique(['workshop_id', 'phone_normalized'], 'autopro_cust_ws_phone_uq');
            });
        }

        if (! Schema::hasTable('autopro_vehicles')) {
            Schema::create('autopro_vehicles', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->uuid('customer_id');
                $table->string('plate_number', 32);
                $table->string('plate_normalized', 32);
                $table->string('vehicle_type', 48)->default('Kereta');
                $table->string('brand', 80)->nullable();
                $table->string('model', 120)->nullable();
                $table->unsignedSmallInteger('year')->nullable();
                $table->string('engine_variant', 80)->nullable();
                $table->unsignedInteger('latest_mileage')->nullable();
                $table->timestampsTz();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->foreign('customer_id')->references('id')->on('autopro_customers')->cascadeOnDelete();
                $table->unique(['workshop_id', 'plate_normalized'], 'autopro_veh_ws_plate_uq');
                $table->index(['customer_id'], 'autopro_veh_customer_idx');
            });
        }

        if (! Schema::hasTable('autopro_mechanics')) {
            Schema::create('autopro_mechanics', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->string('name', 120);
                $table->string('specialty', 120)->nullable();
                $table->string('phone', 40)->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestampsTz();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->index(['workshop_id', 'is_active'], 'autopro_mech_ws_active_idx');
            });
        }

        if (! Schema::hasTable('autopro_work_bays')) {
            Schema::create('autopro_work_bays', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->string('name', 80);
                $table->string('bay_type', 60)->default('Servis Umum');
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestampsTz();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->index(['workshop_id', 'is_active'], 'autopro_bays_ws_active_idx');
            });
        }

        if (! Schema::hasTable('autopro_time_slots')) {
            Schema::create('autopro_time_slots', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->string('label', 60);
                $table->string('start_time', 8);
                $table->string('end_time', 8);
                $table->unsignedSmallInteger('capacity')->default(2);
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestampsTz();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->index(['workshop_id', 'is_active', 'sort_order'], 'autopro_slots_ws_active_idx');
            });

            if ($isPgsql) {
                DB::statement('ALTER TABLE autopro_time_slots ADD CONSTRAINT autopro_slots_capacity_check CHECK (capacity >= 1 AND capacity <= 50)');
            }
        }

        if (! Schema::hasTable('autopro_blocked_dates')) {
            Schema::create('autopro_blocked_dates', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->date('blocked_date');
                $table->string('reason', 180)->nullable();
                $table->timestampTz('created_at')->useCurrent();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->unique(['workshop_id', 'blocked_date'], 'autopro_blocked_ws_date_uq');
            });
        }

        if (! Schema::hasTable('autopro_jobs')) {
            Schema::create('autopro_jobs', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->uuid('customer_id');
                $table->uuid('vehicle_id');
                $table->uuid('package_id')->nullable();
                $table->uuid('time_slot_id')->nullable();
                $table->uuid('mechanic_id')->nullable();
                $table->uuid('bay_id')->nullable();
                $table->string('job_number', 40)->unique();
                $table->string('tracking_token', 64)->unique();
                $table->date('preferred_date');
                $table->string('slot_label', 60)->nullable();
                $table->string('confirmation_mode', 24)->default('owner_approval');
                $table->boolean('slot_locked')->default(false);
                $table->string('status', 40)->default('request_received');
                $table->unsignedInteger('mileage_at_service')->nullable();
                $table->text('problem_description')->nullable();
                $table->text('diagnosis_notes')->nullable();
                $table->json('damage_photo_urls')->nullable();
                $table->unsignedInteger('estimated_total_sen')->default(0);
                $table->unsignedInteger('approved_total_sen')->default(0);
                $table->string('payment_status', 24)->default('unpaid');
                $table->timestampTz('paid_at')->nullable();
                $table->timestampTz('completed_at')->nullable();
                $table->timestampsTz();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->foreign('customer_id')->references('id')->on('autopro_customers')->restrictOnDelete();
                $table->foreign('vehicle_id')->references('id')->on('autopro_vehicles')->restrictOnDelete();
                $table->foreign('package_id')->references('id')->on('autopro_service_packages')->nullOnDelete();
                $table->foreign('time_slot_id')->references('id')->on('autopro_time_slots')->nullOnDelete();
                $table->foreign('mechanic_id')->references('id')->on('autopro_mechanics')->nullOnDelete();
                $table->foreign('bay_id')->references('id')->on('autopro_work_bays')->nullOnDelete();

                $table->index(['workshop_id', 'status', 'preferred_date'], 'autopro_jobs_ws_status_date_idx');
                $table->index(['time_slot_id', 'preferred_date', 'slot_locked'], 'autopro_jobs_slot_cap_idx');
                $table->index(['vehicle_id', 'created_at'], 'autopro_jobs_vehicle_created_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE autopro_jobs ADD CONSTRAINT autopro_jobs_status_check CHECK (status IN ('request_received','confirmed','vehicle_checked_in','inspection_in_progress','quote_prepared','quote_approved','repair_in_progress','awaiting_parts','final_inspection','ready_for_pickup','picked_up','cancelled'))");
                DB::statement("ALTER TABLE autopro_jobs ADD CONSTRAINT autopro_jobs_confirm_mode_check CHECK (confirmation_mode IN ('auto_confirm','owner_approval'))");
                DB::statement("ALTER TABLE autopro_jobs ADD CONSTRAINT autopro_jobs_payment_status_check CHECK (payment_status IN ('unpaid','paid'))");
            }
        }

        if (! Schema::hasTable('autopro_quotations')) {
            Schema::create('autopro_quotations', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('job_id');
                $table->unsignedSmallInteger('version_no')->default(1);
                $table->string('status', 24)->default('sent');
                $table->date('valid_until')->nullable();
                $table->unsignedInteger('total_sen')->default(0);
                $table->text('workshop_note')->nullable();
                $table->text('customer_note')->nullable();
                $table->timestampTz('sent_at')->nullable();
                $table->timestampTz('decided_at')->nullable();
                $table->string('decided_via', 40)->nullable();
                $table->timestampsTz();

                $table->foreign('job_id')->references('id')->on('autopro_jobs')->cascadeOnDelete();
                $table->unique(['job_id', 'version_no'], 'autopro_quotes_job_ver_uq');
                $table->index(['job_id', 'status'], 'autopro_quotes_job_status_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE autopro_quotations ADD CONSTRAINT autopro_quotes_status_check CHECK (status IN ('draft','sent','approved','rejected','superseded'))");
            }
        }

        if (! Schema::hasTable('autopro_quotation_items')) {
            Schema::create('autopro_quotation_items', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('quotation_id');
                $table->string('item_type', 24)->default('part');
                $table->string('part_code', 60)->nullable();
                $table->string('label', 180);
                $table->unsignedSmallInteger('qty')->default(1);
                $table->unsignedInteger('unit_price_sen')->default(0);
                $table->unsignedInteger('line_total_sen')->default(0);
                $table->unsignedInteger('sort_order')->default(0);

                $table->foreign('quotation_id')->references('id')->on('autopro_quotations')->cascadeOnDelete();
                $table->index(['quotation_id', 'sort_order'], 'autopro_qitems_quote_sort_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE autopro_quotation_items ADD CONSTRAINT autopro_qitems_type_check CHECK (item_type IN ('inspection','labour','part','addon'))");
            }
        }

        if (! Schema::hasTable('autopro_job_status_logs')) {
            Schema::create('autopro_job_status_logs', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('job_id');
                $table->string('from_status', 40)->nullable();
                $table->string('to_status', 40);
                $table->boolean('is_public')->default(true);
                $table->string('actor_type', 24)->default('owner');
                $table->string('actor_name', 120)->nullable();
                $table->text('note')->nullable();
                $table->timestampTz('created_at')->useCurrent();

                $table->foreign('job_id')->references('id')->on('autopro_jobs')->cascadeOnDelete();
                $table->index(['job_id', 'created_at'], 'autopro_logs_job_created_idx');
            });
        }

        if (! Schema::hasTable('autopro_notification_logs')) {
            Schema::create('autopro_notification_logs', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('workshop_id');
                $table->uuid('job_id')->nullable();
                $table->string('channel', 24)->default('wa_me');
                $table->string('event_type', 48);
                $table->string('recipient', 120);
                $table->string('status', 24)->default('manual_link');
                $table->text('message_preview')->nullable();
                $table->string('provider_message_id', 120)->nullable();
                $table->text('error_message')->nullable();
                $table->timestampTz('created_at')->useCurrent();

                $table->foreign('workshop_id')->references('id')->on('autopro_workshops')->cascadeOnDelete();
                $table->foreign('job_id')->references('id')->on('autopro_jobs')->cascadeOnDelete();
                $table->index(['workshop_id', 'created_at'], 'autopro_notif_ws_created_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE autopro_notification_logs ADD CONSTRAINT autopro_notif_channel_check CHECK (channel IN ('fonnte','wa_me','email'))");
                DB::statement("ALTER TABLE autopro_notification_logs ADD CONSTRAINT autopro_notif_status_check CHECK (status IN ('pending','confirmed_sent','failed','manual_link'))");
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('autopro_notification_logs');
        Schema::dropIfExists('autopro_job_status_logs');
        Schema::dropIfExists('autopro_quotation_items');
        Schema::dropIfExists('autopro_quotations');
        Schema::dropIfExists('autopro_jobs');
        Schema::dropIfExists('autopro_blocked_dates');
        Schema::dropIfExists('autopro_time_slots');
        Schema::dropIfExists('autopro_work_bays');
        Schema::dropIfExists('autopro_mechanics');
        Schema::dropIfExists('autopro_vehicles');
        Schema::dropIfExists('autopro_customers');
        Schema::dropIfExists('autopro_service_packages');
        Schema::dropIfExists('autopro_service_categories');
        Schema::dropIfExists('autopro_workshops');
    }
};
