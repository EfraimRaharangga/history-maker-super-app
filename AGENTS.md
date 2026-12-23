# AGENTS.md — Engineering & AI Agent Guardrails

This document defines mandatory architectural invariants, security boundaries, UI standards, verification protocols, and changelog rules for any AI coding agent or engineer working on **History Maker Super App**.

---

## 1. Strategic Roadmap & Current Scope

- **v0.1.0 (Completed — Initial Family Care / FC Module, Phases 0–6):**
  - Laravel 13 (PHP 8.4) + Inertia.js v3 + React 19 + TypeScript + Tailwind CSS v4 + MySQL 8.4 LTS (cPanel-native).
  - UUID keys on Spatie Permission v8 & Activitylog v5, Phone (E.164) / Member ID authentication, Event Hub, Attendance Analytics + Shepherd Radar, Anonymous Feedback, Editorial Calendar, Member Directory, and Profile.
- **v0.2.0 (Completed — 3-Level Hierarchy, Immutable Done Events, 4-Dimension Feedback & Tiered Directory):**
  - 6-role multi-role RBAC: `head_depart_fc`, `leader_wilayah_fc`, `leader_rayon_fc`, `member_fc`, `participant`, `fu_team`.
  - 3-level organizational hierarchy: **Head Depart FC** (`/head`) → **Leader Wilayah FC** (`/wilayah`, 8+ Wilayahs) → **Leader Rayon FC** (`/lead`, Rayon FC cell groups stored in `family_cares`). Equal Leader titles only — never use "Co-Leader" or "Wakil Leader".
  - Strict eligibility rule: only users who currently serve or previously served as `Leader Rayon FC` may be promoted to `Leader Wilayah FC` (`users.has_served_as_rayon_leader`, current role, or membership history).
  - Event statuses strictly `Draft`, `Published`, `Done` (no parenthetical descriptions). Creating events in the past is rejected (`after_or_equal:now`). Highlight photos (max 4, `< 300KB`) upload while `Published`. Marking an event `Done` requires confirmation and permanently locks all mutations (`403`).
  - Tiered `/members` directory accessible to `Head Depart FC` (all Wilayah/Rayon + FU Team + bootstrap flag + Wilayah/Rayon transfers), `Leader Wilayah FC` (own Wilayah + Rayon transfers + promote/revoke `Leader Rayon FC`), and `Leader Rayon FC` (own Rayon `Member FC`/`Participant`).
  - 100% anonymous 4-dimension `/feedback` portal and `/feedback-data` dimension tabs (`Semua`, `Firman`, `Penerimaan`, `Saran & Kritik`, `Prayer & Care`) with zero star ratings anywhere.
  - Enhanced `AuthenticatedLayout.tsx` Header (role/Wilayah/Rayon context, unread Feedback amber dot, Radix `DropdownMenu` account menu) and Footer (History Maker branding, quick links, and monospace `v{appVersion}`).
- **Next Major Milestone (Planned — Thrive & FU Team Module):**
  - Monthly **Thrive** service events, check-in, and Follow-Up (`FU Team`) workflows converting Thrive newcomers into Rayon FC `Participant` records using the existing `users` table as the Single Person Directory. Do not create duplicate person tables when designing Thrive.

---

## 2. Hard Architectural & Security Invariants

Never violate the following rules when modifying or adding features:

1. **Explicit Tenant Scoping (NEVER Add a Silent Global `wilayah_id` or `family_care_id` Scope):**
   - Users may hold multi-role assignments (e.g., `Head Depart FC` + `Leader Rayon FC`, or `Leader Wilayah FC` + `Leader Rayon FC`). A silent global scope corrupts `/head`, `/wilayah`, `/lead?fc_id=...`, and `/members`.
   - Always enforce isolation explicitly via middleware (`EnsureHeadDepartFc`, `EnsureLeaderWilayahOrHead`, `EnsureLeaderFc`, `EnsureCanAccessEvents`, `EnsureCanManageMembers`), local scopes (`forWilayah($id)`, `forFamilyCare($id)`), and controller ownership guards.
2. **Multi-Role Safe Aggregation (`COUNT(DISTINCT)`):**
   - Users can hold multiple roles simultaneously. Any user count across roles (e.g., Head/Wilayah KPIs) MUST use `distinct('users.id')` via `withAnyAppRole(...)` to prevent double counting.
   - `Participant` accounts MUST NOT be counted in `total_official_members`.
