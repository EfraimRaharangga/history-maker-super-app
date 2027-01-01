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
- **v0.3.1 (Completed — Cross-Rayon Feedback, Unified Home Calendar, WhatsApp-Style Profile & Production Audit Hardening):**
  - Cross-Rayon read-only feedback analytics (`/head/feedback`), unified dynamic calendar & blog-style `/events` (`Home` default redirect for Head/Leader Wilayah/Leader Rayon/Member FC; `/profile` for FU Team), standalone `/visi-misi`, WhatsApp-style `/profile` with bottom-sheet editors & compressed `< 80KB` avatar upload, mobile 3-dot header menu & grouped `Dashboard`/`Layanan` submenus.
  - Production audit hardening: `SecurityHeaders` middleware (`Content-Security-Policy-Report-Only`), hardened `public/.htaccess`, scoped Ziggy route groups (`config/ziggy.php`), dual login & PIN rate limiting, session revocation on password reset/change, EXIF rotation & strict upload validation, ANSI SQL KPIs + 25/page pagination, lazy-loaded Recharts chunks, `ErrorBoundary`, `ConfirmDialog`, and WCAG 2.2 focus rings.
- **v0.4.0 (Completed — One-Time Activation & Reset Links, Streamlined Onboarding/Events & Wilayah Feedback Analytics):**
  - Simplified `/members` onboarding to 5 core fields backed by SHA-256 hashed one-time **24-hour** account activation links (`/activate/{token}`) and unified **1-hour** password reset links (`/reset-password/{token}`) across `/members`, `/head`, and `/wilayah` via `account_invitations` (`purpose` isolation, `lockForUpdate()`, full DB session revocation on reset, and `<AccountLinkShareModal />`).
  - Auto-generated Wilayah (`WIL-{n}`) & Rayon (`FC-{suffix}{A..Z}`) codes, searchable `<LeaderCandidatePicker />`, flexible Rayon `Catatan / Keterangan (Opsional)` field, default `Draft` events with dedicated `PATCH /events/{event}/status` header `Publish`/`Tandai Done` actions and subtle `Lock` badge, `Leader Wilayah FC` self-assignment as `Leader Rayon FC`, and Wilayah-scoped read-only feedback analytics (`/wilayah/feedback`).
- **v0.5.0 (Completed — Mobile-First Home Shelf Redesign, Banner Carousel, Meet Internal & Authenticated RSVP):**
  - Redesigned `/events` into a lightweight mobile-first Home shelf layout (compact role/scope context bar, optional scheduled banner carousel with `Head Depart FC` CRUD at `/head/banners`, role-adaptive 4-icon shortcut strip, inline `EditorialCalendar` strictly for `Head Depart FC`, compact `Draft` strip with direct `Publish`, and horizontal shelves for `Acara Published`, `Meet Internal`, and `Acara Done`), while moving full filtered/paginated listings to `/events/all`, `/internal-meetings`, and `/calendar`.
  - Added separate **Meet Internal** (`internal_meetings`, `internal_meeting_attendances`, `Offline`/`Online` mode, 100% isolated from `Event::scopeHeldMeets()`) and authenticated **Event RSVP** (`event_rsvps` with mandatory `decline_reason` and direct `Chat WA` links on `Belum Jawab` / `Berhalangan`).
