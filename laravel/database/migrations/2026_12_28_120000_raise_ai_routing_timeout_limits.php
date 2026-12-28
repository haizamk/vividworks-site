<?php
// pragma: allowlist secret

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $isPgsql = DB::connection()->getDriverName() === 'pgsql';

        if ($isPgsql) {
            DB::statement('ALTER TABLE ai_routing_configs DROP CONSTRAINT IF EXISTS ai_routing_configs_primary_timeout_check');
            DB::statement('ALTER TABLE ai_routing_configs DROP CONSTRAINT IF EXISTS ai_routing_configs_backup_timeout_check');
            DB::statement('ALTER TABLE ai_routing_configs ADD CONSTRAINT ai_routing_configs_primary_timeout_check CHECK (primary_timeout_ms BETWEEN 5000 AND 300000)');
            DB::statement('ALTER TABLE ai_routing_configs ADD CONSTRAINT ai_routing_configs_backup_timeout_check CHECK (backup_timeout_ms BETWEEN 5000 AND 300000)');
            DB::statement('ALTER TABLE ai_routing_configs ALTER COLUMN primary_timeout_ms SET DEFAULT 100000');
            DB::statement('ALTER TABLE ai_routing_configs ALTER COLUMN backup_timeout_ms SET DEFAULT 100000');
        }

        DB::table('ai_routing_configs')
            ->where('primary_timeout_ms', 75000)
            ->update(['primary_timeout_ms' => 100000]);

        DB::table('ai_routing_configs')
            ->where('backup_timeout_ms', 75000)
            ->update(['backup_timeout_ms' => 100000]);
    }

    public function down(): void
    {
        DB::table('ai_routing_configs')
            ->where('primary_timeout_ms', '>', 75000)
            ->update(['primary_timeout_ms' => 75000]);

        DB::table('ai_routing_configs')
            ->where('backup_timeout_ms', '>', 75000)
            ->update(['backup_timeout_ms' => 75000]);

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE ai_routing_configs DROP CONSTRAINT IF EXISTS ai_routing_configs_primary_timeout_check');
            DB::statement('ALTER TABLE ai_routing_configs DROP CONSTRAINT IF EXISTS ai_routing_configs_backup_timeout_check');
            DB::statement('ALTER TABLE ai_routing_configs ADD CONSTRAINT ai_routing_configs_primary_timeout_check CHECK (primary_timeout_ms BETWEEN 5000 AND 75000)');
            DB::statement('ALTER TABLE ai_routing_configs ADD CONSTRAINT ai_routing_configs_backup_timeout_check CHECK (backup_timeout_ms BETWEEN 5000 AND 75000)');
            DB::statement('ALTER TABLE ai_routing_configs ALTER COLUMN primary_timeout_ms SET DEFAULT 75000');
            DB::statement('ALTER TABLE ai_routing_configs ALTER COLUMN backup_timeout_ms SET DEFAULT 75000');
        }
    }
};
