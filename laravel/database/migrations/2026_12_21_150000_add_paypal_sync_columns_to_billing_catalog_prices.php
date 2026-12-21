<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('billing_catalog_prices', function (Blueprint $table): void {
            if (! Schema::hasColumn('billing_catalog_prices', 'paypal_product_id')) {
                $table->string('paypal_product_id', 100)->nullable()->after('sandbox_test_only');
            }
            if (! Schema::hasColumn('billing_catalog_prices', 'paypal_plan_id')) {
                $table->string('paypal_plan_id', 100)->nullable()->after('paypal_product_id');
            }
            if (! Schema::hasColumn('billing_catalog_prices', 'paypal_sync_status')) {
                $table->string('paypal_sync_status', 32)->default('pending')->after('paypal_plan_id');
            }
            if (! Schema::hasColumn('billing_catalog_prices', 'paypal_sync_error')) {
                $table->text('paypal_sync_error')->nullable()->after('paypal_sync_status');
            }
            if (! Schema::hasColumn('billing_catalog_prices', 'paypal_synced_at')) {
                $table->timestamp('paypal_synced_at')->nullable()->after('paypal_sync_error');
            }
        });
    }

    public function down(): void
    {
        Schema::table('billing_catalog_prices', function (Blueprint $table): void {
            foreach (['paypal_synced_at', 'paypal_sync_error', 'paypal_sync_status', 'paypal_plan_id', 'paypal_product_id'] as $col) {
                if (Schema::hasColumn('billing_catalog_prices', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
