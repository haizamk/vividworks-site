<?php
// pragma: allowlist secret

namespace App\Services\AiRouting;

use App\Models\AiRouting\UserSubdomain;
use App\Models\User;
use Illuminate\Validation\ValidationException;

final class SubdomainValidator
{
    public function __construct(
        private AiQuotaLedgerService $quotaService,
    ) {}

    /**
     * @return array{valid: bool, subdomain: string, errors: list<string>}
     */
    public function check(User $user, string $rawSubdomain): array
    {
        $subdomain = strtolower(trim($rawSubdomain));
        $errors = [];

        if ($subdomain === '' || strlen($subdomain) < 3 || strlen($subdomain) > 63) {
            $errors[] = 'Subdomain mestilah antara 3 hingga 63 aksara.';
        } elseif (! preg_match('/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/', $subdomain)) {
            $errors[] = 'Subdomain hanya membenarkan huruf kecil, nombor dan sempang.';
        }

        if (str_starts_with($subdomain, 'xn--')) {
            $errors[] = 'Subdomain punycode (xn--) tidak dibenarkan.';
        }

        /** @var list<string> $reserved */
        $reserved = config('site-publishing.reserved_slugs', []);
        if (in_array($subdomain, $reserved, true)) {
            $errors[] = 'Subdomain ini dikhaskan oleh sistem.';
        }

        if ($errors === [] && UserSubdomain::query()->where('subdomain', $subdomain)->exists()) {
            $errors[] = 'Subdomain ini telah digunakan oleh pelanggan lain.';
        }

        if ($errors === []) {
            ['plan' => $plan] = $this->quotaService->resolveActivePlanAndSubscription($user);
            $activeCount = UserSubdomain::query()
                ->where('user_id', $user->getKey())
                ->where('status', 'active')
                ->count();
            if ($activeCount >= $plan->max_subdomains) {
                $errors[] = "Had maksimum subdomain bagi pelan {$plan->name} ({$plan->max_subdomains}) telah dicapai.";
            }
        }

        return [
            'valid' => $errors === [],
            'subdomain' => $subdomain,
            'errors' => $errors,
        ];
    }

    /**
     * @throws ValidationException
     */
    public function validateOrFail(User $user, string $rawSubdomain): string
    {
        $result = $this->check($user, $rawSubdomain);
        if (! $result['valid']) {
            throw ValidationException::withMessages([
                'subdomain' => $result['errors'],
            ]);
        }

        return $result['subdomain'];
    }
}
