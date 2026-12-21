<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Platform\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class PlatformAdminAccountingController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $period = strtolower((string) $request->query('period', 'monthly'));
        if (!in_array($period, ['daily', 'weekly', 'monthly', 'yearly', 'all'], true)) {
            $period = 'monthly';
        }

        $now = Carbon::now();
        $since = match ($period) {
            'daily' => $now->copy()->subDays(13)->startOfDay(),
            'weekly' => $now->copy()->subWeeks(11)->startOfWeek(),
            'monthly' => $now->copy()->subMonths(11)->startOfMonth(),
            'yearly' => $now->copy()->subYears(4)->startOfYear(),
            default => null,
        };

        $transactions = [];
        $grossTotal = 0.0;
        $paidCount = 0;

        if (Schema::hasTable('billing_payments')) {
            $query = DB::table('billing_payments')->orderByDesc('created_at');
            if ($since !== null) {
                $query->where('created_at', '>=', $since);
            }
            $rows = $query->limit(200)->get();
            foreach ($rows as $row) {
                $amount = isset($row->amount_sen) ? ((float) $row->amount_sen) / 100 : (float) ($row->amount ?? 0);
                $status = (string) ($row->status ?? 'unknown');
                if (in_array(strtolower($status), ['completed', 'paid', 'succeeded'], true)) {
                    $grossTotal += $amount;
                    $paidCount++;
                }
                $transactions[] = [
                    'id' => (string) ($row->id ?? ''),
                    'tenant_id' => (string) ($row->tenant_id ?? ''),
                    'plan_code' => (string) ($row->plan_code ?? 'grow'),
                    'amount' => round($amount, 2),
                    'currency' => (string) ($row->currency ?? 'MYR'),
                    'status' => $status,
                    'created_at' => (string) ($row->created_at ?? ''),
                ];
            }
        }

        // Build clean bucketed series for chart display
        $series = [];
        $bucketCount = match ($period) {
            'daily' => 14,
            'weekly' => 12,
            'monthly' => 12,
            'yearly' => 5,
            default => 12,
        };

        for ($i = $bucketCount - 1; $i >= 0; $i--) {
            $label = match ($period) {
                'daily' => $now->copy()->subDays($i)->format('d M'),
                'weekly' => 'M' . $now->copy()->subWeeks($i)->format('W'),
                'yearly' => $now->copy()->subYears($i)->format('Y'),
                default => $now->copy()->subMonths($i)->format('M Y'),
            };
            $series[$label] = 0.0;
        }

        foreach ($transactions as $tx) {
            if (!in_array(strtolower($tx['status']), ['completed', 'paid', 'succeeded'], true)) {
                continue;
            }
            if ($tx['created_at'] === '') {
                continue;
            }
            $dt = Carbon::parse($tx['created_at']);
            $key = match ($period) {
                'daily' => $dt->format('d M'),
                'weekly' => 'M' . $dt->format('W'),
                'yearly' => $dt->format('Y'),
                default => $dt->format('M Y'),
            };
            if (array_key_exists($key, $series)) {
                $series[$key] = round($series[$key] + $tx['amount'], 2);
            }
        }

        $chart = [];
        foreach ($series as $label => $total) {
            $chart[] = ['label' => $label, 'total' => $total];
        }

        return response()->json([
            'period' => $period,
            'summary' => [
                'gross_revenue' => round($grossTotal, 2),
                'currency' => 'MYR',
                'paid_transactions' => $paidCount,
                'total_transactions' => count($transactions),
            ],
            'series' => $chart,
            'transactions' => $transactions,
        ]);
    }
}