- **v0.5.1 (Completed — Separated Home/Events, FAB, Add-Details Create Pages, 16:9 Banners, Instagram & Domicile Address):**
  - Separated `/home` browsing shelf from dedicated `/events`, `/events/create`, `/internal-meetings`, and `/internal-meetings/create` pages with WhatsApp-style `CreateActionFab`, YouTube Shorts-style create forms, and calm 1-line RSVP confirmation UI with `Ubah` toggle.
  - Changed Home banners to `16:9` (`aspect-video`) and removed the `Kelola Banner` link from `/home` (still accessible via Head's `Dashboard` submenu at `/head/banners`).
  - Added 4 nullable `users` columns (`instagram_handle`, `district`, `sub_district`, `address`), `App\Support\InstagramHandleNormalizer`, static Semarang/buffer/Grobogan area suggestions (`resources/js/data/semarang-areas.ts`), `/profile` bottom-sheet editors, and `/members` Detail modal with direct Instagram & Google Maps links (strictly hidden from peer `Member FC`).
- **v0.5.2 (Completed — Navigation Submenu Layanan & Home Shortcuts Alignment):**
  - Integrated `Acara FC` (`/events`), `Meet Internal` (`/internal-meetings`), and `Kalender` (`/calendar`) into the grouped **`Layanan`** submenu (`Layers` icon, desktop divider, mobile bottom-sheet sections `Jadwal & Kegiatan` and `Evaluasi & Operasional`) across pure and multi-role Leaders, added a direct `Acara` nav link for `Member FC`, removed the stray `Kelola Banner` item from `Leader Wilayah FC`'s `Dashboard` submenu, and aligned the 4-icon shortcut strip on `/home`.
- **v0.5.3 (Completed — Keyboard-Safe Bottom Sheets, Uniform Filter Modals, Searchable Area Combobox & Minimalist Copy):**
  - Fixed full-width (`w-full`) mobile bottom sheets (`DialogContent mobileSheet` & `SheetContent side="bottom"`) with `useVisualViewportInset` soft-keyboard handling and focus auto-scroll across all bottom-sheet forms/editors.
  - Standardized multi-filter pages (`/events`, `/internal-meetings`, `/members`, `/feedback-data`, `/head/feedback`, `/wilayah/feedback`, `/attendance`, `/calendar`, inline calendar on `/home`) on `<FilterSheetModal>`, `<FilterTriggerButton>`, and `<ActiveFilterChips>`.
  - Replaced native `<datalist>` Kecamatan/Kelurahan fields with inline cascading `<AreaCombobox>` (`Profile/Index.tsx`, `Members/Index.tsx`) with Title-Case custom entry fallback, cleaned redundant technical parentheticals (`(PIN 4-Digit)`, `(Participant)`), and renamed `"Family Care Hub"` to **`History Maker Super App`**.
- **v0.6.0 (Completed — Dark Mode, Home Shortcuts Max 8 Slots & Display Preferences):**
  - Added Warm Plum-Charcoal Tailwind CSS v4 Dark Mode (`@custom-variant dark`, `.dark` CSS tokens, `color-scheme`, dynamic `--chart-1..5`, anti-FOUC inline `<script>` & dynamic `<meta name="theme-color">` in `app.blade.php`), and audited Recharts + hardcoded light-mode colors across `resources/js/`.
  - Moved `Kalender` into the `/home` shortcut icon grid for `Leader Rayon FC` (5 icons) and enforced the Max 8 Shortcut Slots rule (`7 + Lainnya` bottom-sheet) via `resources/js/lib/shortcuts.ts`.
  - Added zero-migration `localStorage` Display Preferences (`resources/js/lib/preferences.ts`, `resources/js/hooks/use-app-preferences.ts`, key `hm_app_preferences`, default `theme: 'system'`) with `/profile#pengaturan-tampilan` inline UI, `/home` visibility toggles, and quick links in `AuthenticatedLayout.tsx`.
- **v0.7.0 (Completed — Public Landing Page, PWA Install Flow & Privacy-Safe Event Shelf):**
  - Replaced guest `/` redirect to `/login` with `App\Http\Controllers\Public\LandingPageController` rendering `resources/js/pages/Landing/Index.tsx` (authenticated users still redirect to `defaultHomeRouteName()`).
  - Added 5 editorial mobile-first sections (Hero synced with `HomeBanner::activeNow()` + fallback, Apa itu History Maker, reused `VisionMissionContent`, Tema Tahun Ini `Culture Shapers` / Matius 5:16 & Roma 12:2, and privacy-safe `Published`/`Done` event shelf max 8 using `poster_url` only) plus `Download App` PWA install hook (`use-pwa-install.ts`, standalone auto-hide, iOS Safari 2-step sheet, optional `APP_ANDROID_APK_URL`).
- **v0.8.0 (Completed — Quick Participant Promotion & Restricted Leader Member Editing):**
  - Added shared `POST /members/{member}/promote` (`members.promote`) with `DB::transaction`, mandatory unique WhatsApp phone, Rayon assignment check, membership history audit, and automatic 24-hour activation link flash, wired to reusable `<PromoteParticipantModal />` on `/members` (mobile card, desktop table, Detail modal) and `/attendance` (`Participant — Top 5 Paling Rajin` + sticky matrix `Promosikan` link + `<AccountLinkShareModal />`).
  - Restricted `MemberManagementController::update()` so Leaders can no longer overwrite personal account fields (`email`, `birth_date`, `instagram_handle`, `district`, `sub_district`, `address`) or direct `password`; owners retain full editing via `/profile`, and Leaders keep read-only access in the `/members` Detail modal.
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
   - Pure `Head Depart FC` and pure `Leader Wilayah FC` (without `leader_rayon_fc`) MUST receive `403` on Rayon-only operational routes (`/attendance`, `/feedback-data`, and all `/events` mutation endpoints).
   - Unified `/events` and `/events/{event}` read routes are accessible to `Head Depart FC` (all Wilayahs/Rayons, `Published`/`Done` only unless also own Rayon Leader), `Leader Wilayah FC` (own `wilayah_id`, `Published`/`Done` only unless also own Rayon Leader), `Leader Rayon FC` (own `family_care_id`, full management including `Draft`), and `Member FC` (own `family_care_id`, blog-style view without calendar, `Published`/`Done` only).
   - Cross-Rayon feedback analytics at `/head/feedback` is strictly `Head Depart FC`-only (`403` for all other roles) and read-only (`is_reviewed` triage remains the responsibility of each `Leader Rayon FC` on `/feedback-data`).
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
   - When removing a member with **zero** `event_attendances` records, `forceDelete()` so their `UNIQUE` phone, email, and `member_code` can be reused cleanly (deleting avatar, histories, roles, and sessions).
   - Record creations, promotions, transfers, and leader assignments/revocations in `family_care_membership_histories` (with `wilayah_id` and `family_care_id`).
10. **Single Definition of "Held Meet" (`Event::scopeHeldMeets()`):**
    - All Head/Wilayah/Lead analytics and Top 5 leaderboards MUST use `Event::scopeHeldMeets()` (`done` OR `published` with `scheduled_at <= now()` and `>= 1` `present` attendance). Never count `draft` events or future events as held meets.
11. **cPanel Shared Hosting Constraints & `< 300KB` / `< 80KB` Media:**
    - Zero Redis, zero Supervisor, zero Node.js SSR in production. Keep `SESSION_DRIVER=database`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database`.
    - All uploaded posters and highlight photos MUST pass through `App\Actions\Media\CompressEventImageAction` (pure PHP GD, EXIF-rotated, `< 300KB`, throws `ValidationException` on corrupt files). Profile avatars MUST pass through `App\Actions\Media\CompressProfileAvatarAction` (pure PHP GD, EXIF-rotated, `320x320`, `< 80KB`). Cap highlight photos at 4 per event; uploads allowed while `Published`.
12. **Leap-Year Birthday Handling & Zero Lazy Loading:**
    - Map Feb 29 birthdays to Feb 28 in non-leap years across 7-day padded calendar grids.
    - `Model::preventLazyLoading(! app()->isProduction())` is enabled globally in `AppServiceProvider`. Always eager-load relationships explicitly (`with(...)`).

---

## 3. UI, Mobile-First & Anti-AI-Slop Guardrails

Full visual specifications live in [`docs/DESIGN.md`](docs/DESIGN.md). At minimum:
- **Mobile-First (Figma Methodology):** Design every view for `375px` mobile screens first (`>= 44px` touch targets, bottom nav `< md`, `text-base sm:text-sm` inputs, mobile card list on `/members`, sticky opaque first column on `/attendance` matrix, horizontal scroll `border-b-2` tabs, 1-column stacked modals with `max-h-[90dvh]`, full-width `w-full` keyboard-safe bottom sheets via `useVisualViewportInset`, uniform `FilterSheetModal` + `ActiveFilterChips` on multi-filter pages, and inline searchable `AreaCombobox` instead of native `<datalist>`).
- **Balanced Editorial Violet Palette (3 WCAG AA Text Roles):** `#FFFBF5` warm cream canvas, `#F7EFE5` warm sand surfaces, `#E5D9CC` hairline dividers, `#C3ACD0` soft lavender accents, `#7743DB` royal violet primary, and 3 text roles (`#23192D` headings, `#42354F` body, `#685B75` muted/meta).
- **Anti-AI-Slop (`/unslop` Craft Contract):** Avoid nested bordered card grids, neon gradients, glassmorphism, rainbow badge spam, `UPPERCASE` wide-tracked labels, `< 12px` text, `font-bold` on PINs, `transition-all`, and twin 50/50 bar charts. Prefer unboxed horizontal KPI strips with `tabular-nums`, `6px` status dots, nested radii (`rounded-xl` / `rounded-lg` / `rounded-md`), sentence-case labels, uniform `16px`/`20px` `lucide-react` icons, borderless editorial tables, `focus-visible:ring-2` rings, and `<ConfirmDialog>` instead of native `window.confirm()`.
- **No "Co-Leader" / "Wakil Leader" Labels:** Always use equal leadership titles (`Leader Wilayah FC`, `Leader Rayon FC`).
- **Zero-Emoji Rule:** NEVER place Unicode emojis in `app/`, `resources/js/`, `database/`, or `tests/`. Use `lucide-react` icons exclusively.
- **Indonesian User-Facing Copy (Strict English Status Labels):** User-facing UI labels, headings, validation messages, and empty states use warm Indonesian. Brand the app as **`History Maker Super App`** (never `"Family Care Hub"`). Avoid redundant technical parentheticals like `(PIN 4-Digit)` or `(Participant)` in buttons/titles. Event statuses are strictly `Draft`, `Published`, `Done` (no parenthetical descriptions). Keep code identifiers, comments, tests, and technical docs in English.
- **Max 8 Shortcut Slots Rule:** Shortcut icon grids/strips (such as on `/home`) MUST display at most **8 slots** (`grid-cols-4`). If a role has `<= 8` items, show all of them; if **`> 8`**, show the first **7 priority icons** and make the **8th slot a mandatory `Lainnya` trigger** (`LayoutGrid` or `MoreHorizontal` from `lucide-react`) that opens a full-width (`w-full`) mobile-first bottom sheet (`>= 44px` touch targets) for the remaining items via `partitionShortcutTiles()` in `resources/js/lib/shortcuts.ts`.

---

## 4. Key Codebase Map

| Path | Responsibility |
| :--- | :--- |
| `app/Enums/` | `AppRole`, `EventStatus`, `AttendanceStatus`, `WordUnderstanding`, `AtmosphereFeeling`, `MembershipChangeReason` |
| `app/Support/` | `PhoneNormalizer`, `MemberCodeGenerator` |
| `app/Actions/` | `Auth/ResetUserPasswordAction`, `FamilyCare/WilayahManagementAction`, `FamilyCare/CreateFamilyCareAction`, `Events/GenerateEventPinAction`, `Media/CompressEventImageAction`, `Media/CompressProfileAvatarAction` |
| `app/Services/FamilyCare/` | `HeadFcAnalyticsService`, `HeadFeedbackAnalyticsService`, `WilayahAnalyticsService`, `LeadFcAnalyticsService`, `CalendarFeedService`, `ShepherdRadarService` |
| `app/Http/Middleware/` | `SecurityHeaders`, `EnsureWhitelistedActiveUser`, `EnsureHeadDepartFc`, `EnsureLeaderWilayahOrHead`, `EnsureLeaderFc`, `EnsureCanAccessEvents`, `EnsureCanManageMembers`, `HandleInertiaRequests` |
| `app/Http/Controllers/` | `Auth/`, `Head/`, `Wilayah/`, `Lead/`, `Events/`, `Attendance/`, `Feedback/`, `Members/`, `Profile/` |
| `config/` | `app.php` (version `0.8.0`, optional `android_apk_url`), `ziggy.php` (`public` unauthenticated route group) |
| `resources/js/layouts/` | `AuthenticatedLayout.tsx` (Header w/ context + unread Feedback dot + Radix Account Dropdown, Mobile Bottom Nav, Footer w/ `v{appVersion}`) |
| `resources/js/components/calendar/` | `EditorialCalendar.tsx` (Mobile-First Google-Calendar-style component) |
| `resources/js/lib/fc-colors.ts` | 8 muted editorial color tokens for Wilayah & Rayon FC |
| `tests/Feature/` | Pest v4 suites covering Auth/RBAC, Wilayah/Rayon Hierarchy, Profile/Wilayah Admin, Members/Events, Attendance/Feedback, Lead Dashboard & Unified Calendar, Head Analytics, Head Feedback Analytics |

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
