<?php

namespace App\Models;

use App\Support\SitePublish\Cloudflare\SitePublishKvIndex;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SitePublication extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'site_publications';

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected static function booted(): void
    {
        static::deleting(static function (SitePublication $publication): void {
            app(SitePublishKvIndex::class)->removeIfEnabled($publication);
        });
    }

    /**
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'tenant_id',
        'project_id',
        'slug',
        'parent_host',
        'active_release_id',
        'created_by_user_id',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function activeRelease(): BelongsTo
    {
        return $this->belongsTo(SiteRelease::class, 'active_release_id');
    }

    public function publicBaseUrl(): string
    {
        return 'https://'.$this->slug.'.'.$this->parent_host;
    }
}