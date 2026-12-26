<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi;
use Tests\TestCase;

class PlatformAdminTicketsTest extends TestCase
{
    use InteractsWithPlatformAdminApi;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true);
        Mail::fake();
    }

    public function test_tickets_index_search_filters_sort_pagination_and_summary(): void
    {
        $customer = User::factory()->create([
            'name' => 'Aina Rahman',
            'email' => 'aina@contoh.my',
        ]);
        $tenant = Tenant::query()->create([
            'slug' => 'aina-bakery-'.Str::lower(Str::random(4)),
            'name' => 'Aina Bakery',
            'status' => 'active',
        ]);

        $tOpenHigh = SupportTicket::query()->create([
            'ticket_code' => 'GSM-1001',
            'user_id' => $customer->id,
            'tenant_id' => $tenant->id,
            'customer_email' => $customer->email,
            'subject' => 'Masalah domain tidak aktif',
            'status' => 'open',
            'priority' => 'high',
            'last_replied_at' => now()->subHours(2),
        ]);
        $tPending = SupportTicket::query()->create([
            'ticket_code' => 'GSM-1002',
            'customer_email' => 'budi@contoh.my',
            'subject' => 'Soalan pelan Grow',
            'status' => 'pending',
            'priority' => 'normal',
            'last_replied_at' => now()->subHour(),
        ]);
        $tResolved = SupportTicket::query()->create([
            'ticket_code' => 'GSM-1003',
            'customer_email' => 'siti@contoh.my',
            'subject' => 'Isu gambar selesai',
            'status' => 'resolved',
            'priority' => 'low',
        ]);
        DB::table('support_tickets')->where('id', $tOpenHigh->id)->update(['created_at' => now()->subDays(2)]);
        DB::table('support_tickets')->where('id', $tPending->id)->update(['created_at' => now()->subDay()]);
        DB::table('support_tickets')->where('id', $tResolved->id)->update(['created_at' => now()->subDays(3)]);

        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');

        // Summary returns global counts even when filtered
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->getJson('/api/platform/admin/tickets?q=Aina+Bakery&status=open&priority=high&per_page=10')
            ->assertOk()
            ->assertJsonPath('summary.total', 3)
            ->assertJsonPath('summary.open', 1)
            ->assertJsonPath('summary.pending', 1)
            ->assertJsonPath('summary.resolved', 1)
            ->assertJsonPath('summary.closed', 0)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $tOpenHigh->id)
            ->assertJsonPath('data.0.customer_name', 'Aina Rahman')
            ->assertJsonPath('data.0.tenant_name', 'Aina Bakery');

        // Sort by priority puts high first
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->getJson('/api/platform/admin/tickets?sort=priority')
            ->assertOk()
            ->assertJsonPath('data.0.ticket_code', 'GSM-1001')
            ->assertJsonPath('data.2.ticket_code', 'GSM-1003');

        // Sort oldest puts GSM-1003 first
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->getJson('/api/platform/admin/tickets?sort=oldest&per_page=2')
            ->assertOk()
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('data.0.ticket_code', 'GSM-1003');
    }

    public function test_tickets_show_returns_conversation_enrichment_and_audit_activity(): void
    {
        $customer = User::factory()->create(['name' => 'Faris Hakim', 'email' => 'faris@contoh.my']);
        $tenant = Tenant::query()->create([
            'slug' => 'faris-studio-'.Str::lower(Str::random(4)),
            'name' => 'Faris Studio',
            'status' => 'active',
        ]);
        $ticket = SupportTicket::query()->create([
            'ticket_code' => 'GSM-2001',
            'user_id' => $customer->id,
            'tenant_id' => $tenant->id,
            'customer_email' => $customer->email,
            'subject' => 'Bantuan edit laman',
            'status' => 'open',
            'priority' => 'normal',
        ]);
        SupportTicketMessage::query()->create([
            'ticket_id' => $ticket->id,
            'sender_type' => 'customer',
            'sender_email' => $customer->email,
            'body' => 'Salam, bagaimana cara tukar logo?',
            'source' => 'web',
        ]);

        [, $adminToken] = $this->createPlatformStaffUser('ADMIN');

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/tickets/'.$ticket->id.'/reply', [
                'message' => 'Boleh tukar di Editor Website.',
                'status' => 'pending',
            ])
            ->assertCreated();

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/tickets/'.$ticket->id)
            ->assertOk()
            ->assertJsonPath('data.customer_name', 'Faris Hakim')
            ->assertJsonPath('data.tenant_name', 'Faris Studio')
            ->assertJsonCount(2, 'data.messages')
            ->assertJsonPath('data.recent_activity.0.action', 'support_ticket.replied');
    }

    public function test_tickets_reply_and_status_update_record_audit_events_and_enforce_rbac(): void
    {
        $ticket = SupportTicket::query()->create([
            'ticket_code' => 'GSM-3001',
            'customer_email' => 'nizam@contoh.my',
            'subject' => 'Semakan akses',
            'status' => 'open',
            'priority' => 'high',
        ]);

        // Unauthenticated rejected
        $this->getJson('/api/platform/admin/tickets')->assertUnauthorized();

        // BILLING_ADMIN denied
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN');
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->getJson('/api/platform/admin/tickets')
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->patchJson('/api/platform/admin/tickets/'.$ticket->id.'/status', ['status' => 'closed'])
            ->assertForbidden();

        // SUPPORT allowed & validation enforced
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->postJson('/api/platform/admin/tickets/'.$ticket->id.'/reply', ['message' => ''])
            ->assertStatus(422);
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->patchJson('/api/platform/admin/tickets/'.$ticket->id.'/status', ['status' => 'invalid'])
            ->assertStatus(422);

        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->patchJson('/api/platform/admin/tickets/'.$ticket->id.'/status', ['status' => 'closed'])
            ->assertOk()
            ->assertJsonPath('data.status', 'closed');

        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'support_ticket.status_changed')
                ->where('target_id', $ticket->id)
                ->exists(),
        );
    }
}
