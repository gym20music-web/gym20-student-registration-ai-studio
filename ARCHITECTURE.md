# GYM20 architecture and operational map

Audit baseline: 2026-12-01  
Repository: `gym20music-web/gym20-student-registration-ai-studio`  
Baseline commit: `2234beb1d3cea002d418eb58bf80ba4de1af955a`  
Protected snapshot: `backup/gym20-baseline-2026-12-01`  
Audit branch: `chore/prompt-friendly-audit`

## 1. Runtime overview

GYM20 is a static front end backed by Supabase. The repository has no root `package.json` or root `README.md` at this baseline. Runtime assets are served as static files; classic browser scripts, global bindings, HTML IDs, and explicit script order are important parts of the architecture.

### Entry pages
| File | Role |
|---|---|
| `index.html` | Public registration/home page, pricing/style/region selection, and embedded admin modal |
| `student.html` | Student schedule, term selector, individual/group exercises, push controls |
| `admin.html` | Separate standalone admin interface |
| `404.html` | Routes GitHub Pages short student URLs to `student.html?c=<code>` |
| `sw.js` | Push display and notification-click navigation |

The public short-link form is `/s/<12-hex-code>`. The service worker rewrites notification clicks for this route to `/student.html?c=<code>`.

## 2. Public home page script graph

`index.html` loads a bundled stylesheet and then the following classic scripts with `defer` in this order:

1. `assets/gym20-guided-flow.js`
2. `assets/gym20-admin-tab-sort.js`
3. `supabase-auth.js`
4. `assets/gym20-script-01.js`
5. `assets/gym20-region-pricing-map.js`
6. `assets/gym20-script-02.js` through `assets/gym20-script-07.js`

The split script files are not independent modules. They share DOM state and browser globals. `gym20-script-01.js` contains most registration and embedded-admin behavior; the other files provide dropdowns, music animation, rule selection, and small browser-specific behavior.

The CSS bundle is `assets/gym20-home.bundle.css`. The split-assets workflow checks that the bundle contains its source CSS files in the expected order.

## 3. Admin paths

There are two admin implementations:

### Embedded admin (from `index.html`)
- Authentication helper: `supabase-auth.js`, exposed as `window.GYM20AdminAuth`.
- Main UI and shared globals: `assets/gym20-script-01.js`.
- Student/term module: root `student-terms.js`, loaded lazily by `loadGym20AdminModules()`.
- Exercise module: root `student-exercises.js`, loaded after the exercise tab/student workspace is activated.
- Push controls: `student-push-admin.js`, loaded as an optional module.
- Cross-module selection events include `gym20:student-selected` and `gym20:student-term-selected`.

### Standalone admin (`admin.html`)
- Main UI/auth/data logic: `admin-panel.js`.
- Loads Supabase JS v2 from jsDelivr.
- Loads root `student-terms.js`, `student-push-admin.js`, and `student-exercises.js` as deferred scripts.
- Contains a small inline bridge for student and term selection events.

The two paths share Supabase tables and some modules but do not share the same top-level admin implementation. Test both paths when modifying common modules.

## 4. Student runtime

`student.html` dynamically creates a per-student web manifest and normalizes a short URL to `/s/<code>`. It loads `student-view.js`.

`student-view.js`:
- Uses the public Supabase Publishable key and direct REST/RPC requests.
- Loads the public schedule through `get_student_public_schedule_by_code` or the token-based equivalent.
- Loads individual and group exercise data through public RPCs.
- Persists a cached schedule in local storage and refreshes the schedule periodically.
- Refreshes exercises periodically and on visibility/focus events.
- Registers/updates student push subscriptions through `student-push`.
- Submits exercise completion through RPCs and then requests an admin push notification.

Individual exercises are moved to the archive after 24 hours based on `created_at`; both completed and incomplete items are represented there, and the archive summary counts incomplete items. Group exercises have a separate current/archive presentation.

## 5. Exercise administration

`student-exercises.js` owns the admin-side individual and group exercise UI:
- Reads student and term data from schema `gym20`.
- Reads/writes `student_exercises`, `exercise_groups`, `exercise_group_members`, and `group_exercises`.
- Synchronizes selected student and term state with the term workspace through custom window events.
- Uses the authorized admin client supplied by the surrounding admin implementation.

Do not create a second student/term selector or a competing source of selected-student state without checking this integration.

## 6. Student/term module duplication

Two files exist:
- `student-terms.js` (repository root)
- `assets/student-terms.js`

The root file is the canonical runtime source. Both inspected admin entry paths load it:
- Embedded admin loader in `assets/gym20-script-01.js` loads `/student-terms.js?v=20261126-student-terms-canonical-v2`.
- Standalone `admin.html` loads `./student-terms.js?v=20261125-student-terms-canonical-v1`.

Git history explains the duplicate: on 2026-11-21, commits `191e02e` and `c6cb7cb` introduced and switched the embedded admin to `/assets/student-terms.js`. Subsequent changes copied calendar fixes to both files on 2026-11-22. Later, the embedded admin was moved back to the root file (canonical cache key dated 2026-11-25/26); by the 2026-11-26 decoupling commit `f4b29f0`, its required module explicitly loaded `/student-terms.js`. The current checked entry pages contain no runtime script reference or prefetch for `assets/student-terms.js`. It is therefore a stale duplicate from the earlier path experiment, not a second active implementation. The root file also publishes `window.gym20SelectedStudentContext` (student ID, term ID, student name, and preloaded terms) and dispatches `gym20:student-selected` / `gym20:student-term-selected`. The stale asset copy lacks these current integration lines, so replacing the root file with it risks breaking the shared student selection used by the exercise module.

