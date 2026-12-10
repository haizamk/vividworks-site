<?php

namespace App\Support\ProjectProfile;

class ProjectProfileRules
{
    public const EMAIL_PATTERN = '/^[^\s@]+@[^\s@]+\.[^\s@]+$/';

    /**
     * @param  array<string, mixed>  $draft
     * @return array<string, mixed>
     */
    public static function normalize(array $draft): array
    {
        return [
            'business_name' => self::nullableTrimmedString($draft['business_name'] ?? null),
            'primary_whatsapp' => self::nullableTrimmedString($draft['primary_whatsapp'] ?? null),
            'primary_email' => self::nullableTrimmedString($draft['primary_email'] ?? null),
            'primary_phone' => self::nullableTrimmedString($draft['primary_phone'] ?? null),
            'business_address' => self::nullableTrimmedString($draft['business_address'] ?? null),
        ];
    }

    /**
     * @param  array<string, mixed>  $profile
     * @return array<string, string>
     */
    public static function validate(array $profile): array
    {
        $errors = [];

        $businessName = $profile['business_name'] ?? null;
        if ($businessName !== null && mb_strlen($businessName) > 120) {
            $errors['business_name'] = 'business_name must be at most 120 characters.';
        }

        foreach (['primary_whatsapp' => 32, 'primary_phone' => 32] as $field => $max) {
            $value = $profile[$field] ?? null;
            if ($value !== null && mb_strlen($value) > $max) {
                $errors[$field] = "{$field} must be at most {$max} characters.";
            }
        }

        $email = $profile['primary_email'] ?? null;
        if ($email !== null) {
            if (mb_strlen($email) > 255) {
                $errors['primary_email'] = 'primary_email must be at most 255 characters.';
            } elseif (preg_match(self::EMAIL_PATTERN, $email) !== 1) {
                $errors['primary_email'] = 'primary_email must be a valid email address.';
            }
        }

        $address = $profile['business_address'] ?? null;
        if ($address !== null && mb_strlen($address) > 4000) {
            $errors['business_address'] = 'business_address must be at most 4000 characters.';
        }

        return $errors;
    }

    private static function nullableTrimmedString(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        if (! is_string($value)) {
            return null;
        }
        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }
}