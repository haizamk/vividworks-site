<?php

namespace App\Support\DesignAgent;

/**
 * Technical delivery class for one mock invoke.
 * These names are delivery results. They are not a retry policy.
 */
class InvokeClassification
{
    public const ACCEPTED_202 = 'accepted_202';

    public const REJECTED_400 = 'rejected_400';

    public const REJECTED_OTHER = 'rejected_other';

    public const CONFIRMED_NOT_SENT = 'confirmed_not_sent';

    public const UNKNOWN = 'unknown';

    public const SYNC_COMPLETED = 'sync_completed';

    /**
     * @param  array<string, mixed>|null  $details
     */
    public function __construct(
        public string $name,
        public ?int $httpStatus = null,
        public ?string $jobId = null,
        public ?string $errorCode = null,
        public ?string $message = null,
        public ?array $details = null,
        public bool $positiveProofNotSent = false,
        public ?DesignAgentSyncSuccess $syncSuccess = null,
        public ?string $syncPayloadHash = null,
    ) {}

    public static function unknown(?int $httpStatus = null): self
    {
        return new self(self::UNKNOWN, $httpStatus);
    }

    public static function syncCompleted(DesignAgentSyncSuccess $success, string $payloadHash): self
    {
        return new self(self::SYNC_COMPLETED, 200, null, null, null, null, false, $success, $payloadHash);
    }

    public static function accepted202(string $jobId): self
    {
        return new self(self::ACCEPTED_202, 202, $jobId);
    }

    /**
     * @param  array<string, mixed>|null  $details
     */
    public static function rejected400(?string $message = null, ?array $details = null): self
    {
        return new self(self::REJECTED_400, 400, null, 'invalid_input', $message, $details);
    }

    public static function rejectedOther(int $httpStatus): self
    {
        return new self(self::REJECTED_OTHER, $httpStatus);
    }

    public static function confirmedNotSent(): self
    {
        return new self(self::CONFIRMED_NOT_SENT, null, null, null, null, null, true);
    }
}
