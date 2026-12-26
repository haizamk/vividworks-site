<?php
// pragma: allowlist secret

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql' || ! Schema::hasTable('platform_audit_events')) {
            return;
        }

        DB::statement('ALTER TABLE platform_audit_events ALTER COLUMN created_at TYPE timestamp(6) with time zone');
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql' || ! Schema::hasTable('platform_audit_events')) {
            return;
        }

        DB::statement('ALTER TABLE platform_audit_events ALTER COLUMN created_at TYPE timestamp(0) with time zone');
    }
};
