<?php

namespace App\Support\SitePublish\Cloudflare;

final class CloudflarePublishDeliveryConfig
{
    public static function enabled(): bool
    {
        return (bool) config('site-publishing.r2.enabled', false);
    }

    public static function accountId(): ?string
    {
        $id = config('site-publishing.r2.account_id');

        return is_string($id) && $id !== '' ? $id : null;
    }

    public static function apiToken(): ?string
    {
        $token = config('site-publishing.r2.api_token');

        return is_string($token) && $token !== '' ? $token : null;
    }

    public static function bucket(): string
    {
        return (string) config('site-publishing.r2.bucket', 'vividworks-site-releases-staging');
    }

    public static function kvNamespaceId(): ?string
    {
        $id = config('site-publishing.kv.namespace_id');

        return is_string($id) && $id !== '' ? $id : null;
    }

    public static function configured(): bool
    {
        return self::enabled()
            && self::accountId() !== null
            && self::apiToken() !== null
            && self::kvNamespaceId() !== null;
    }
}