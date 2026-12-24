<?php

namespace App\Models;

use App\Support\SitePublish\Cloudflare\SitePublishKvIndex;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tenant extends Model
{
    use HasUuids;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::deleting(static function (Tenant $tenant): void {
            $kv = app(SitePublishKvIndex::class);
            SitePublication::query()
                ->where('tenant_id', $tenant->id)
                ->get()
                ->each(static fn (SitePublication $pub): bool => $kv->removeIfEnabled($pub));
        });
    }

    /**
     * @var list<string>
     */
    protected $fillable = [
        'slug',
        'name',
        'status',
    ];

    /**
     * @return HasMany<TenantMembership, $this>
     */
    public function memberships(): HasMany
    {
        return $this->hasMany(TenantMembership::class);
    }

    /**
     * @return HasMany<Subscription, $this>
     */
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    /**
     * @return HasMany<Project, $this>
     */
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }
}