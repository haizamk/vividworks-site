<?php
// pragma: allowlist secret

namespace App\Models;

use App\Notifications\GosmeResetPasswordNotification;
use App\Notifications\GosmeVerifyEmailNotification;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Support\Str;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasUuids, Notifiable;

    public $incrementing = false;

    protected $keyType = 'string';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * @return HasOne<PlatformStaff, $this>
     */
    public function platformStaff(): HasOne
    {
        return $this->hasOne(PlatformStaff::class);
    }

    /**
     * @return HasMany<PlatformAuditEvent, $this>
     */
    public function platformAuditEvents(): HasMany
    {
        return $this->hasMany(PlatformAuditEvent::class, 'actor_user_id');
    }

    /**
     * @return HasMany<TenantMembership, $this>
     */
    public function tenantMemberships(): HasMany
    {
        return $this->hasMany(TenantMembership::class);
    }

    public static function normalizeEmail(string $email): string
    {
        return Str::lower(trim($email));
    }

    public static function findByEmail(string $email): ?self
    {
        $normalized = self::normalizeEmail($email);

        return self::query()
            ->whereRaw('LOWER(email) = ?', [$normalized])
            ->first();
    }

    public function sendEmailVerificationNotification(): void
    {
        $this->notify(new GosmeVerifyEmailNotification());
    }

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new GosmeResetPasswordNotification($token));
    }

    /**
     * @return Attribute<string, string>
     */
    protected function email(): Attribute
    {
        return Attribute::make(
            set: fn (string $value): string => self::normalizeEmail($value),
        );
    }
}