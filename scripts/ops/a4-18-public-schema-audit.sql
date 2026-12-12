-- A4.18 — Public schema object audit (same scope as A4.16).
-- Run against Supabase Production via psql or SQL editor after migrate.

SELECT
  'A4.18_PUBLIC_SCHEMA_OBJECT_AUDIT' AS step,
  current_user AS session_user,
  COUNT(*)::int AS object_count
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p', 'v', 'm', 'f');

SELECT migration, batch
FROM migrations
ORDER BY batch, migration;