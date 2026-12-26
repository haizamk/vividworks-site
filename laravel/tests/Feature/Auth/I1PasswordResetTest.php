<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\GosmeResetPasswordNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class I1PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_valid_forgot_password_request_returns_generic_success(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $response = $this->postJson('/api/forgot-password', [
            'email' => $user->email,
        ]);

        $response->assertOk()
            ->assertJsonPath('message', 'Jika e-mel ini berdaftar, pautan set semula kata laluan akan dihantar.');

        Notification::assertSentTo($user, GosmeResetPasswordNotification::class);
    }

    public function test_unknown_email_returns_same_generic_success_without_notification(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/forgot-password', [
            'email' => 'nobody@example.com',
        ]);

        $response->assertOk()
            ->assertJsonPath('message', 'Jika e-mel ini berdaftar, pautan set semula kata laluan akan dihantar.');

        Notification::assertNothingSent();
        $this->assertDatabaseMissing('password_reset_tokens', [
            'email' => 'nobody@example.com',
        ]);
    }

    public function test_reset_email_dispatch_contains_app_url_reset_link(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->postJson('/api/forgot-password', ['email' => $user->email])->assertOk();

        Notification::assertSentTo($user, GosmeResetPasswordNotification::class, function (GosmeResetPasswordNotification $notification) use ($user): bool {
            $mail = $notification->toMail($user);
            $url = (string) ($mail->viewData['url'] ?? '');
            $expectedOrigin = rtrim((string) config('app.frontend_url'), '/');

            return str_starts_with($url, $expectedOrigin.'/reset-password?')
                && str_contains($url, 'token=')
                && str_contains($url, urlencode($user->email));
        });
    }

    public function test_valid_token_resets_password_and_consumes_token(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('old-password-9'),
        ]);

        $plainToken = Password::broker()->createToken($user);

        $response = $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => $user->email,
            'password' => 'new-password-9',
            'password_confirmation' => 'new-password-9',
        ]);

        $response->assertOk()
            ->assertJsonPath('message', 'Kata laluan berjaya dikemas kini.');

        $this->assertTrue(Hash::check('new-password-9', $user->fresh()->password));
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
    }

    public function test_invalid_token_returns_validation_error(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson('/api/reset-password', [
            'token' => 'not-a-valid-token',
            'email' => $user->email,
            'password' => 'new-password-9',
            'password_confirmation' => 'new-password-9',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_expired_token_returns_validation_error(): void
    {
        $user = User::factory()->create();
        $plainToken = Password::broker()->createToken($user);

        $this->travel(61)->minutes();

        $response = $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => $user->email,
            'password' => 'new-password-9',
            'password_confirmation' => 'new-password-9',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_reused_token_after_successful_reset_is_rejected(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('old-password-9'),
        ]);

        $plainToken = Password::broker()->createToken($user);

        $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => $user->email,
            'password' => 'new-password-9',
            'password_confirmation' => 'new-password-9',
        ])->assertOk();

        $response = $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => $user->email,
            'password' => 'another-password-9',
            'password_confirmation' => 'another-password-9',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_login_succeeds_with_new_password_after_reset(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('old-password-9'),
        ]);

        $plainToken = Password::broker()->createToken($user);

        $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => $user->email,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ])->assertOk();

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'brand-new-password',
        ])
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    public function test_login_accepts_lowercase_email_when_user_was_registered_with_mixed_case(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Case Test',
            'email' => 'MixedCase@Example.com',
            'password' => 'password-12',
            'password_confirmation' => 'password-12',
        ])->assertCreated();

        $this->postJson('/api/login', [
            'email' => 'mixedcase@example.com',
            'password' => 'password-12',
        ])
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    public function test_login_accepts_lowercase_email_for_legacy_mixed_case_row(): void
    {
        $user = User::factory()->create([
            'password' => \Illuminate\Support\Facades\Hash::make('password-12'),
        ]);

        \Illuminate\Support\Facades\DB::table('users')
            ->where('id', $user->id)
            ->update(['email' => 'LegacyMixed@Example.com']);

        $this->postJson('/api/login', [
            'email' => 'legacymixed@example.com',
            'password' => 'password-12',
        ])
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    public function test_forgot_password_finds_user_with_lowercase_input_when_row_is_mixed_case(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        \Illuminate\Support\Facades\DB::table('users')
            ->where('id', $user->id)
            ->update(['email' => 'ForgotMixed@Example.com']);

        $this->postJson('/api/forgot-password', [
            'email' => 'forgotmixed@example.com',
        ])->assertOk();

        Notification::assertSentTo(
            User::query()->where('id', $user->id)->firstOrFail(),
            GosmeResetPasswordNotification::class,
        );
    }

    public function test_login_fails_with_old_password_after_reset(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('old-password-9'),
        ]);

        $plainToken = Password::broker()->createToken($user);

        $this->postJson('/api/reset-password', [
            'token' => $plainToken,
            'email' => $user->email,
            'password' => 'brand-new-password',
            'password_confirmation' => 'brand-new-password',
        ])->assertOk();

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'old-password-9',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }
}