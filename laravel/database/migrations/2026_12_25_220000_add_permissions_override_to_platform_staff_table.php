<?php
// pragma: allowlist secret

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('platform_staff') || Schema::hasColumn('platform_staff', 'permissions_override')) {
            return;
        }

        Schema::table('platform_staff', function (Blueprint $table): void {
            $table->json('permissions_override')->nullable()->after('status');
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('platform_staff') || ! Schema::hasColumn('platform_staff', 'permissions_override')) {
            return;
        }

        Schema::table('platform_staff', function (Blueprint $table): void {
            $table->dropColumn('permissions_override');
        });
    }
};