3. **Strict Access Separation & Equal Leader Protection:**
   - Pure `Head Depart FC` and pure `Leader Wilayah FC` (without `leader_rayon_fc`) MUST receive `403` on Rayon-only operational routes (`/events`, `/attendance`, `/feedback-data`).
   - On `/members`:
     - `Head Depart FC` manages all non-Head users across all Wilayahs/Rayons.
     - `Leader Wilayah FC` manages only users in their own `wilayah_id` (`Head Depart FC` and fellow `Leader Wilayah FC` are read-only / `403`).
     - `Leader Rayon FC` manages only `Member FC` and `Participant` in their own `family_care_id` (fellow `Leader Rayon FC`, `Leader Wilayah FC`, and `Head Depart FC` are read-only / `403`).
   - `Member FC` MUST receive `403` on `draft` events, `/head`, `/wilayah`, `/lead`, `/attendance`, `/feedback-data`, `/members`, and all mutation endpoints.
4. **Former Rayon Leader Eligibility for `Leader Wilayah FC`:**
   - `WilayahManagementAction::assignLeaderWilayah()` and `MemberManagementController` MUST reject promoting any user to `Leader Wilayah FC` unless `$user->hasServedAsRayonLeader()` is true (current `leader_rayon_fc`, `has_served_as_rayon_leader = true`, or historical record in `family_care_membership_histories`).
   - Only `Head Depart FC` may toggle the bootstrap `has_served_as_rayon_leader` flag on `/members`.
5. **Event Immutability on `Done` & No Past-Date Creation:**
   - New events on `POST /events` MUST satisfy `scheduled_at >= now()`.
   - Once an event's status is `done`, ALL mutations (`update`, `uploadPhotos`, `destroyPhoto`, `saveAttendance`, `destroyAttendance`, `quickAddParticipant`, `destroy`, PIN actions) MUST return `403`.
6. **100% Technical Anonymity & Zero Star Rating on `feedbacks`:**
   - NEVER add `user_id`, `ip_address`, `user_agent`, session ID, browser fingerprint, or star `rating` columns to `feedbacks`.
   - Anonymous feedback submission at `/feedback` must remain login-free, throttled, gated solely by an active 4-digit PIN, and require `prayer_request` when `needs_prayer_care` is checked.
7. **Non-Permanent 4-Digit PIN Uniqueness:**
   - NEVER put a permanent `UNIQUE` index on `events.feedback_pin`. Enforce uniqueness only among currently active `Published` events (`pin_expires_at > NOW()`) via `GenerateEventPinAction`, and clear expired PINs via the hourly scheduler in `routes/console.php`.
8. **Phone & Member Code Normalization:**
   - Every phone input MUST pass through `App\Support\PhoneNormalizer::normalize()` (stores E.164 digits `628xxx`, converts empty strings `""` to `null`).
   - Every `member_code` input MUST pass through `App\Support\MemberCodeGenerator::normalize()` or `generate()`.
9. **Preserve Historical Integrity:**
   - When removing a member who already has `event_attendances` records, deactivate (`is_active = false`, `is_whitelisted = false`) instead of hard-deleting.
   - Record creations, promotions, transfers, and leader assignments/revocations in `family_care_membership_histories` (with `wilayah_id` and `family_care_id`).
10. **Single Definition of "Held Meet" (`Event::scopeHeldMeets()`):**
    - All Head/Wilayah/Lead analytics and Top 5 leaderboards MUST use `Event::scopeHeldMeets()` (`done` OR `published` with `scheduled_at <= now()` and `>= 1` `present` attendance). Never count `draft` events or future events as held meets.
