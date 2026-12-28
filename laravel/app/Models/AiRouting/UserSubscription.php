<?php
// pragma: allowlist secret

namespace App\Models\AiRouting;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserSubscription extends Model
{
    protected $table = 'user_subscriptions';

    protected $fillable = [
        'user_id',
        'plan_id',
        'status',
        'billing_cycle_start',
        'billing_cycle_end',
        'external_sub_id',
    ];

    protected function casts(): array
    {
        return [
            'billing_cycle_start' => 'immutable_datetime',
            'billing_cycle_end' => 'immutable_datetime',
        ];
    }

    /**
     * @return BelongsTo<AiPlan, $this>
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(AiPlan::class, 'plan_id');
    }
}
