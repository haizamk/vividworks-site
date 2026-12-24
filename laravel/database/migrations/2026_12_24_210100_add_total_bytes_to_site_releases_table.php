<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('site_releases')) {
            return;
        }

        Schema::table('site_releases', function (Blueprint $table): void {
            if (! Schema::hasColumn('site_releases', 'total_bytes')) {
                $table->unsignedBigInteger('total_bytes')->nullable()->after('storage_prefix');
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('site_releases') || ! Schema::hasColumn('site_releases', 'total_bytes')) {
            return;
        }

        Schema::table('site_releases', function (Blueprint $table): void {
            $table->dropColumn('total_bytes');
        });
    }
};
