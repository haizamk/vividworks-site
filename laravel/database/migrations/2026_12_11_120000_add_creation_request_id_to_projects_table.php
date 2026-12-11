<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('projects', 'creation_request_id')) {
            return;
        }

        Schema::table('projects', function (Blueprint $table) {
            $table->text('creation_request_id')->nullable()->after('selected_template_id');
            $table->unique(['tenant_id', 'creation_request_id'], 'projects_tenant_creation_request_unique');
        });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('projects', 'creation_request_id')) {
            return;
        }

        Schema::table('projects', function (Blueprint $table) {
            $table->dropUnique('projects_tenant_creation_request_unique');
            $table->dropColumn('creation_request_id');
        });
    }
};