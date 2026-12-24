<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('tenant_bandwidth_daily')) {
            Schema::table('tenant_bandwidth_daily', function (Blueprint $table): void {
                if (! Schema::hasColumn('tenant_bandwidth_daily', 'hostname')) {
                    $table->string('hostname', 255)->default('')->after('usage_date');
                }
                if (! Schema::hasColumn('tenant_bandwidth_daily', 'cache_hit_bytes')) {
                    $table->unsignedBigInteger('cache_hit_bytes')->default(0)->after('bytes_sent');
                }
                if (! Schema::hasColumn('tenant_bandwidth_daily', 'cache_miss_bytes')) {
                    $table->unsignedBigInteger('cache_miss_bytes')->default(0)->after('cache_hit_bytes');
                }
                if (! Schema::hasColumn('tenant_bandwidth_daily', 'unknown_cache_bytes')) {
                    $table->unsignedBigInteger('unknown_cache_bytes')->default(0)->after('cache_miss_bytes');
                }
                if (! Schema::hasColumn('tenant_bandwidth_daily', 'request_count')) {
                    $table->unsignedBigInteger('request_count')->default(0)->after('unknown_cache_bytes');
                }
                if (! Schema::hasColumn('tenant_bandwidth_daily', 'window_start')) {
                    $table->timestampTz('window_start')->nullable()->after('request_count');
                }
                if (! Schema::hasColumn('tenant_bandwidth_daily', 'window_end')) {
                    $table->timestampTz('window_end')->nullable()->after('window_start');
                }
                if (! Schema::hasColumn('tenant_bandwidth_daily', 'synced_at')) {
                    $table->timestampTz('synced_at')->nullable()->after('window_end');
                }
            });

            Schema::table('tenant_bandwidth_daily', function (Blueprint $table): void {
                $table->dropUnique('tenant_bandwidth_daily_tenant_id_usage_date_unique');
                $table->unique(
                    ['tenant_id', 'usage_date', 'hostname', 'source'],
                    'tenant_bandwidth_daily_tenant_date_host_src_unique',
                );
                $table->index(
                    ['tenant_id', 'usage_date', 'source'],
                    'tenant_bandwidth_daily_tenant_date_src_index',
                );
            });
        }

        if (! Schema::hasTable('hosting_bandwidth_unmapped_daily')) {
            Schema::create('hosting_bandwidth_unmapped_daily', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->date('usage_date');
                $table->string('hostname', 255);
                $table->string('source', 32)->default('cloudflare_graphql');
                $table->unsignedBigInteger('bytes_sent')->default(0);
                $table->unsignedBigInteger('request_count')->default(0);
                $table->string('reason', 64);
                $table->timestampTz('window_start')->nullable();
                $table->timestampTz('window_end')->nullable();
                $table->timestampTz('synced_at')->nullable();
                $table->timestampsTz();

                $table->unique(
                    ['usage_date', 'hostname', 'source'],
                    'hosting_bw_unmapped_date_host_src_unique',
                );
            });
        }

        if (! Schema::hasTable('hosting_bandwidth_sync_runs')) {
            Schema::create('hosting_bandwidth_sync_runs', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->string('mode', 32);
                $table->string('source', 32)->default('cloudflare_graphql');
                $table->string('status', 20);
                $table->date('usage_date')->nullable();
                $table->string('period_key', 7)->nullable();
                $table->timestampTz('window_start')->nullable();
                $table->timestampTz('window_end')->nullable();
                $table->unsignedInteger('hostname_count')->default(0);
                $table->unsignedInteger('tenant_count')->default(0);
                $table->unsignedInteger('records_inserted')->default(0);
                $table->unsignedInteger('records_updated')->default(0);
                $table->unsignedInteger('records_skipped')->default(0);
                $table->unsignedInteger('unmapped_records')->default(0);
                $table->json('unknown_cache_statuses')->nullable();
                $table->text('error_message')->nullable();
                $table->timestampTz('started_at');
                $table->timestampTz('finished_at')->nullable();
                $table->timestampsTz();

                $table->index(['usage_date', 'status']);
                $table->index(['period_key', 'mode']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('hosting_bandwidth_sync_runs');
        Schema::dropIfExists('hosting_bandwidth_unmapped_daily');

        if (Schema::hasTable('tenant_bandwidth_daily')) {
            Schema::table('tenant_bandwidth_daily', function (Blueprint $table): void {
                $table->dropIndex('tenant_bandwidth_daily_tenant_date_src_index');
                $table->dropUnique('tenant_bandwidth_daily_tenant_date_host_src_unique');
                $table->unique(
                    ['tenant_id', 'usage_date'],
                    'tenant_bandwidth_daily_tenant_id_usage_date_unique',
                );
            });

            Schema::table('tenant_bandwidth_daily', function (Blueprint $table): void {
                $drop = [];
                foreach ([
                    'hostname',
                    'cache_hit_bytes',
                    'cache_miss_bytes',
                    'unknown_cache_bytes',
                    'request_count',
                    'window_start',
                    'window_end',
                    'synced_at',
                ] as $col) {
                    if (Schema::hasColumn('tenant_bandwidth_daily', $col)) {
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
