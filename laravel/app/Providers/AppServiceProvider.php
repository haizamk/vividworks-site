<?php

namespace App\Providers;

use App\Contracts\Billing\PaymentProviderInterface;
use App\Services\Billing\PayPal\PayPalHttpClient;
use App\Services\Billing\PayPal\PayPalLiveProvider;
use App\Services\Billing\PayPal\PayPalSandboxProvider;
use App\Support\DesignAgent\DesignAgentClient;
use App\Support\DesignAgent\DesignAgentInvokeConfiguration;
use App\Support\DesignAgent\DesignInvokeStub;
use App\Support\DesignAgent\HttpDesignAgentClient;
use App\Support\DesignAgent\HttpDesignInvokeStub;
use App\Support\DesignAgent\UnknownDesignInvokeStub;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->when(PayPalSandboxProvider::class)
            ->needs(PayPalHttpClient::class)
            ->give(fn (): PayPalHttpClient => new PayPalHttpClient('paypal_sandbox'));
        $this->app->when(PayPalLiveProvider::class)
            ->needs(PayPalHttpClient::class)
            ->give(fn (): PayPalHttpClient => new PayPalHttpClient('paypal_live'));
        $this->app->bind(PaymentProviderInterface::class, function ($app): PaymentProviderInterface {
            $key = (string) config('billing.default_provider', 'paypal_sandbox');

            return match ($key) {
                'paypal_live' => $app->make(PayPalLiveProvider::class),
                default => $app->make(PayPalSandboxProvider::class),
            };
        });

        $this->app->bind(DesignAgentClient::class, HttpDesignAgentClient::class);
        $this->app->bind(DesignInvokeStub::class, function ($app): DesignInvokeStub {
            if (DesignAgentInvokeConfiguration::isForwardingEnabled()) {
                return $app->make(HttpDesignInvokeStub::class);
            }

            return $app->make(UnknownDesignInvokeStub::class);
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ResetPassword::createUrlUsing(function (object $notifiable, string $token): string {
            $frontend = rtrim((string) config('app.frontend_url'), '/');

            return $frontend.'/reset-password?'.http_build_query([
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ]);
        });
    }
}
