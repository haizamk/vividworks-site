<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProQuotation extends Model
{
    use HasUuids;

    protected $table = 'autopro_quotations';

    protected $fillable = [
        'job_id',
        'version_no',
        'status',
        'valid_until',
        'total_sen',
        'workshop_note',
        'customer_note',
        'sent_at',
        'decided_at',
        'decided_via',
    ];

    protected function casts(): array
    {
        return [
            'version_no' => 'integer',
            'valid_until' => 'date:Y-m-d',
            'total_sen' => 'integer',
            'sent_at' => 'datetime',
            'decided_at' => 'datetime',
        ];
    }

    public function job(): BelongsTo
    {
        return $this->belongsTo(AutoProJob::class, 'job_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(AutoProQuotationItem::class, 'quotation_id')->orderBy('sort_order');
    }
}
