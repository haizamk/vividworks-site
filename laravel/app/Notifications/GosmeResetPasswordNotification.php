<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;

class GosmeResetPasswordNotification extends ResetPassword
{
    protected function resetUrl($notifiable): string
    {
        $frontendBase = rtrim((string) config('app.frontend_url', 'https://app.gosme.my'), '/');
        $email = urlencode((string) $notifiable->getEmailForPasswordReset());

        return "{$frontendBase}/reset-password?token={$this->token}&email={$email}";
    }

    public function toMail($notifiable): MailMessage
    {
        $url = $this->resetUrl($notifiable);
        $expireMinutes = (int) config('auth.passwords.' . config('auth.defaults.passwords') . '.expire', 60);

        return (new MailMessage())
            ->from((string) config('mail.from.address', 'support@gosme.my'), 'GOSME')
            ->subject('Tetapkan Semula Kata Laluan Anda — GOSME')
            ->view('emails.reset-password', [
                'url' => $url,
                'expireMinutes' => $expireMinutes,
            ]);
    }
}
