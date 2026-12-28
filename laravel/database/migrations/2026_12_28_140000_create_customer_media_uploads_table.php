<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customer_media_uploads', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id');
            $table->uuid('user_id');
            $table->string('project_id', 100)->nullable();
            $table->string('r2_bucket', 120);
            $table->string('r2_key', 255)->unique();
            $table->text('public_url');
            $table->string('mime_type', 32);
            $table->unsignedBigInteger('size_bytes');
            $table->string('label', 240);
            $table->timestampsTz();

            $table->index(['tenant_id', 'created_at'], 'customer_media_uploads_tenant_created_index');
            $table->index('user_id', 'customer_media_uploads_user_id_index');
            $table->foreign('tenant_id', 'customer_media_uploads_tenant_id_foreign')
                ->references('id')
                ->on('tenants')
                ->cascadeOnDelete();
            $table->foreign('user_id', 'customer_media_uploads_user_id_foreign')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_media_uploads');
    }
};
