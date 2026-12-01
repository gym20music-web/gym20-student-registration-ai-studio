# AGENTS.md — GYM20 repository guidance

## Safety and change boundaries
- Treat `main` as production-bound. Do all investigation and proposed edits on a dedicated branch; the audit branch for this work is `chore/prompt-friendly-audit`.
- The protected code baseline is `backup/gym20-baseline-2026-12-01`, pointing to commit `2234beb1d3cea002d418eb58bf80ba4de1af955a`. Do not move or rewrite this branch.
- Never merge, push changes to `main`, deploy GitHub Pages, run a Supabase migration, deploy an Edge Function, change DNS, or alter secrets without explicit user approval for that specific action.
- A Git branch snapshot is not a backup of Supabase data, Auth settings, Edge Function secrets, DNS, or GitHub Pages configuration.
- Never place service-role keys, Supabase Secret keys, VAPID private keys, bot tokens, or other secrets in browser code, repository files, logs, or documentation. Browser code may use only the public Publishable key.
- Before a data/schema change, inspect the live migration history and current schema. Never infer production schema solely from migration files.

## Project shape
- This is a static HTML/CSS/JavaScript repository; no `package.json` or root `README.md` was present at the audit baseline.
- Main public entry: `index.html`.
- Student-facing entry: `student.html`, with `student-view.js`.
- Student short links use `/s/<12-hex-code>`; `404.html` redirects them to `student.html?c=<code>`.
- Push service worker: `sw.js`.
- The public home page loads classic scripts in explicit `defer` order. Preserve this order and the matching cache-busting query strings unless all callers and workflows are updated together.

## Admin architecture
- The public home page contains an admin modal. Its primary logic is in `assets/gym20-script-01.js`; it lazy-loads the root `student-terms.js`, `student-exercises.js`, and optional `student-push-admin.js`.
- `student-terms.js` relies on shared global bindings such as `gym20OwnerAuthorized` and `gym20AdminClient`. Preserve the load order and event contracts.
- `student-exercises.js` communicates with the term workspace through events including `gym20:student-selected`, `gym20:student-term-selected`, `gym20:students-loaded`, and `gym20:exercise-tab-opened`.
- `admin.html` is a second, standalone admin interface. It loads `admin-panel.js`, root `student-terms.js`, `student-push-admin.js`, and `student-exercises.js` directly. Do not assume it is identical to the modal admin interface.
- The root `student-terms.js` is the canonical file loaded by both checked admin entry paths. Git history shows the embedded admin briefly switched to `/assets/student-terms.js` on 2026-11-21, then returned to the root file by 2026-11-25/26. The asset copy is a stale divergent duplicate with no current runtime reference found in the inspected entry points. The root file publishes `window.gym20SelectedStudentContext` and the student/term selection events used by the exercise module; the asset copy does not contain the same integration contract. Do not delete it or copy over the root file without a separate reviewed cleanup plan.

## Supabase and data safety
- Live project audited: `gym20-recovery`, ref `ubrafxjpnqtjnjdaskba`, region `eu-west-2`.
- Application tables are in schema `gym20`; the inspected tables had RLS enabled. Keep application access in that schema unless a reviewed migration establishes otherwise.
- Current migration history ends at `20261122003826_group_exercises` in the live project.
- Deployed Edge Functions include `student-push`, `student-push-admin`, and `student-push-cron`; their deployed versions must be checked against repository source before deployment.
- Edge Functions use server-side credentials. Do not move service-role access into frontend JavaScript.
- Public student pages use public RPCs and the `student-push` Edge Function; keep public-link authorization and server-side validation intact.

## UI and product constraints
- Preserve the Premium Dark Glassmorphism direction: charcoal/dark gray, restrained champagne-gold, no neon/glow drift.
- Fonts: Vazirmatn for Persian and Montserrat for English.
- Use `هنرجو`, not `شاگرد`; retain the established student-facing language and labels.
- Keep existing compact dimensions, RTL behavior, student links, exercise history, push behavior, and session scheduling unless the task explicitly changes them.
- Do not refactor or redesign unrelated areas as part of a targeted fix.

## Required review before a code change
1. Read the complete target file and all direct callers/consumers.
2. Check both admin entry paths when touching admin modules.
3. Check classic-script order, globals, event names, DOM IDs, cache keys, service-worker behavior, and Supabase RPC/table contracts.
4. Inspect the corresponding migration and live migration state for database-facing changes.
5. Run relevant JavaScript syntax checks and the repository's applicable workflow checks.
6. Review the full diff and verify only the intended branch changed.
7. Do not merge or deploy without explicit approval.

## Known baseline audit findings (2026-12-01)
- `student-terms.js` is canonical; `assets/student-terms.js` is a stale duplicate left from the temporary 2026-11-21 asset-path experiment. They are not identical and have functional/markup differences.
- At the protected baseline, `.github/workflows/admin-rebuild-check.yml` incorrectly asserted that the canonical root module and stale asset copy were identical and checked for an obsolete cache key. The audit branch updates these checks to validate the actual canonical runtime path and shared student-selection contract; the revised static assertions passed locally within the audit inspection, but GitHub Actions has not yet been run.
- `optimize-music-image.yml` is a write-capable workflow restricted to pushes to `main` when that workflow file changes; it commits and pushes generated files.
- The Supabase project returned a warning that leaked-password protection is disabled. This is recorded for review; do not change Auth settings without approval.
- The three deployed push Edge Functions were not byte-for-byte identical to the repository copies at audit time. The differences are behavioral, not only formatting: deployed `student-push` v6 releases its deduplication claim when any device fails (`sent < subs.length`), while repository source releases it only when no device succeeds (`sent === 0`); deployed `student-push-admin` v4 uses a title derived from the custom message while repository source uses a fixed title; deployed `student-push-cron` v8 searches a 3-minute pre-target window instead of 1 minute, adds a session-specific title, checks active subscriptions before claiming delivery, and releases claims after partial device failures. Preserve these deployed behaviors unless a reviewed change explicitly reconciles and tests them.
