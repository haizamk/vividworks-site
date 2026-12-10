<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('projects', 'selected_template_id')) {
            return;
        }

        Schema::table('projects', function (Blueprint $table) {
            $table->string('selected_template_id')->nullable()->after('display_name');
        });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('projects', 'selected_template_id')) {
            return;
        }

        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn('selected_template_id');
        });
    }
};