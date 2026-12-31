<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('tenant_custom_domains')) {
            Schema::create('tenant_custom_domains', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('tenant_id');
                $table->string('project_id', 64);
                $table->string('domain', 253)->unique();
                $table->string('dns_provider', 32)->default('cloudflare');
                $table->string('verification_token', 64);
                $table->string('status', 32)->default('pending_dns');
                $table->string('ssl_status', 32)->default('pending');
                $table->json('last_dns_check_json')->nullable();
                $table->timestampTz('last_checked_at')->nullable();
                $table->timestampTz('verified_at')->nullable();
                $table->uuid('created_by_user_id')->nullable();
                $table->timestampsTz();

                $table->index(['tenant_id', 'status'], 'tenant_custom_domains_tenant_status_idx');
                $table->index(['project_id'], 'tenant_custom_domains_project_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('tenant_custom_domains');
    }
};
