<?php

namespace App\Support\Identity;

use App\Models\Tenant;
use Illuminate\Support\Str;

final class ProjectIdGenerator
{
    public function generate(Tenant $tenant): string
    {
        $slugPart = Str::of($tenant->slug)->replaceMatches('/[^a-z0-9]/', '')->lower()->substr(0, 8);
        if ($slugPart->isEmpty()) {
            $slugPart = Str::of(str_replace('-', '', $tenant->id))->lower()->substr(0, 8);
        }
        $ulid = strtolower((string) Str::ulid());
        $value = "vw_{$slugPart}_{$ulid}";

        return Str::limit($value, 64, '');
    }
}