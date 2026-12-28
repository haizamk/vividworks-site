<?php
// pragma: allowlist secret

namespace App\Models\AiRouting;

use Illuminate\Database\Eloquent\Model;

class GeneratedImage extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'generated_images';

    protected $fillable = [
        'user_id',
        'website_id',
        'job_id',
        'asset_id',
        'storage_key',
        'public_url',
        'prompt_en',
        'alt_text',
        'aspect_ratio',
        'mime_type',
        'size_bytes',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
            'created_at' => 'immutable_datetime',
        ];
    }
}
