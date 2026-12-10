<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('project_profiles', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('project_id')->unique()->constrained('projects')->cascadeOnDelete();
            $table->string('business_name', 120)->nullable();
            $table->string('primary_whatsapp', 32)->nullable();
            $table->string('primary_email', 255)->nullable();
            $table->string('primary_phone', 32)->nullable();
            $table->text('business_address')->nullable();
            $table->timestampsTz();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_profiles');
    }
};