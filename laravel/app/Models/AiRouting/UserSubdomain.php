<?php
// pragma: allowlist secret

namespace App\Models\AiRouting;

use Illuminate\Database\Eloquent\Model;

class UserSubdomain extends Model
{
    protected $table = 'subdomains';

    protected $fillable = [
        'user_id',
        'website_id',
        'subdomain',
        'status',
    ];
}
