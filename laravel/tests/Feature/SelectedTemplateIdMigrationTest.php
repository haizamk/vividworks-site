<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class SelectedTemplateIdMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_selected_template_id_migration_up_is_idempotent(): void
    {
        $this->assertTrue(Schema::hasColumn('projects', 'selected_template_id'));

        /** @var \Illuminate\Database\Migrations\Migration $migration */
        $migration = require database_path('migrations/2026_12_09_120000_add_selected_template_id_to_projects_table.php');
        $migration->up();

        $this->assertTrue(Schema::hasColumn('projects', 'selected_template_id'));
    }

    public function test_selected_template_id_migration_down_removes_column(): void
    {
        /** @var \Illuminate\Database\Migrations\Migration $migration */
        $migration = require database_path('migrations/2026_12_09_120000_add_selected_template_id_to_projects_table.php');
        $migration->down();

        $this->assertFalse(Schema::hasColumn('projects', 'selected_template_id'));

        $migration->up();
        $this->assertTrue(Schema::hasColumn('projects', 'selected_template_id'));
    }
}