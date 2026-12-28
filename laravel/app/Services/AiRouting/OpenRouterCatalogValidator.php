<?php
// pragma: allowlist secret

namespace App\Services\AiRouting;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

final class OpenRouterCatalogValidator
{
    public const CACHE_KEY = 'ai_routing.openrouter_models_catalog';

    /**
     * @return list<string>
     */
    public function fetchCanonicalModelIds(bool $forceRefresh = false): array
    {
        if ($forceRefresh) {
            Cache::forget(self::CACHE_KEY);
        }

        $ttl = max(30, (int) config('ai-routing.openrouter_cache_ttl_seconds', 300));

        /** @var list<string> $models */
        $models = Cache::remember(self::CACHE_KEY, $ttl, function (): array {
            $url = (string) config('ai-routing.openrouter_models_url', 'https://openrouter.ai/api/v1/models');
            $apiKey = (string) config('ai-routing.openrouter_api_key', '');

            $request = Http::timeout(10)->acceptJson();
            if ($apiKey !== '') {
                $request = $request->withToken($apiKey);
            }

            $response = $request->get($url);
            if (! $response->successful()) {
                throw ValidationException::withMessages([
                    'models' => ['Gagal memuatkan katalog model OpenRouter untuk pengesahan.'],
                ]);
            }

            $data = $response->json('data');
            if (! is_array($data)) {
                throw ValidationException::withMessages([
                    'models' => ['Format katalog model OpenRouter tidak sah.'],
                ]);
            }

            $ids = [];
            foreach ($data as $item) {
                if (is_array($item) && is_string($item['id'] ?? null) && $item['id'] !== '') {
                    $ids[] = strtolower(trim($item['id']));
                }
            }

            return array_values(array_unique($ids));
        });

        return $models;
    }

    public function stripVariantSuffix(string $modelId): string
    {
        $normalized = strtolower(trim($modelId));

        return (string) preg_replace('/:(floor|nitro|online|exacto|free)$/', '', $normalized);
    }

    /**
     * @throws ValidationException
     */
    public function validateModels(string $primaryModelId, string $backupModelId, int $primaryTimeoutMs, int $backupTimeoutMs): void
    {
        if ($primaryTimeoutMs < 5000 || $primaryTimeoutMs > 300000) {
            throw ValidationException::withMessages([
                'primary_timeout_ms' => ['Timeout model utama mestilah antara 5000 hingga 300000 ms.'],
            ]);
        }

        if ($backupTimeoutMs < 5000 || $backupTimeoutMs > 300000) {
            throw ValidationException::withMessages([
                'backup_timeout_ms' => ['Timeout model sandaran mestilah antara 5000 hingga 300000 ms.'],
            ]);
        }

        $catalog = $this->fetchCanonicalModelIds();

        $primaryCanonical = $this->stripVariantSuffix($primaryModelId);
        if (! in_array($primaryCanonical, $catalog, true)) {
            throw ValidationException::withMessages([
                'primary_model_id' => ["Model '{$primaryModelId}' tiada dalam katalog OpenRouter."],
            ]);
        }

        $backupCanonical = $this->stripVariantSuffix($backupModelId);
        if (! in_array($backupCanonical, $catalog, true)) {
            throw ValidationException::withMessages([
                'backup_model_id' => ["Model sandaran '{$backupModelId}' tiada dalam katalog OpenRouter."],
            ]);
        }
    }
}
