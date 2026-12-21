<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupportEmailInboundWebhookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $secret = (string) env('SUPPORT_INBOUND_WEBHOOK_SECRET', '');
        if ($secret !== '' && ! hash_equals($secret, (string) $request->header('X-Webhook-Secret', ''))) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $subject = (string) ($request->input('subject') ?? $request->input('data.subject') ?? '');
        $from = (string) ($request->input('from') ?? $request->input('data.from') ?? '');
        $text = (string) ($request->input('text') ?? $request->input('data.text') ?? '');
        $messageId = (string) ($request->input('message_id') ?? $request->input('data.email_id') ?? '');

        if (! preg_match('/\[#?(GSM-[A-Z0-9]+)\]/i', $subject, $matches)) {
            return response()->json(['synced' => false, 'reason' => 'No ticket code found in subject.']);
        }

        $ticketCode = strtoupper($matches[1]);
        $ticket = SupportTicket::query()->where('ticket_code', $ticketCode)->first();
        if (! $ticket) {
            return response()->json(['synced' => false, 'reason' => 'Ticket not found.'], 404);
        }

        if ($messageId !== '' && SupportTicketMessage::query()->where('external_message_id', $messageId)->exists()) {
            return response()->json(['synced' => true, 'duplicate' => true]);
        }

        $isAdmin = str_ends_with(strtolower($from), '@gosme.my');

        SupportTicketMessage::query()->create([
            'ticket_id' => $ticket->id,
            'sender_type' => $isAdmin ? 'admin' : 'customer',
            'sender_email' => $from !== '' ? $from : $ticket->customer_email,
            'body' => trim($text) !== '' ? trim($text) : '(Balasan e-mel kosong)',
            'source' => 'email_inbound',
            'external_message_id' => $messageId !== '' ? $messageId : null,
        ]);

        $ticket->update([
            'status' => $isAdmin ? 'pending' : 'open',
            'last_replied_at' => now(),
        ]);

        return response()->json(['synced' => true, 'ticket_code' => $ticketCode]);
    }
}
