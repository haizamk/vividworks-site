<?php

namespace App\Models\AutoPro;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AutoProJobStatusLog extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $table = 'autopro_job_status_logs';

    protected $fillable = [
        'job_id',
        'from_status',
        'to_status',
        'is_public',
        'actor_type',
        'actor_name',
        'note',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'is_public' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function job(): BelongsTo
    {
        return $this->belongsTo(AutoProJob::class, 'job_id');
    }
}
