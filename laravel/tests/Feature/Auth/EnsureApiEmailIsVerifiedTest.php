<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EnsureApiEmailIsVerifiedTest extends TestCase
{
    use RefreshDatabase;

    public function test_unverified_user_receives_json_403_on_onboarding_not_500(): void
    {
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/onboarding', [])
            ->assertForbidden()
            ->assertJson(['message' => 'Alamat e-mel anda belum disahkan.']);
    }
}