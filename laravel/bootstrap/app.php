<?php
// pragma: allowlist secret

use App\Http\Middleware\NormalizeIdentityEmail;
use App\Http\Middleware\RejectOversizedJson;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Routing\Exceptions\InvalidSignatureException;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        commands: __DIR__.'/../routes/console.php',
        health: null,
        using: function (): void {
            $publishParent = (string) config('site-publishing.parent_host');
            $publishMiddleware = app()->environment('testing') ? [] : ['throttle:240,1'];
            Route::domain('{publishSlug}.'.$publishParent)
                ->middleware($publishMiddleware)
                ->where(['publishSlug' => '[a-z0-9](?:[a-z0-9-]*[a-z0-9])?'])
                ->group(base_path('routes/site-publish.php'));

            Route::middleware('web')
                ->group(base_path('routes/web.php'));

            Route::middleware('api')
                ->prefix('api')
                ->group(base_path('routes/api.php'));

            Route::middleware('api')
                ->prefix('api')
                ->group(base_path('routes/platform-admin.php')); // pragma: allowlist secret
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->throttleApi(null);
        $middleware->trustProxies(
            at: \App\Support\TrustedProxyConfig::resolve(env('TRUSTED_PROXIES')),
            headers: Request::HEADER_X_FORWARDED_FOR
                | Request::HEADER_X_FORWARDED_HOST
                | Request::HEADER_X_FORWARDED_PORT
                | Request::HEADER_X_FORWARDED_PROTO,
        );
        $middleware->prependToGroup('api', RejectOversizedJson::class);
        // API-first app: never redirect unauthenticated clients to a web login route.
        $middleware->redirectGuestsTo(static fn (): ?string => null);
        $middleware->alias([
            'verified' => \App\Http\Middleware\EnsureApiEmailIsVerified::class,
            'identity.email' => NormalizeIdentityEmail::class,
            'platform.staff' => \App\Http\Middleware\EnsurePlatformStaff::class,
            'platform.permission' => \App\Http\Middleware\EnsurePlatformPermission::class,
            'platform.admin.enabled' => \App\Http\Middleware\EnsurePlatformAdminEnabled::class, // pragma: allowlist secret
            'account.active' => \App\Http\Middleware\RejectSuspendedAccount::class,
            'tenant.operational' => \App\Http\Middleware\EnsureTenantOperational::class,
            'vividai.hmac' => \App\Http\Middleware\VerifyVividAiHmacSignature::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => ($request->is('api/*') && ! $request->is('api/email/verify/*')) || $request->expectsJson(),
        );

        $exceptions->render(function (InvalidSignatureException $exception, Request $request) {
            if ($request->is('api/email/verify/*') && ! $request->expectsJson()) {
                return response()->view('auth.email-verified', [
                    'title' => 'Pautan Tidak Sah',
                    'eyebrow' => 'Pengesahan Gagal',
                    'heading' => 'Pautan pengesahan tidak sah atau tamat tempoh',
                    'message' => 'Pautan pengesahan ini tidak sah atau telah tamat tempoh. Sila log masuk untuk menghantar semula e-mel pengesahan.',
                    'email' => null,
                    'isError' => true,
                ], 403);
            }
        });

        $exceptions->render(function (NotFoundHttpException|MethodNotAllowedHttpException $exception, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'message' => 'Tidak dijumpai.',
                ], 404);
            }
        });
    })->create();
