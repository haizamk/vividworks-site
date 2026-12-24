<?php

namespace App\Models;

use App\Casts\JsonValueCast;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SiteRelease extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'site_releases';

    protected $dateFormat = 'Y-m-d H:i:s.u';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'tenant_id',
        'project_id',
        'generation_id',
        'output_sha256',
        'manifest',
        'storage_prefix',
        'total_bytes',
        'created_by_user_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'manifest' => JsonValueCast::class,
            'total_bytes' => 'integer',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}