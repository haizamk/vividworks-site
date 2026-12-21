<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;

class GosmeVerifyEmailNotification extends VerifyEmail
{
    public function toMail($notifiable): MailMessage
    {
        $verificationUrl = $this->verificationUrl($notifiable);

        return (new MailMessage())
            ->from((string) config('mail.from.address', 'support@gosme.my'), 'GOSME')
            ->subject('Sahkan Alamat E-mel Anda — GOSME')
            ->view('emails.verify-email', [
                'url' => $verificationUrl,
            ]);
    }
}
