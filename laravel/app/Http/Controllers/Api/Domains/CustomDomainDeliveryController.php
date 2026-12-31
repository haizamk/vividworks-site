<?php

namespace App\Http\Controllers\Api\Domains;

use App\Http\Controllers\Controller;
use App\Models\SitePublication;
use App\Models\TenantCustomDomain;
use App\Support\SiteRender\SiteReleaseFileResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class CustomDomainDeliveryController extends Controller
{
    public function caddyAsk(Request $request): Response
    {
        $raw = strtolower(trim((string) $request->query('domain', '')));
        $raw = rtrim($raw, '.');
        if ($raw === '') {
            return response('missing domain', 400);
        }

        $candidates = [$raw];
        if (str_starts_with($raw, 'www.')) {
            $candidates[] = substr($raw, 4);
        }

        $allowed = TenantCustomDomain::query()
            ->whereIn('domain', $candidates)
            ->where('status', 'active')
            ->exists();

        return $allowed
            ? response('ok', 200)
            : response('not allowed', 404);
    }

    public function serve(Request $request, ?string $path = null): Response
    {
        $rawHost = (string) ($request->header('X-Gosme-Custom-Host') ?: $request->getHost());
        $host = strtolower(trim(explode(':', $rawHost, 2)[0], " .\t\n\r\0\x0B"));

        if ($host === '') {
            return response('Host tidak sah.', 404);
        }

        $candidates = [$host];
        if (str_starts_with($host, 'www.')) {
            $candidates[] = substr($host, 4);
        }

        $record = TenantCustomDomain::query()
            ->whereIn('domain', $candidates)
            ->where('status', 'active')
            ->first();

        if ($record === null) {
            return response(
                '<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Domain Belum Aktif</title><style>body{font-family:system-ui,-apple-system,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f8fafc;color:#0f172a;text-align:center;padding:24px}.card{max-width:460px;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;box-shadow:0 8px 24px rgba(15,23,42,.06)}h1{font-size:20px;margin:0 0 8px}p{font-size:14px;color:#475569;line-height:1.6;margin:0}</style></head><body><div class="card"><h1>Domain Belum Diaktifkan</h1><p>Domain ini belum selesai disahkan dalam GOSME Studio atau telah dinyahaktifkan.</p></div></body></html>',
                404,
                ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'no-store'],
            );
        }

        $pub = SitePublication::query()
            ->with('activeRelease')
            ->where('project_id', $record->project_id)
            ->first();

        if ($pub === null || $pub->active_release_id === null || $pub->activeRelease === null) {
            return response(
                '<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Laman Belum Diterbitkan</title><style>body{font-family:system-ui,-apple-system,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f8fafc;color:#0f172a;text-align:center;padding:24px}.card{max-width:460px;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;box-shadow:0 8px 24px rgba(15,23,42,.06)}h1{font-size:20px;margin:0 0 8px}p{font-size:14px;color:#475569;line-height:1.6;margin:0}</style></head><body><div class="card"><h1>Laman Belum Diterbitkan</h1><p>Domain anda sudah aktif! Sila terbitkan laman web projek ini di GOSME Studio untuk memaparkan kandungan.</p></div></body></html>',
                404,
                ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'no-store'],
            );
        }

        $cleanPath = ltrim((string) ($path ?? ''), '/');
        if (str_contains($cleanPath, '..')) {
            return response('Laluan tidak sah.', 404);
        }

        $relative = SiteReleaseFileResponse::mapPublicPath($cleanPath);

        try {
            return SiteReleaseFileResponse::respond($pub->activeRelease->storage_prefix, $relative);
        } catch (Throwable) {
            // Fall through to proxy from live published R2 edge subdomain.
        }

        $upstreamUrl = rtrim($pub->publicBaseUrl(), '/').($cleanPath !== '' ? '/'.$cleanPath : '/');
        try {
            $upstream = Http::timeout(15)
                ->withHeaders(['Accept' => $request->header('Accept', '*/*')])
                ->get($upstreamUrl);

            if ($upstream->successful() || $upstream->status() === 404) {
                $contentType = (string) ($upstream->header('Content-Type') ?: 'text/html; charset=UTF-8');
                $cacheControl = (string) ($upstream->header('Cache-Control') ?: 'public, max-age=0, must-revalidate');

                return response($upstream->body(), $upstream->status(), [
                    'Content-Type' => $contentType,
                    'Cache-Control' => $cacheControl,
                    'X-Content-Type-Options' => 'nosniff',
                ]);
            }
        } catch (Throwable) {
            // Fall through to 502 below.
        }

        return response('Gagal memuatkan kandungan laman.', 502);
    }
}
