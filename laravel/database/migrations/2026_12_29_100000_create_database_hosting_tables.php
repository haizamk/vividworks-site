<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $isPgsql = Schema::getConnection()->getDriverName() === 'pgsql';

        if (Schema::hasTable('billing_plans')) {
            Schema::table('billing_plans', function (Blueprint $table): void {
                if (! Schema::hasColumn('billing_plans', 'max_databases')) {
                    $table->unsignedInteger('max_databases')->nullable()->after('usage_reset_day');
                }
                if (! Schema::hasColumn('billing_plans', 'database_storage_quota_bytes')) {
                    $table->unsignedBigInteger('database_storage_quota_bytes')->nullable()->after('max_databases');
                }
                if (! Schema::hasColumn('billing_plans', 'database_max_connections')) {
                    $table->unsignedSmallInteger('database_max_connections')->nullable()->after('database_storage_quota_bytes');
                }
                if (! Schema::hasColumn('billing_plans', 'database_external_access')) {
                    $table->boolean('database_external_access')->default(false)->after('database_max_connections');
                }
            });

            $gb = 1024 * 1024 * 1024;
            $defaults = [
                'starter' => ['max_db' => 0, 'storage' => 0, 'conn' => 0, 'ext' => false],
                'free' => ['max_db' => 0, 'storage' => 0, 'conn' => 0, 'ext' => false],
                'grow' => ['max_db' => 5, 'storage' => 2 * $gb, 'conn' => 10, 'ext' => true],
                'pro' => ['max_db' => 10, 'storage' => 10 * $gb, 'conn' => 20, 'ext' => true],
                'elite' => ['max_db' => 25, 'storage' => 25 * $gb, 'conn' => 30, 'ext' => true],
            ];

            foreach ($defaults as $planCode => $q) {
                DB::table('billing_plans')
                    ->where('plan_code', $planCode)
                    ->update([
                        'max_databases' => $q['max_db'],
                        'database_storage_quota_bytes' => $q['storage'],
                        'database_max_connections' => $q['conn'],
                        'database_external_access' => $q['ext'],
                    ]);
            }
        }

        if (! Schema::hasTable('database_servers')) {
            Schema::create('database_servers', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->string('code', 48)->unique();
                $table->string('name', 120);
                $table->string('region', 32)->default('ap-southeast-sgp');
                $table->string('engine', 24)->default('postgresql');
                $table->string('engine_version', 24)->default('18');
                $table->string('private_host', 128);
                $table->string('public_host', 128)->nullable();
                $table->unsignedSmallInteger('pg_port')->default(5432);
                $table->unsignedSmallInteger('pgbouncer_tx_port')->default(6432);
                $table->unsignedSmallInteger('pgbouncer_session_port')->default(6433);
                $table->string('provisioner_user', 64)->default('gdh_provisioner');
                $table->text('provisioner_password_encrypted')->nullable();
                $table->unsignedInteger('max_databases')->default(250);
                $table->unsignedBigInteger('max_storage_bytes')->default(80 * 1024 * 1024 * 1024);
                $table->string('status', 24)->default('active');
                $table->timestampTz('health_checked_at')->nullable();
                $table->text('last_health_error')->nullable();
                $table->timestampsTz();

                $table->index(['status', 'region'], 'db_servers_status_region_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE database_servers ADD CONSTRAINT db_servers_status_check CHECK (status IN ('active','draining','maintenance','offline'))");
            }
        }

        if (! Schema::hasTable('database_instances')) {
            Schema::create('database_instances', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
                $table->foreignUuid('project_id')->nullable()->constrained('projects')->nullOnDelete();
                $table->foreignUuid('server_id')->constrained('database_servers')->restrictOnDelete();
                $table->string('display_name', 120);
                $table->string('db_name', 63)->unique();
                $table->string('owner_role', 63)->unique();
                $table->string('idempotency_key', 128)->nullable();
                $table->string('engine_version', 24)->default('18');
                $table->string('status', 24)->default('provisioning');
                $table->string('enforcement_state', 24)->default('normal');
                $table->unsignedBigInteger('last_size_bytes')->default(0);
                $table->unsignedInteger('active_connections')->default(0);
                $table->timestampTz('usage_measured_at')->nullable();
                $table->timestampTz('grace_until')->nullable();
                $table->timestampTz('suspended_at')->nullable();
                $table->timestampTz('deleted_at')->nullable();
                $table->timestampsTz();

                $table->unique(['tenant_id', 'idempotency_key'], 'db_instances_tenant_idempotency_uq');
                $table->index(['tenant_id', 'status'], 'db_instances_tenant_status_idx');
                $table->index(['server_id', 'status'], 'db_instances_server_status_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE database_instances ADD CONSTRAINT db_instances_status_check CHECK (status IN ('provisioning','active','read_only','suspended','deleting','deleted','failed'))");
                DB::statement("ALTER TABLE database_instances ADD CONSTRAINT db_instances_enforcement_check CHECK (enforcement_state IN ('normal','warning','critical','grace','read_only','suspended'))");
            }
        }

        if (! Schema::hasTable('database_credentials')) {
            Schema::create('database_credentials', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->foreignUuid('database_instance_id')->constrained('database_instances')->cascadeOnDelete();
                $table->string('username', 63);
                $table->text('password_encrypted');
                $table->string('role_type', 24)->default('owner');
                $table->unsignedSmallInteger('connection_limit')->default(10);
                $table->timestampTz('rotated_at')->nullable();
                $table->timestampTz('revoked_at')->nullable();
                $table->timestampsTz();

                $table->index(['database_instance_id', 'revoked_at'], 'db_credentials_instance_active_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE database_credentials ADD CONSTRAINT db_credentials_role_type_check CHECK (role_type IN ('owner','app','readonly'))");
            }
        }

        if (! Schema::hasTable('database_quotas')) {
            Schema::create('database_quotas', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->foreignUuid('tenant_id')->unique()->constrained('tenants')->cascadeOnDelete();
                $table->string('plan_code', 32)->nullable();
                $table->unsignedInteger('max_databases')->default(0);
                $table->unsignedBigInteger('max_storage_bytes')->default(0);
                $table->unsignedSmallInteger('max_connections_per_db')->default(0);
                $table->boolean('allow_external_access')->default(false);
                $table->timestampTz('grace_until')->nullable();
                $table->text('override_notes')->nullable();
                $table->foreignUuid('updated_by_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->timestampsTz();
            });
        }

        if (! Schema::hasTable('database_usage')) {
            Schema::create('database_usage', function (Blueprint $table): void {
                $table->bigIncrements('id');
                $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
                $table->foreignUuid('database_instance_id')->constrained('database_instances')->cascadeOnDelete();
                $table->unsignedBigInteger('size_bytes')->default(0);
                $table->unsignedInteger('active_connections')->default(0);
                $table->timestampTz('measured_at')->useCurrent();

                $table->index(['tenant_id', 'measured_at'], 'db_usage_tenant_measured_idx');
                $table->index(['database_instance_id', 'measured_at'], 'db_usage_instance_measured_idx');
            });
        }

        if (! Schema::hasTable('database_backups')) {
            Schema::create('database_backups', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->foreignUuid('server_id')->constrained('database_servers')->cascadeOnDelete();
                $table->foreignUuid('database_instance_id')->nullable()->constrained('database_instances')->nullOnDelete();
                $table->string('backup_type', 24);
                $table->string('storage_ref', 255);
                $table->unsignedBigInteger('size_bytes')->default(0);
                $table->string('status', 24)->default('pending');
                $table->timestampTz('verified_at')->nullable();
                $table->timestampTz('expires_at')->nullable();
                $table->text('error_summary')->nullable();
                $table->timestampsTz();

                $table->index(['server_id', 'created_at'], 'db_backups_server_created_idx');
                $table->index(['database_instance_id', 'created_at'], 'db_backups_instance_created_idx');
            });

            if ($isPgsql) {
                DB::statement("ALTER TABLE database_backups ADD CONSTRAINT db_backups_type_check CHECK (backup_type IN ('logical_dump','physical_base','manual'))");
                DB::statement("ALTER TABLE database_backups ADD CONSTRAINT db_backups_status_check CHECK (status IN ('pending','running','completed','verified','failed'))");
            }
        }

        if (! Schema::hasTable('database_operations')) {
            Schema::create('database_operations', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->foreignUuid('tenant_id')->nullable()->constrained('tenants')->nullOnDelete();
                $table->foreignUuid('server_id')->nullable()->constrained('database_servers')->nullOnDelete();
                $table->foreignUuid('database_instance_id')->nullable()->constrained('database_instances')->nullOnDelete();
                $table->foreignUuid('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('operation', 48);
                $table->string('idempotency_key', 128)->nullable();
                $table->string('status', 24)->default('pending');
                $table->text('error_summary')->nullable();
                $table->json('metadata')->nullable();
                $table->timestampTz('started_at')->nullable();
                $table->timestampTz('completed_at')->nullable();
                $table->timestampsTz();

                $table->index(['tenant_id', 'created_at'], 'db_ops_tenant_created_idx');
                $table->index(['database_instance_id', 'created_at'], 'db_ops_instance_created_idx');
                $table->index(['status', 'created_at'], 'db_ops_status_created_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('database_operations');
        Schema::dropIfExists('database_backups');
        Schema::dropIfExists('database_usage');
        Schema::dropIfExists('database_quotas');
        Schema::dropIfExists('database_credentials');
        Schema::dropIfExists('database_instances');
        Schema::dropIfExists('database_servers');

        if (Schema::hasTable('billing_plans')) {
            Schema::table('billing_plans', function (Blueprint $table): void {
                $drop = [];
                foreach (['max_databases', 'database_storage_quota_bytes', 'database_max_connections', 'database_external_access'] as $col) {
                    if (Schema::hasColumn('billing_plans', $col)) {
                        $drop[] = $col;
                    }
                }
                if ($drop !== []) {
                    $table->dropColumn($drop);
                }
            });
        }
    }
};
