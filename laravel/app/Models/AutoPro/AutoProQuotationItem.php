<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AutoProQuotationItem extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'autopro_quotation_items';

    protected $fillable = [
        'quotation_id',
        'item_type',
        'part_code',
        'label',
        'qty',
        'unit_price_sen',
        'line_total_sen',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'integer',
            'unit_price_sen' => 'integer',
            'line_total_sen' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    public function quotation(): BelongsTo
    {
        return $this->belongsTo(AutoProQuotation::class, 'quotation_id');
    }
}