Important CI mismatch: `.github/workflows/admin-rebuild-check.yml` still asserts exact equality between the root canonical file and the stale asset copy. It also searches for `20261122-term-session-count-sync-v1` in `admin.html` and `assets/gym20-script-01.js`, but the current entry points use different cache keys. These assertions are stale and likely to fail on a PR touching watched paths. Do not synchronize or delete the asset copy merely to satisfy CI; update the workflow to test the canonical runtime file and explicitly document the legacy duplicate decision in a separate reviewed change.

## 7. Supabase data architecture

Live project at audit time:
- Name: `gym20-recovery`
- Project ref: `ubrafxjpnqtjnjdaskba`
- Region: `eu-west-2`
- PostgreSQL major version: 17
- Application schema: `gym20`
- All inspected application tables in `gym20` had RLS enabled; no application tables were returned in `public`.

Major data areas:
- Identity/authorization: `profiles`
- Students and course enrollment: `students`, `courses`, `enrollments`
- Term scheduling: `student_terms`, `term_enrollments`, `term_schedule_versions`, `class_sessions`, `class_session_styles`, `attendance`
- Site and registration: `site_settings`, `public_registration_requests`
- Finance: `payments`, `student_payments`
- Individual/group exercise: `student_exercises`, `exercise_groups`, `exercise_group_members`, `group_exercises`, `group_exercise_completions`
- Push: `student_push_vapid`, `student_push_subscriptions`, `student_push_deliveries`, `admin_push_subscriptions`, `admin_exercise_push_deliveries`, `admin_group_exercise_push_deliveries`

The live migration history at audit time contained migrations from `20261118075334_gym20_core_schema` through `20261122003826_group_exercises` (20 recorded migrations). Verify live migration state before any schema change.

### Edge Functions
The project listed these deployed functions:
- `telegram-notify` (version 5)
- `student-push` (version 6)
- `student-push-cron` (version 8)
- `telegram-channel-info` (version 2)
- `student-push-admin` (version 4)

The deployed copies of `student-push` (v6), `student-push-admin` (v4), and `student-push-cron` (v8) differ behaviorally from their GitHub source files during this audit:
- `student-push`: deployed code releases the exercise-notification deduplication claim when any device fails (`sent < subs.length`); repository source releases it only when no device succeeds (`sent === 0`). This changes whether partial failures are retried.
- `student-push-admin`: deployed custom-message notifications derive the title from the message; repository source uses the fixed title `وقت تمرینه! 💪🔥`.
- `student-push-cron`: deployed code searches a 3-minute pre-target session window rather than 1 minute, adds a session-specific title, checks active subscriptions before creating a delivery claim, and releases claims after partial device failures. Repository source uses a 1-minute window and releases the claim only when no device succeeds.

These are material behavior differences, not just formatting. Do not deploy repository copies over the live functions until the intended retry/title/window behavior is decided and reconciled with tests. Server credentials remain server-side.

Supabase returned one warning: leaked-password protection is disabled. No Auth or database settings were changed during this audit.

## 8. GitHub Actions and deployment safety

### `admin-rebuild-check.yml`
- Trigger: pull requests targeting `main` when watched admin, term, exercise, or migration files change.
- Checks JS syntax, duplicate IDs and required admin scripts, canonical student-terms entry paths and shared selection events, calendar behavior, cache-busting URLs, and a migration contract.
- At the protected baseline, the workflow's term-file equality and fixed cache-key assertions were stale and inconsistent with the runtime. On the audit branch, these checks have been revised to test the canonical root module and the actual URLs. The corresponding 12 source-level assertions passed during this audit; a GitHub Actions run and browser tests have not been performed.

### `validate-split-assets.yml`
- Trigger: pull requests targeting `main` when public entry pages, student view, assets, or the workflow itself change.
- Checks JavaScript syntax, CSS bundle/source ordering, script ordering, expected asset references, and CSS brace balance.

### `optimize-music-image.yml`
- Trigger: push to `main` when the workflow file itself changes.
- It processes `music.jpg`, writes `music.webp`, updates references in `index.html`, and commits/pushes the result.
- This is write-capable and must be treated as a production-affecting workflow.

The available repository inspection did not expose the GitHub Pages publishing-source setting. The absence of a Pages workflow file is not proof of the configured publishing source. Verify the Pages settings in GitHub before making claims about which branch is published.

## 9. Audit boundaries and known unknowns

This audit was read-only against application code and Supabase metadata. It did not:
- modify production source, DNS, GitHub Pages settings, Supabase schema/data, Auth settings, secrets, or Edge Functions;
- deploy or merge any branch;
- create a backup of Supabase data or GitHub/DNS settings.

The GitHub baseline branch preserves repository code only. Database backups, DNS records, Pages settings, and secret values require separate approved procedures. Never copy secrets into this repository.
