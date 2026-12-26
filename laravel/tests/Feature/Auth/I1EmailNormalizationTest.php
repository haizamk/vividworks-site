<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\GosmeResetPasswordNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class I1EmailNormalizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_stores_email_as_lowercase(): void
    {
        Notification::fake();

        $this->postJson('/api/register', [
            'name' => 'Case Test',
            'email' => 'MixedCase@Example.com',
            'password' => 'password-12',
            'password_confirmation' => 'password-12',
        ])->assertCreated();

        $this->assertDatabaseHas('users', [
            'email' => 'mixedcase@example.com',
        ]);
    }

    public function test_register_rejects_duplicate_email_with_different_casing_when_legacy_row_exists(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        DB::table('users')
            ->where('id', $user->id)
            ->update(['email' => 'TakenMixed@Example.com']);

        $response = $this->postJson('/api/register', [
            'name' => 'Another User',
            'email' => 'takenmixed@example.com',
            'password' => 'password-12',
            'password_confirmation' => 'password-12',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    #[DataProvider('loginEmailCaseProvider')]
    public function test_login_accepts_various_email_casing(string $loginEmail): void
    {
        $this->postJson('/api/register', [
            'name' => 'Login Cases',
            'email' => 'LoginCase@Example.com',
            'password' => 'password-12',
            'password_confirmation' => 'password-12',
        ])->assertCreated();

        $this->postJson('/api/login', [
            'email' => $loginEmail,
            'password' => 'password-12',
        ])
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function loginEmailCaseProvider(): array
    {
        return [
            'lowercase' => ['logincase@example.com'],
            'uppercase' => ['LOGINCASE@EXAMPLE.COM'],
            'mixed' => ['LoginCase@Example.com'],
        ];
    }

    public function test_legacy_mixed_case_account_can_log_in_with_any_casing(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('password-12'),
        ]);

        DB::table('users')
            ->where('id', $user->id)
            ->update(['email' => 'LegacyUser@Example.com']);

        foreach (['legacyuser@example.com', 'LEGACYUSER@EXAMPLE.COM', 'LegacyUser@Example.com'] as $loginEmail) {
            $this->postJson('/api/login', [
                'email' => $loginEmail,
                'password' => 'password-12',
            ])
                ->assertOk()
                ->assertJsonStructure(['token']);
        }
    }

    public function test_reset_password_accepts_lowercase_email_for_legacy_mixed_case_user(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('old-password-9'),
        ]);

        DB::table('users')
            ->where('id', $user->id)
            ->update(['email' => 'ResetMixed@Example.com']);

        $plainToken = Password::broker()->createToken(
            User::query()->where('id', $user->id)->firstOrFail(),
        );

        $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => 'resetmixed@example.com',
            'password' => 'new-password-9',
            'password_confirmation' => 'new-password-9',
        ])->assertOk();

        $this->postJson('/api/login', [
            'email' => 'resetmixed@example.com',
            'password' => 'new-password-9',
        ])->assertOk();
    }

    public function test_forgot_password_with_mixed_case_input_for_legacy_user(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        DB::table('users')
            ->where('id', $user->id)
            ->update(['email' => 'ForgotPath@Example.com']);

        $this->postJson('/api/forgot-password', [
            'email' => 'FORGOTPATH@EXAMPLE.COM',
        ])->assertOk();

        Notification::assertSentTo(
            User::query()->where('id', $user->id)->firstOrFail(),
            GosmeResetPasswordNotification::class,
        );
    }
}