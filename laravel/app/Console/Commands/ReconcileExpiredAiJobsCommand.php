<?php
// pragma: allowlist secret

namespace App\Console\Commands;

use App\Models\AiRouting\AiJob;
use App\Services\AiRouting\AiQuotaLedgerService;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;

class ReconcileExpiredAiJobsCommand extends Command
{
    protected $signature = 'ai-routing:reconcile-expired';

    protected $description = 'Mark expired queued/processing AI routing jobs as timed_out and release reserved quotas.';

    public function handle(AiQuotaLedgerService $quotaService): int
    {
        $now = CarbonImmutable::now('UTC');
        $expired = AiJob::query()
            ->whereIn('status', ['queued', 'processing'])
            ->where('quota_state', 'reserved')
            ->where('expires_at', '<', $now)
            ->orderBy('expires_at')
            ->get();

        $released = 0;
        foreach ($expired as $job) {
            $job->update([
                'status' => 'timed_out',
                'error_code' => 'reconciliation_timeout',
                'error_message' => 'Job AI melepasi tempoh tamat dan kuota tempahan telah dilepaskan.',
                'completed_at' => $now,
            ]);
            $quotaService->releaseJob($job);
            $released++;
        }

        $this->info("Reconciled {$released} expired AI routing job(s).");

        return self::SUCCESS;
    }
}