11. **cPanel Shared Hosting Constraints & `< 300KB` Media:**
    - Zero Redis, zero Supervisor, zero Node.js SSR in production. Keep `SESSION_DRIVER=database`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database`.
    - All uploaded posters and highlight photos MUST pass through `App\Actions\Media\CompressEventImageAction` (pure PHP GD, `< 300KB`). Cap highlight photos at 4 per event; uploads allowed while `Published`.
12. **Leap-Year Birthday Handling & Zero Lazy Loading:**
    - Map Feb 29 birthdays to Feb 28 in non-leap years across 7-day padded calendar grids.
    - `Model::preventLazyLoading(! app()->isProduction())` is enabled globally in `AppServiceProvider`. Always eager-load relationships explicitly (`with(...)`).

---

## 3. UI, Mobile-First & Anti-AI-Slop Guardrails

Full visual specifications live in [`docs/DESIGN.md`](docs/DESIGN.md). At minimum:
- **Mobile-First:** Design every view for `375px` mobile screens first (tap targets `>= 44px`, bottom navigation bar `< md`, `text-base sm:text-sm` inputs, compact calendar dot-grid + agenda panel on mobile).
- **Calm Editorial Warm Neutral:** `#FCFCFA` alabaster canvas, `#F5F5F4` soft tonal surfaces, `#E7E5E4` hairline dividers, `#1C1917` charcoal ink, muted `#4F46E5` indigo focus accent.
- **Anti-AI-Slop:** Avoid nested bordered card grids, neon gradients, glassmorphism, rainbow badge spam, and decorative clutter. Prefer unboxed horizontal KPI strips, 6px status dots, underline tabs, and borderless editorial tables.
- **No "Co-Leader" / "Wakil Leader" Labels:** Always use equal leadership titles (`Leader Wilayah FC`, `Leader Rayon FC`).
- **Zero-Emoji Rule:** NEVER place Unicode emojis in `app/`, `resources/js/`, `database/`, or `tests/`. Use `lucide-react` icons exclusively.
- **Indonesian User-Facing Copy (Strict English Status Labels):** User-facing UI labels, headings, validation messages, and empty states use warm Indonesian. Event statuses are strictly `Draft`, `Published`, `Done` (no parenthetical descriptions). Keep code identifiers, comments, tests, and technical docs in English.

---

## 4. Key Codebase Map

| Path | Responsibility |
| :--- | :--- |
| `app/Enums/` | `AppRole`, `EventStatus`, `AttendanceStatus`, `WordUnderstanding`, `AtmosphereFeeling`, `MembershipChangeReason` |
| `app/Support/` | `PhoneNormalizer`, `MemberCodeGenerator` |
| `app/Actions/` | `Auth/ResetUserPasswordAction`, `FamilyCare/WilayahManagementAction`, `FamilyCare/CreateFamilyCareAction`, `Events/GenerateEventPinAction`, `Media/CompressEventImageAction` |
| `app/Services/FamilyCare/` | `HeadFcAnalyticsService`, `WilayahAnalyticsService`, `LeadFcAnalyticsService`, `CalendarFeedService`, `ShepherdRadarService` |
| `app/Http/Middleware/` | `EnsureWhitelistedActiveUser`, `EnsureHeadDepartFc`, `EnsureLeaderWilayahOrHead`, `EnsureLeaderFc`, `EnsureCanAccessEvents`, `EnsureCanManageMembers`, `HandleInertiaRequests` |
| `app/Http/Controllers/` | `Auth/`, `Head/`, `Wilayah/`, `Lead/`, `Events/`, `Attendance/`, `Feedback/`, `Members/`, `Profile/` |
| `resources/js/layouts/` | `AuthenticatedLayout.tsx` (Header w/ context + unread Feedback dot + Radix Account Dropdown, Mobile Bottom Nav, Footer w/ `v{appVersion}`) |
| `resources/js/components/calendar/` | `EditorialCalendar.tsx` (Mobile-First Google-Calendar-style component) |
| `resources/js/lib/fc-colors.ts` | 8 muted editorial color tokens for Wilayah & Rayon FC |
| `tests/Feature/` | Pest v4 suites covering Auth/RBAC, Wilayah/Rayon Hierarchy, Profile/Wilayah Admin, Members/Events, Attendance/Feedback, Lead Dashboard, Head Analytics |

---

## 5. Mandatory Verification Protocol

Before concluding any task or milestone, run and pass **all** checks with zero errors:

```bash
php artisan migrate:fresh --seed --no-interaction
php artisan test --compact
./vendor/bin/pint --test
npm run types
npm run build
```

---

## 6. Mandatory Changelog Protocol (`CHANGELOG.md`)

**Every time any file in this repository is created, modified, or deleted (code, migrations, config, UI, or docs), you MUST update [`CHANGELOG.md`](CHANGELOG.md) before finishing your turn:**

1. Add a concise, clear bullet entry under the `[Unreleased]` section (or under a new versioned heading when cutting a release) grouped using standard Keep a Changelog categories: `Added`, `Changed`, `Fixed`, `Removed`, or `Security`.
2. Reference the affected module or key file(s) so future engineers and agents can trace why and where a change occurred.
3. Never skip updating `CHANGELOG.md`, even for small bug fixes, refactors, or documentation updates.
