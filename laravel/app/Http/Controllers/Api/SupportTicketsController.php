<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class SupportTicketsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $tickets = SupportTicket::query()
            ->where('user_id', $user?->getAuthIdentifier())
            ->orderByDesc('last_replied_at')
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['data' => $tickets]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $ticket = SupportTicket::query()
            ->where('id', $id)
            ->where('user_id', $request->user()?->getAuthIdentifier())
            ->with('messages')
            ->firstOrFail();

        return response()->json(['data' => $ticket]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'subject' => ['required', 'string', 'max:200'],
            'message' => ['required', 'string', 'max:5000'],
            'priority' => ['sometimes', 'in:low,normal,high'],
        ]);

        $user = $request->user();
        $code = 'GSM-' . strtoupper(Str::random(5));

        $ticket = SupportTicket::query()->create([
            'ticket_code' => $code,
            'user_id' => $user?->getAuthIdentifier(),
            'customer_email' => (string) ($user?->email ?? ''),
            'subject' => trim($validated['subject']),
            'status' => 'open',
            'priority' => $validated['priority'] ?? 'normal',
            'last_replied_at' => now(),
        ]);

        SupportTicketMessage::query()->create([
            'ticket_id' => $ticket->id,
            'sender_type' => 'customer',
            'sender_email' => $ticket->customer_email,
            'body' => trim($validated['message']),
            'source' => 'web',
        ]);

        $this->notifySupportTeam($ticket, trim($validated['message']));

        return response()->json(['data' => $ticket->load('messages')], 201);
    }

    public function reply(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:5000'],
        ]);

        $ticket = SupportTicket::query()
            ->where('id', $id)
            ->where('user_id', $request->user()?->getAuthIdentifier())
            ->firstOrFail();

        $msg = SupportTicketMessage::query()->create([
            'ticket_id' => $ticket->id,
            'sender_type' => 'customer',
            'sender_email' => (string) ($request->user()?->email ?? $ticket->customer_email),
            'body' => trim($validated['message']),
            'source' => 'web',
        ]);

        $ticket->update([
            'status' => 'open',
            'last_replied_at' => now(),
        ]);

        $this->notifySupportTeam($ticket, $msg->body);

        return response()->json(['data' => $msg], 201);
    }

    private function notifySupportTeam(SupportTicket $ticket, string $body): void
    {
        try {
            $supportEmail = (string) config('mail.from.address', 'support@gosme.my');
            Mail::send('emails.default', [
                'subjectLine' => "[#{$ticket->ticket_code}] {$ticket->subject}",
                'eyebrow' => "Tiket Sokongan · #{$ticket->ticket_code}",
                'heading' => $ticket->subject,
                'lines' => [
                    "Daripada: {$ticket->customer_email}",
                    $body,
                ],
                'actionUrl' => 'https://admin.vividworks.my/tickets',
                'actionText' => 'Buka Tiket di Admin',
            ], function ($mail) use ($supportEmail, $ticket): void {
                $mail->to($supportEmail)
                    ->replyTo($ticket->customer_email)
                    ->subject("[#{$ticket->ticket_code}] {$ticket->subject}");
            });
        } catch (\Throwable) {
            // Do not fail API response if mail transport is temporarily unavailable
        }
    }
}
