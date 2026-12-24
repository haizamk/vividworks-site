<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('billing_plans')) {
            return;
        }

        Schema::table('billing_plans', function (Blueprint $table): void {
            if (! Schema::hasColumn('billing_plans', 'disk_quota_bytes')) {
                $table->unsignedBigInteger('disk_quota_bytes')->nullable()->after('sort_order');
            }
            if (! Schema::hasColumn('billing_plans', 'bandwidth_quota_bytes')) {
                $table->unsignedBigInteger('bandwidth_quota_bytes')->nullable()->after('disk_quota_bytes');
            }
            if (! Schema::hasColumn('billing_plans', 'usage_reset_day')) {
                $table->unsignedTinyInteger('usage_reset_day')->default(1)->after('bandwidth_quota_bytes');
            }
        });

        $mb = 1024 * 1024;
        $gb = 1024 * 1024 * 1024;

        $defaults = [
            'starter' => ['disk' => 500 * $mb, 'bandwidth' => 5 * $gb],
            'free' => ['disk' => 500 * $mb, 'bandwidth' => 5 * $gb],
            'grow' => ['disk' => 2 * $gb, 'bandwidth' => 50 * $gb],
            'pro' => ['disk' => 10 * $gb, 'bandwidth' => 200 * $gb],
        ];

        foreach ($defaults as $planCode => $quotas) {
            DB::table('billing_plans')
                ->where('plan_code', $planCode)
                ->update([
                    'disk_quota_bytes' => $quotas['disk'],
                    'bandwidth_quota_bytes' => $quotas['bandwidth'],
                    'usage_reset_day' => 1,
                ]);
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('billing_plans')) {
            return;
        }

        Schema::table('billing_plans', function (Blueprint $table): void {
            $drop = [];
            foreach (['disk_quota_bytes', 'bandwidth_quota_bytes', 'usage_reset_day'] as $col) {
                if (Schema::hasColumn('billing_plans', $col)) {
                    $drop[] = $col;
                }
            }
            if ($drop !== []) {
                $table->dropColumn($drop);
            }
        });
    }
};
