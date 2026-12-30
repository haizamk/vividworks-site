<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServisLokaQuoteItem extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'servisloka_quote_items';

    protected $fillable = [
        'quote_id',
        'item_type',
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

    public function quote(): BelongsTo
    {
        return $this->belongsTo(ServisLokaQuote::class, 'quote_id');
    }
}
