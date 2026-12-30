<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('tenant_suite_slot_addons')) {
            Schema::create('tenant_suite_slot_addons', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('tenant_id');
                $table->unsignedSmallInteger('quantity')->default(1);
                $table->string('billing_cycle', 24);
                $table->decimal('amount_myr', 10, 2)->default(0);
                $table->string('currency', 8)->default('MYR');
                $table->string('status', 24)->default('active');
                $table->string('payment_provider', 32)->default('paypal_live');
                $table->string('provider_ref', 128)->nullable();
                $table->timestampTz('starts_at');
                $table->timestampTz('expires_at')->nullable();
                $table->text('notes')->nullable();
                $table->uuid('created_by_user_id')->nullable();
                $table->timestampsTz();

                $table->index(['tenant_id', 'status', 'expires_at'], 'tenant_suite_slot_addons_active_idx');
                $table->unique(['payment_provider', 'provider_ref'], 'tenant_suite_slot_addons_provider_ref_unique');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('tenant_suite_slot_addons');
    }
};
