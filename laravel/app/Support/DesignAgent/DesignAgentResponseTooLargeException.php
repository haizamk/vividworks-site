<?php

namespace App\Support\DesignAgent;

use RuntimeException;

/**
 * The Design Agent HTTP body exceeded the configured synchronous invoke limit.
 */
final class DesignAgentResponseTooLargeException extends RuntimeException
{
    public function __construct()
    {
        parent::__construct('Design Agent response exceeded the configured size limit.');
    }
}