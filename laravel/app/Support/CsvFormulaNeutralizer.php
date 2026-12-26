<?php

namespace App\Support;

/**
 * Neutralize spreadsheet formula prefixes in user-controlled CSV cells (K4-F1).
 */
final class CsvFormulaNeutralizer
{
    public static function neutralize(mixed $value): string
    {
        if ($value === null) {
            return '';
        }

        $str = (string) $value;
        if ($str === '') {
            return '';
        }

        if (preg_match('/^(?:[\t\r]| *[=+\-@])/', $str) === 1) {
            return "'".$str;
        }

        return $str;
    }
}
