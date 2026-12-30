<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AutoProNotificationLog extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'autopro_notification_logs';

    protected $fillable = [
        'workshop_id',
        'job_id',
        'channel',
        'event_type',
        'recipient',
        'status',
        'message_preview',
        'provider_message_id',
        'error_message',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function workshop(): BelongsTo
    {
        return $this->belongsTo(AutoProWorkshop::class, 'workshop_id');
    }

    public function job(): BelongsTo
    {
        return $this->belongsTo(AutoProJob::class, 'job_id');
    }
}
