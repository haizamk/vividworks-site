<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AutoProCustomer extends Model
{
    use HasUuids;

    protected $table = 'autopro_customers';

    protected $fillable = [
        'workshop_id',
        'name',
        'phone',
        'phone_normalized',
        'email',
        'notes',
    ];

    public function workshop(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkshop::class, 'workshop_id');
    }

    public function vehicles(): HasMany
    {
        return $this->hasMany(AutoProVehicle::class, 'customer_id');
    }

    public function jobs(): HasMany
    {
        return $this->hasMany(AutoProJob::class, 'customer_id');
    }
}
