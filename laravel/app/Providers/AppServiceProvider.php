<?php
// pragma: allowlist secret

namespace App\Providers;

use App\Contracts\Billing\PaymentProviderInterface;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuditRepository;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformCustomerUserService;
use App\Services\Platform\PlatformProjectAdminService; // pragma: allowlist secret
use App\Services\Platform\PlatformStaffService;
use App\Services\Platform\PlatformStaffTokenService;
use App\Services\Platform\PlatformTenantAdminService; // pragma: allowlist secret
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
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
        $this->app->singleton(PlatformAuthorizer::class);
        $this->app->singleton(PlatformAuditRepository::class);
        $this->app->singleton(PlatformAuditRecorder::class);
        $this->app->singleton(PlatformStaffService::class);
        $this->app->singleton(PlatformStaffTokenService::class);
        $this->app->singleton(PlatformCustomerUserService::class);
        $this->app->singleton(PlatformTenantAdminService::class); // pragma: allowlist secret
        $this->app->singleton(PlatformProjectAdminService::class); // pragma: allowlist secret
        $this->app->singleton(\App\Services\Platform\PlatformPaymentTransactionQuery::class);

        $this->app->singleton(\App\Services\DatabaseHosting\FakeClusterDriver::class);
        $this->app->bind(\App\Services\DatabaseHosting\DatabaseClusterDriver::class, function ($app): \App\Services\DatabaseHosting\DatabaseClusterDriver {
            return match ((string) config('database-hosting.driver', 'pgsql')) {
                'fake' => $app->make(\App\Services\DatabaseHosting\FakeClusterDriver::class),
                default => $app->make(\App\Services\DatabaseHosting\PostgresClusterDriver::class),
            };
        });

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
        RateLimiter::for('platform-admin-login', function (Request $request) { // pragma: allowlist secret
            if (app()->environment('testing') && ! config('platform.enforce_rate_limits_in_testing', false)) {
                return Limit::none();
            }

            $perMinute = (int) config('platform.login_requests_per_minute', 6);
            if ($perMinute <= 0) {
                return Limit::none();
            }

            return Limit::perMinute($perMinute)->by('platform-login:'.$request->ip());
        });

        RateLimiter::for('platform-admin', function (Request $request) { // pragma: allowlist secret
            if (app()->environment('testing') && ! config('platform.enforce_rate_limits_in_testing', false)) {
                return Limit::none();
            }

            $perMinute = (int) config('platform.api_requests_per_minute', 60);
            if ($perMinute <= 0) {
                return Limit::none();
            }

            $userId = $request->user()?->getKey();
            $key = is_string($userId) && $userId !== ''
                ? 'platform-api-user:'.$userId
                : 'platform-api-ip:'.$request->ip();

            return Limit::perMinute($perMinute)->by($key);
        });

        ResetPassword::createUrlUsing(function (object $notifiable, string $token): string {
            $frontend = rtrim((string) config('app.frontend_url'), '/');

            return $frontend.'/reset-password?'.http_build_query([
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ]);
        });
    }
}
