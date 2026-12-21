<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Platform\Admin;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class PlatformAdminTicketsController extends Controller
{
    public function index(): JsonResponse
    {
        $tickets = SupportTicket::query()
            ->withCount('messages')
            ->orderByDesc('last_replied_at')
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['data' => $tickets]);
    }

    public function show(string $id): JsonResponse
    {
        $ticket = SupportTicket::query()
            ->with('messages')
            ->findOrFail($id);

        return response()->json(['data' => $ticket]);
    }

    public function reply(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:5000'],
            'status' => ['sometimes', 'in:open,pending,resolved,closed'],
        ]);

        $ticket = SupportTicket::query()->findOrFail($id);
        $adminEmail = (string) ($request->user()?->email ?? config('mail.from.address', 'support@gosme.my'));

        $msg = SupportTicketMessage::query()->create([
            'ticket_id' => $ticket->id,
            'sender_type' => 'admin',
            'sender_email' => $adminEmail,
            'body' => trim($validated['message']),
            'source' => 'web',
        ]);

        $ticket->update([
            'status' => $validated['status'] ?? 'pending',
            'last_replied_at' => now(),
        ]);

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

    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:open,pending,resolved,closed'],
        ]);

        $ticket = SupportTicket::query()->findOrFail($id);
        $ticket->update(['status' => $validated['status']]);

        return response()->json(['data' => $ticket]);
    }
}
