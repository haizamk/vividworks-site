<?php

namespace App\Models\ServisLoka;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ServisLokaQuote extends Model
{
    use HasUuids;

    protected $table = 'servisloka_quotes';

    protected $fillable = [
        'booking_id',
        'status',
        'total_sen',
        'owner_note',
        'customer_note',
        'sent_at',
        'decided_at',
    ];

    protected function casts(): array
    {
        return [
            'total_sen' => 'integer',
            'sent_at' => 'datetime',
            'decided_at' => 'datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(ServisLokaBooking::class, 'booking_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(ServisLokaQuoteItem::class, 'quote_id')->orderBy('sort_order');
    }
}
