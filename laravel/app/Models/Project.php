<?php

namespace App\Models;

use App\Support\SitePublish\Cloudflare\SitePublishKvIndex;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Project extends Model
{
    use HasUuids;
    use SoftDeletes;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::deleting(static function (Project $project): void {
            $kv = app(SitePublishKvIndex::class);
            SitePublication::query()
                ->where('project_id', $project->project_id)
                ->get()
                ->each(static fn (SitePublication $pub): bool => $kv->removeIfEnabled($pub));
        });
    }

    /**
     * @var list<string>
     */
    protected $fillable = [
        'tenant_id',
        'project_id',
        'public_id',
        'display_name',
        'selected_template_id',
        'creation_request_id',
        'created_by_user_id',
    ];

    /**
     * @return BelongsTo<Tenant, $this>
     */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    /**
     * @return HasOne<ProjectProfile, $this>
     */
    public function profile(): HasOne
    {
        return $this->hasOne(ProjectProfile::class);
    }
}