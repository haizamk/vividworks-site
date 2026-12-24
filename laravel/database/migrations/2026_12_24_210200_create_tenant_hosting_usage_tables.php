<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('tenant_hosting_usage')) {
            Schema::create('tenant_hosting_usage', function (Blueprint $table): void {
                $table->foreignUuid('tenant_id')->primary()->constrained('tenants')->cascadeOnDelete();
                $table->unsignedBigInteger('disk_used_bytes')->default(0);
                $table->unsignedBigInteger('disk_releases_bytes')->default(0);
                $table->unsignedBigInteger('disk_media_bytes')->default(0);
                $table->timestampTz('disk_reconciled_at')->nullable();
                $table->unsignedBigInteger('bandwidth_used_bytes')->default(0);
                $table->date('bandwidth_period_start')->nullable();
                $table->date('bandwidth_period_end')->nullable();
                $table->timestampTz('bandwidth_reset_at')->nullable();
                $table->string('last_bandwidth_rollover_period', 7)->nullable();
                $table->timestampsTz();
            });
        }

        if (! Schema::hasTable('tenant_hosting_usage_monthly')) {
            Schema::create('tenant_hosting_usage_monthly', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
                $table->string('period_key', 7);
                $table->unsignedBigInteger('disk_used_bytes')->default(0);
                $table->unsignedBigInteger('bandwidth_used_bytes')->default(0);
                $table->timestampTz('closed_at');
                $table->timestampsTz();

                $table->unique(['tenant_id', 'period_key']);
                $table->index(['tenant_id', 'closed_at']);
            });
        }

        if (! Schema::hasTable('tenant_bandwidth_daily')) {
            Schema::create('tenant_bandwidth_daily', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
                $table->date('usage_date');
                $table->unsignedBigInteger('bytes_sent')->default(0);
                $table->string('source', 32)->default('origin');
                $table->timestampsTz();

                $table->unique(['tenant_id', 'usage_date']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('tenant_bandwidth_daily');
        Schema::dropIfExists('tenant_hosting_usage_monthly');
        Schema::dropIfExists('tenant_hosting_usage');
    }
};
