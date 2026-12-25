<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Platform\Admin;

use App\Http\Controllers\Controller;
use App\Models\PlatformAuditEvent;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class PlatformAdminTicketsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $all = SupportTicket::query()->get(['status']);
        $summary = [
            'total' => $all->count(),
            'open' => $all->where('status', 'open')->count(),
            'pending' => $all->where('status', 'pending')->count(),
            'resolved' => $all->where('status', 'resolved')->count(),
            'closed' => $all->where('status', 'closed')->count(),
        ];

        $query = SupportTicket::query()->withCount('messages');

        $q = trim((string) $request->query('q', ''));
        if ($q !== '') {
            $needle = '%'.mb_strtolower($q).'%';
            $matchingUserIds = User::query()
                ->whereRaw('LOWER(name) LIKE ?', [$needle])
                ->orWhereRaw('LOWER(email) LIKE ?', [$needle])
                ->pluck('id')
                ->all();
            $matchingTenantIds = Tenant::query()
                ->whereRaw('LOWER(name) LIKE ?', [$needle])
                ->orWhereRaw('LOWER(slug) LIKE ?', [$needle])
                ->pluck('id')
                ->all();

            $query->where(function ($sub) use ($needle, $matchingUserIds, $matchingTenantIds): void {
                $sub->whereRaw('LOWER(ticket_code) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(subject) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(customer_email) LIKE ?', [$needle]);
                if ($matchingUserIds !== []) {
                    $sub->orWhereIn('user_id', $matchingUserIds);
                }
                if ($matchingTenantIds !== []) {
                    $sub->orWhereIn('tenant_id', $matchingTenantIds);
                }
            });
        }

        $status = (string) $request->query('status', '');
        if (in_array($status, ['open', 'pending', 'resolved', 'closed'], true)) {
            $query->where('status', $status);
        }

        $priority = (string) $request->query('priority', '');
        if (in_array($priority, ['low', 'normal', 'high'], true)) {
            $query->where('priority', $priority);
        }

        $sort = (string) $request->query('sort', 'latest');
        if ($sort === 'oldest') {
            $query->orderBy('created_at');
        } elseif ($sort === 'priority') {
            $query->orderByRaw("CASE priority WHEN 'high' THEN 1 WHEN 'normal' THEN 2 WHEN 'low' THEN 3 ELSE 4 END ASC")
                ->orderByDesc('last_replied_at')
                ->orderByDesc('created_at');
        } else {
            $query->orderByDesc('last_replied_at')
                ->orderByDesc('created_at');
        }

        $perPage = min(max((int) $request->query('per_page', 20), 1), 100);
        $paginator = $query->paginate($perPage);
        $items = collect($paginator->items());

        $userIds = $items->pluck('user_id')->filter()->unique()->values()->all();
        $tenantIds = $items->pluck('tenant_id')->filter()->unique()->values()->all();

        $usersById = $userIds === []
            ? collect()
            : User::query()->whereIn('id', $userIds)->get(['id', 'name'])->keyBy('id');
        $tenantsById = $tenantIds === []
            ? collect()
            : Tenant::query()->whereIn('id', $tenantIds)->get(['id', 'name', 'slug'])->keyBy('id');

        $data = $items->map(function (SupportTicket $ticket) use ($usersById, $tenantsById): array {
            $user = $ticket->user_id ? $usersById->get($ticket->user_id) : null;
            $tenant = $ticket->tenant_id ? $tenantsById->get($ticket->tenant_id) : null;

            return array_merge($ticket->toArray(), [
                'customer_name' => $user?->name,
                'tenant_name' => $tenant?->name,
                'tenant_slug' => $tenant?->slug,
            ]);
        })->values();

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'summary' => $summary,
        ]);
    }

    public function show(string $id): JsonResponse
    {
        $ticket = SupportTicket::query()
            ->with('messages')
            ->findOrFail($id);

        $customerName = $ticket->user_id
            ? User::query()->whereKey($ticket->user_id)->value('name')
            : null;
        $tenant = $ticket->tenant_id
            ? Tenant::query()->whereKey($ticket->tenant_id)->first(['id', 'name', 'slug'])
            : null;

        $events = PlatformAuditEvent::query()
            ->where('target_type', 'support_ticket')
            ->where('target_id', $ticket->id)
            ->orderByDesc('created_at')
            ->limit(20)
            ->get();

        $actorIds = $events->pluck('actor_user_id')->filter()->unique()->values()->all();
        $actorsById = $actorIds === []
            ? collect()
            : User::query()->whereIn('id', $actorIds)->get(['id', 'name', 'email'])->keyBy('id');

        $recentActivity = $events->map(function (PlatformAuditEvent $event) use ($actorsById): array {
            $actor = $event->actor_user_id ? $actorsById->get($event->actor_user_id) : null;
            $meta = is_array($event->metadata) ? $event->metadata : [];

            return [
                'id' => (string) $event->id,
                'action' => (string) $event->action,
                'actor_name' => $actor?->name,
                'actor_email' => $actor?->email,
                'previous_status' => $meta['previous_status'] ?? null,
                'new_status' => $meta['new_status'] ?? null,
                'created_at' => $event->created_at?->toIso8601String(),
            ];
        })->values();

        return response()->json([
            'data' => array_merge($ticket->toArray(), [
                'customer_name' => $customerName,
                'tenant_name' => $tenant?->name,
                'tenant_slug' => $tenant?->slug,
                'recent_activity' => $recentActivity,
            ]),
        ]);
    }

    public function reply(Request $request, string $id, PlatformAuditRecorder $audit): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:5000'],
            'status' => ['sometimes', 'in:open,pending,resolved,closed'],
        ]);

        $ticket = SupportTicket::query()->findOrFail($id);
        $previousStatus = (string) $ticket->status;
        $adminEmail = (string) ($request->user()?->email ?? config('mail.from.address', 'support@gosme.my'));

        $msg = SupportTicketMessage::query()->create([
            'ticket_id' => $ticket->id,
            'sender_type' => 'admin',
            'sender_email' => $adminEmail,
            'body' => trim($validated['message']),
            'source' => 'web',
        ]);

        $newStatus = (string) ($validated['status'] ?? 'pending');
        $ticket->update([
            'status' => $newStatus,
            'last_replied_at' => now(),
        ]);

        $actor = $request->user();
        if ($actor !== null) {
            $audit->recordTicketReplied($actor, (string) $ticket->id, [
                'ticket_code' => $ticket->ticket_code,
                'message_id' => (string) $msg->id,
                'previous_status' => $previousStatus,
                'new_status' => $newStatus,
            ]);
        }

        try {
            Mail::send('emails.default', [
                'subjectLine' => "Re: [#{$ticket->ticket_code}] {$ticket->subject}",
                'eyebrow' => "Balasan Tiket · #{$ticket->ticket_code}",
                'heading' => $ticket->subject,
                'lines' => [
                    'Pasukan sokongan GOSME telah membalas tiket anda:',
                    $msg->body,
                    'Anda boleh membalas terus e-mel ini atau melalui GOSME Studio.',
                ],
                'actionUrl' => 'https://app.gosme.my/studio/tiket',
                'actionText' => 'Lihat Tiket di Studio',
            ], function ($mail) use ($ticket): void {
                $mail->to($ticket->customer_email)
                    ->from((string) config('mail.from.address', 'support@gosme.my'), 'GOSME Support')
                    ->subject("Re: [#{$ticket->ticket_code}] {$ticket->subject}");
            });
        } catch (\Throwable) {
            // Do not fail API response if mail transport is temporarily unavailable
        }

        return response()->json(['data' => $msg], 201);
    }

    public function updateStatus(Request $request, string $id, PlatformAuditRecorder $audit): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:open,pending,resolved,closed'],
        ]);

        $ticket = SupportTicket::query()->findOrFail($id);
        $previousStatus = (string) $ticket->status;
        $newStatus = (string) $validated['status'];

        $ticket->update(['status' => $newStatus]);

        $actor = $request->user();
        if ($actor !== null && $previousStatus !== $newStatus) {
            $audit->recordTicketStatusChanged($actor, (string) $ticket->id, $previousStatus, $newStatus, [
                'ticket_code' => $ticket->ticket_code,
            ]);
        }

        return response()->json(['data' => $ticket]);
    }
}
