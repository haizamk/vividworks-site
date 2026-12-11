<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('site_releases')) {
            return;
        }

        Schema::create('site_releases', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('project_id', 64);
            $table->uuid('generation_id');
            $table->string('output_sha256', 64);
            $table->json('manifest');
            $table->string('storage_prefix', 255);
            $table->foreignUuid('created_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->timestampsTz();

            $table->index(['tenant_id', 'project_id']);
            $table->index('generation_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_releases');
    }
};