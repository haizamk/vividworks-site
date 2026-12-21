<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('support_tickets')) {
            Schema::create('support_tickets', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->string('ticket_code', 24)->unique(); // cth. GSM-1042
                $table->uuid('user_id')->nullable();
                $table->uuid('tenant_id')->nullable();
                $table->string('customer_email', 255);
                $table->string('subject', 200);
                $table->string('status', 24)->default('open'); // open | pending | resolved | closed
                $table->string('priority', 16)->default('normal'); // low | normal | high
                $table->timestamp('last_replied_at')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'status']);
                $table->index(['status', 'last_replied_at']);
            });
        }

        if (! Schema::hasTable('support_ticket_messages')) {
            Schema::create('support_ticket_messages', function (Blueprint $table): void {
                $table->uuid('id')->primary();
                $table->uuid('ticket_id');
                $table->string('sender_type', 16); // customer | admin | email
                $table->string('sender_email', 255);
                $table->text('body');
                $table->string('source', 16)->default('web'); // web | email_inbound
                $table->string('external_message_id', 255)->nullable();
                $table->timestamps();

                $table->foreign('ticket_id')->references('id')->on('support_tickets')->cascadeOnDelete();
                $table->index(['ticket_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('support_ticket_messages');
        Schema::dropIfExists('support_tickets');
    }
};
