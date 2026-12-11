<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Identity auth: emails are compared case-sensitively in PostgreSQL unless normalized.
     *
     * Read-only preflight (run on hub Postgres before migrate; do not auto-merge duplicates):
     *
     *   SELECT LOWER(TRIM(email)) AS normalized_email, COUNT(*)
     *   FROM users
     *   GROUP BY 1
     *   HAVING COUNT(*) > 1;
     *
     *   SELECT LOWER(TRIM(email)) AS normalized_email, COUNT(*)
     *   FROM password_reset_tokens
     *   GROUP BY 1
     *   HAVING COUNT(*) > 1;
     */
    public function up(): void
    {
        foreach (DB::table('users')->select(['id', 'email'])->lazyById() as $row) {
            $normalized = strtolower(trim((string) $row->email));
            if ($normalized !== $row->email) {
                DB::table('users')->where('id', $row->id)->update(['email' => $normalized]);
            }
        }

        if (! DB::getSchemaBuilder()->hasTable('password_reset_tokens')) {
            return;
        }

        foreach (DB::table('password_reset_tokens')->select(['email'])->orderBy('email')->lazy() as $row) {
            $normalized = strtolower(trim((string) $row->email));
            if ($normalized !== $row->email) {
                DB::table('password_reset_tokens')->where('email', $row->email)->update(['email' => $normalized]);
            }
        }
    }

    public function down(): void
    {
        // Original mixed-case values cannot be restored.
    }
};