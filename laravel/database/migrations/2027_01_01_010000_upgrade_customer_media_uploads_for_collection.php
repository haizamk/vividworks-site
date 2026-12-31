<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE customer_media_uploads ALTER COLUMN r2_bucket DROP NOT NULL');
            DB::statement('ALTER TABLE customer_media_uploads ALTER COLUMN r2_key DROP NOT NULL');
            DB::statement('ALTER TABLE customer_media_uploads ALTER COLUMN mime_type DROP NOT NULL');
            DB::statement('ALTER TABLE customer_media_uploads ALTER COLUMN size_bytes SET DEFAULT 0');
        } else {
            Schema::table('customer_media_uploads', function (Blueprint $table): void {
                $table->string('r2_bucket', 120)->nullable()->change();
                $table->string('r2_key', 255)->nullable()->change();
                $table->string('mime_type', 32)->nullable()->change();
                $table->unsignedBigInteger('size_bytes')->default(0)->change();
            });
        }

        Schema::table('customer_media_uploads', function (Blueprint $table): void {
            if (! Schema::hasColumn('customer_media_uploads', 'media_type')) {
                $table->string('media_type', 24)->default('image')->after('public_url');
            }
            if (! Schema::hasColumn('customer_media_uploads', 'source')) {
                $table->string('source', 24)->default('upload')->after('media_type');
            }
            if (! Schema::hasColumn('customer_media_uploads', 'folder')) {
                $table->string('folder', 80)->default('Umum')->after('source');
            }
            if (! Schema::hasColumn('customer_media_uploads', 'video_provider')) {
                $table->string('video_provider', 32)->nullable()->after('folder');
            }
            if (! Schema::hasColumn('customer_media_uploads', 'embed_url')) {
                $table->text('embed_url')->nullable()->after('video_provider');
            }
        });

        Schema::table('customer_media_uploads', function (Blueprint $table): void {
            $table->index(['tenant_id', 'media_type', 'created_at'], 'customer_media_uploads_tenant_type_created_index');
            $table->index(['tenant_id', 'folder'], 'customer_media_uploads_tenant_folder_index');
        });
    }

    public function down(): void
    {
        Schema::table('customer_media_uploads', function (Blueprint $table): void {
            $table->dropIndex('customer_media_uploads_tenant_type_created_index');
            $table->dropIndex('customer_media_uploads_tenant_folder_index');

            $cols = [];
            foreach (['media_type', 'source', 'folder', 'video_provider', 'embed_url'] as $col) {
                if (Schema::hasColumn('customer_media_uploads', $col)) {
                    $cols[] = $col;
                }
            }
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
