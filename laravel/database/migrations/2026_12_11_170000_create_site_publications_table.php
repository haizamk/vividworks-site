<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('site_publications')) {
            return;
        }

        Schema::create('site_publications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('project_id', 64)->unique();
            $table->string('slug', 63);
            $table->string('parent_host', 255);
            $table->foreignUuid('active_release_id')->nullable()->constrained('site_releases')->nullOnDelete();
            $table->foreignUuid('created_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->timestampsTz();

            $table->unique(['parent_host', 'slug']);
            $table->index('tenant_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_publications');
    }
};