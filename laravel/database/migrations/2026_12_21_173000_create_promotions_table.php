<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('promotions')) {
            return;
        }

        Schema::create('promotions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('code', 64)->unique();
            $table->string('label', 160);
            $table->text('description')->nullable();
            $table->string('discount_type', 16)->default('percent'); // percent | fixed
            $table->decimal('discount_value', 10, 2);
            $table->string('currency', 8)->default('MYR');
            $table->string('plan_code', 32)->nullable(); // null = all plans
            $table->unsignedInteger('max_redemptions')->nullable();
            $table->unsignedInteger('redemptions_count')->default(0);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->boolean('show_on_frontpage')->default(false);
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();

            $table->index(['is_active', 'show_on_frontpage']);
            $table->index('ends_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('promotions');
    }
};
