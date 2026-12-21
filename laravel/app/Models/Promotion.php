<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class Promotion extends Model
{
    use HasUuids;

    protected $table = 'promotions';

    protected $fillable = [
        'code',
        'label',
        'description',
        'discount_type',
        'discount_value',
        'currency',
        'plan_code',
        'max_redemptions',
        'redemptions_count',
        'starts_at',
        'ends_at',
        'is_active',
        'show_on_frontpage',
        'created_by',
    ];

    protected $casts = [
        'discount_value' => 'float',
        'max_redemptions' => 'integer',
        'redemptions_count' => 'integer',
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'is_active' => 'boolean',
        'show_on_frontpage' => 'boolean',
    ];
}
