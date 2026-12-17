<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\BillingCheckoutSession;
use App\Models\BillingWebhookEvent;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/**
 * Gateway-neutral read model from M3 PayPal checkout + webhook tables (extendable later).
 */
final class PlatformPaymentTransactionQuery
{
    /**
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, array<string, mixed>>
     */
    public function paginate(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        $checkoutRows = $this->checkoutQuery($filters)->orderByDesc('created_at')->get();
        $webhookRows = $this->webhookQuery($filters)->orderByDesc('created_at')->get();

        $merged = $checkoutRows
            ->map(fn (BillingCheckoutSession $s) => $this->fromCheckoutSession($s))
            ->concat($webhookRows->map(fn (BillingWebhookEvent $e) => $this->fromWebhookEvent($e)))
            ->sortByDesc('created_at')
            ->values();

        if (isset($filters['gateway']) && is_string($filters['gateway']) && $filters['gateway'] !== '') {
            $merged = $merged->filter(fn (array $row) => $row['gateway'] === $filters['gateway'])->values();
        }

        $page = max(1, (int) ($filters['page'] ?? 1));
        $perPage = min(max($perPage, 1), 100);
        $total = $merged->count();
        $slice = $merged->slice(($page - 1) * $perPage, $perPage)->values();

        return new \Illuminate\Pagination\LengthAwarePaginator($slice, $total, $perPage, $page);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function checkoutQuery(array $filters): Builder
    {
        $query = BillingCheckoutSession::query();
        if (! empty($filters['tenant_id'])) {
            $query->where('tenant_id', $filters['tenant_id']);
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['reference'])) {
            $query->where(function (Builder $q) use ($filters): void {
                $q->where('provider_subscription_id', $filters['reference'])
                    ->orWhere('id', $filters['reference']);
            });
        }
        if (! empty($filters['from'])) {
            $query->where('created_at', '>=', $filters['from']);
        }
        if (! empty($filters['to'])) {
            $query->where('created_at', '<=', $filters['to']);
        }

        return $query;
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function webhookQuery(array $filters): Builder
    {
        $query = BillingWebhookEvent::query();
        if (! empty($filters['status'])) {
            $query->where('processing_status', $filters['status']);
        }
        if (! empty($filters['reference'])) {
            $query->where('provider_event_id', $filters['reference']);
        }
        if (! empty($filters['from'])) {
            $query->where('created_at', '>=', $filters['from']);
        }
        if (! empty($filters['to'])) {
            $query->where('created_at', '<=', $filters['to']);
        }

        return $query;
    }

    /**
     * @return array<string, mixed>
     */
    private function fromCheckoutSession(BillingCheckoutSession $session): array
    {
        return [
            'id' => $session->id,
            'gateway' => $session->payment_provider,
            'tenant_id' => $session->tenant_id,
            'amount' => null,
            'currency' => null,
            'status' => $session->status,
            'created_at' => $session->created_at?->toIso8601String(),
            'updated_at' => $session->updated_at?->toIso8601String(),
            'external_reference' => $session->provider_subscription_id,
            'source' => 'checkout_session',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function fromWebhookEvent(BillingWebhookEvent $event): array
    {
        return [
            'id' => $event->id,
            'gateway' => $event->payment_provider,
            'tenant_id' => null,
            'amount' => null,
            'currency' => null,
            'status' => $event->processing_status,
            'created_at' => $event->created_at?->toIso8601String(),
            'updated_at' => $event->updated_at?->toIso8601String(),
            'external_reference' => $event->provider_event_id,
            'source' => 'webhook_event',
        ];
    }
}
