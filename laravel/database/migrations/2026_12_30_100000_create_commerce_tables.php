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

        if (! Schema::hasTable('commerce_stores')) {
            Schema::create('commerce_stores', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('tenant_id');
                $table->string('project_id', 64)->unique();
                $table->string('store_name', 180);
                $table->text('store_logo_url')->nullable();
                $table->string('primary_color', 16)->default('#0F6B54');
                $table->string('hero_title', 180)->nullable();
                $table->string('hero_subtitle', 320)->nullable();
                $table->text('hero_image_url')->nullable();
                $table->string('operating_hours', 180)->nullable();
                $table->string('currency', 8)->default('MYR');
                $table->string('whatsapp_number', 32)->nullable();
                $table->boolean('whatsapp_order_enabled')->default(true);
                $table->boolean('online_payment_enabled')->default(false);
                $table->string('payment_provider', 32)->nullable();
                $table->boolean('payment_sandbox')->default(true);
                $table->text('payment_credentials_encrypted')->nullable();
                $table->unsignedInteger('shipping_west_my_sen')->default(800);
                $table->unsignedInteger('shipping_east_my_sen')->default(1500);
                $table->unsignedInteger('free_shipping_min_sen')->nullable();
                $table->boolean('cod_enabled')->default(false);
                $table->unsignedInteger('cod_fee_sen')->default(0);
                $table->boolean('pickup_enabled')->default(true);
                $table->text('pickup_address')->nullable();
                $table->string('meta_pixel_id', 64)->nullable();
                $table->string('tiktok_pixel_id', 64)->nullable();
                $table->string('ga4_measurement_id', 64)->nullable();
                $table->string('status', 24)->default('active');
                $table->timestampsTz();

                $table->index(['tenant_id', 'status'], 'commerce_stores_tenant_status_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE commerce_stores ADD CONSTRAINT commerce_stores_status_check CHECK (status IN ('active','paused'))");
                DB::statement("ALTER TABLE commerce_stores ADD CONSTRAINT commerce_stores_provider_check CHECK (payment_provider IS NULL OR payment_provider IN ('toyyibpay','billplz'))");
            }
        }

        if (! Schema::hasTable('commerce_categories')) {
            Schema::create('commerce_categories', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('store_id');
                $table->string('name', 120);
                $table->string('slug', 120);
                $table->unsignedSmallInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestampsTz();

                $table->foreign('store_id')->references('id')->on('commerce_stores')->cascadeOnDelete();
                $table->unique(['store_id', 'slug'], 'commerce_categories_store_slug_uq');
                $table->index(['store_id', 'sort_order'], 'commerce_categories_store_sort_idx');
            });
        }

        if (! Schema::hasTable('commerce_products')) {
            Schema::create('commerce_products', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('store_id');
                $table->uuid('category_id')->nullable();
                $table->string('name', 180);
                $table->string('slug', 180);
                $table->string('sku', 64)->nullable();
                $table->text('description')->nullable();
                $table->unsignedInteger('price_sen');
                $table->unsignedInteger('compare_at_price_sen')->nullable();
                $table->integer('stock_qty')->nullable();
                $table->boolean('track_stock')->default(false);
                $table->text('image_url')->nullable();
                $table->json('gallery_urls')->nullable();
                $table->json('variants')->nullable();
                $table->boolean('is_featured')->default(false);
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestampsTz();

                $table->foreign('store_id')->references('id')->on('commerce_stores')->cascadeOnDelete();
                $table->foreign('category_id')->references('id')->on('commerce_categories')->nullOnDelete();
                $table->unique(['store_id', 'slug'], 'commerce_products_store_slug_uq');
                $table->index(['store_id', 'is_active', 'sort_order'], 'commerce_products_store_active_sort_idx');
                $table->index(['category_id'], 'commerce_products_category_idx');
            });
        }

        if (! Schema::hasTable('commerce_coupons')) {
            Schema::create('commerce_coupons', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('store_id');
                $table->string('code', 40);
                $table->string('discount_type', 16);
                $table->unsignedInteger('discount_value');
                $table->unsignedInteger('min_order_sen')->default(0);
                $table->unsignedInteger('max_uses')->nullable();
                $table->unsignedInteger('used_count')->default(0);
                $table->timestampTz('starts_at')->nullable();
                $table->timestampTz('expires_at')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestampsTz();

                $table->foreign('store_id')->references('id')->on('commerce_stores')->cascadeOnDelete();
                $table->unique(['store_id', 'code'], 'commerce_coupons_store_code_uq');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE commerce_coupons ADD CONSTRAINT commerce_coupons_type_check CHECK (discount_type IN ('percent','fixed_sen'))");
            }
        }

        if (! Schema::hasTable('commerce_customers')) {
            Schema::create('commerce_customers', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('store_id');
                $table->string('name', 160);
                $table->string('phone', 32);
                $table->string('email', 180)->nullable();
                $table->text('default_address')->nullable();
                $table->string('region', 16)->default('west_my');
                $table->unsignedInteger('orders_count')->default(0);
                $table->unsignedBigInteger('total_spent_sen')->default(0);
                $table->json('tags')->nullable();
                $table->text('notes')->nullable();
                $table->timestampTz('last_order_at')->nullable();
                $table->timestampsTz();

                $table->foreign('store_id')->references('id')->on('commerce_stores')->cascadeOnDelete();
                $table->unique(['store_id', 'phone'], 'commerce_customers_store_phone_uq');
                $table->index(['store_id', 'last_order_at'], 'commerce_customers_store_last_order_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE commerce_customers ADD CONSTRAINT commerce_customers_region_check CHECK (region IN ('west_my','east_my'))");
            }
        }

        if (! Schema::hasTable('commerce_orders')) {
            Schema::create('commerce_orders', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('store_id');
                $table->uuid('customer_id')->nullable();
                $table->string('order_number', 32)->unique();
                $table->string('tracking_token', 48)->unique();
                $table->string('status', 24)->default('pending_payment');
                $table->string('payment_method', 24);
                $table->string('payment_status', 24)->default('unpaid');
                $table->string('payment_reference', 128)->nullable();
                $table->text('payment_url')->nullable();
                $table->string('shipping_method', 24)->default('west_my');
                $table->string('shipping_courier', 64)->nullable();
                $table->string('shipping_tracking_number', 80)->nullable();
                $table->string('customer_name', 160);
                $table->string('customer_phone', 32);
                $table->string('customer_email', 180)->nullable();
                $table->text('shipping_address')->nullable();
                $table->text('notes')->nullable();
                $table->string('coupon_code', 40)->nullable();
                $table->unsignedBigInteger('subtotal_sen');
                $table->unsignedBigInteger('discount_sen')->default(0);
                $table->unsignedBigInteger('shipping_sen')->default(0);
                $table->unsignedBigInteger('total_sen');
                $table->timestampTz('paid_at')->nullable();
                $table->timestampTz('shipped_at')->nullable();
                $table->timestampTz('completed_at')->nullable();
                $table->timestampsTz();

                $table->foreign('store_id')->references('id')->on('commerce_stores')->cascadeOnDelete();
                $table->foreign('customer_id')->references('id')->on('commerce_customers')->nullOnDelete();
                $table->index(['store_id', 'status', 'created_at'], 'commerce_orders_store_status_created_idx');
                $table->index(['store_id', 'created_at'], 'commerce_orders_store_created_idx');
                $table->index(['payment_reference'], 'commerce_orders_payment_ref_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE commerce_orders ADD CONSTRAINT commerce_orders_status_check CHECK (status IN ('pending_payment','paid','processing','shipped','completed','cancelled'))");
                DB::statement("ALTER TABLE commerce_orders ADD CONSTRAINT commerce_orders_payment_status_check CHECK (payment_status IN ('unpaid','paid','failed','refunded'))");
                DB::statement("ALTER TABLE commerce_orders ADD CONSTRAINT commerce_orders_payment_method_check CHECK (payment_method IN ('whatsapp','toyyibpay','billplz','cod'))");
                DB::statement("ALTER TABLE commerce_orders ADD CONSTRAINT commerce_orders_shipping_method_check CHECK (shipping_method IN ('west_my','east_my','cod','pickup'))");
            }
        }

        if (! Schema::hasTable('commerce_order_items')) {
            Schema::create('commerce_order_items', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('order_id');
                $table->uuid('product_id')->nullable();
                $table->string('product_name', 180);
                $table->string('variant_label', 120)->nullable();
                $table->string('sku', 64)->nullable();
                $table->text('image_url')->nullable();
                $table->unsignedInteger('unit_price_sen');
                $table->unsignedInteger('quantity');
                $table->unsignedBigInteger('line_total_sen');
                $table->timestampsTz();

                $table->foreign('order_id')->references('id')->on('commerce_orders')->cascadeOnDelete();
                $table->foreign('product_id')->references('id')->on('commerce_products')->nullOnDelete();
                $table->index(['order_id'], 'commerce_order_items_order_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('commerce_order_items');
        Schema::dropIfExists('commerce_orders');
        Schema::dropIfExists('commerce_customers');
        Schema::dropIfExists('commerce_coupons');
        Schema::dropIfExists('commerce_products');
        Schema::dropIfExists('commerce_categories');
        Schema::dropIfExists('commerce_stores');
    }
};
