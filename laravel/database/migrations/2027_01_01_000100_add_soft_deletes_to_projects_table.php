<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('projects') && ! Schema::hasColumn('projects', 'deleted_at')) {
            Schema::table('projects', function (Blueprint $table): void {
                $table->softDeletesTz();
                $table->index(['tenant_id', 'deleted_at'], 'projects_tenant_deleted_at_idx');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('projects') && Schema::hasColumn('projects', 'deleted_at')) {
            Schema::table('projects', function (Blueprint $table): void {
                $table->dropIndex('projects_tenant_deleted_at_idx');
                $table->dropSoftDeletesTz();
            });
        }
    }
};
