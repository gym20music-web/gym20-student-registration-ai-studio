# GYM20 Supabase configuration snapshot — 2026-12-02

This branch stores a point-in-time code/configuration reference for the active Supabase project `ubrafxjpnqtjnjdaskba`.

## Included
- `Database.types.ts`: generated TypeScript database schema types for `gym20` and `public`.
- `schema-inventory.json`: captured columns, constraints, RLS policies, function definitions, and triggers (no row data).
- `migrations.json`: the 20 migration versions applied to the active project.
- `extensions.json`: installed PostgreSQL extensions.
- `site-settings-structure.json`: keys and shape of the two settings records, with values intentionally omitted.
- `functions/<slug>/`: deployed Edge Function source files captured from Supabase on 2026-12-02, with deployment version/hash recorded in each function's README.

## Not included
- Database data (student/test records intentionally excluded).
- Supabase Auth users, provider settings, project secrets, environment variable values, Vault secret values, Storage object bytes, or dashboard-only settings.
- This is not a full `pg_dump` and cannot by itself recreate every database object. Existing migration files remain the primary DDL history.

## Safety
- No production database write, migration, Edge Function deployment, or project setting change was performed while creating this snapshot.
- Secret values are intentionally not exported.
