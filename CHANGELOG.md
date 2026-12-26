# Changelog

All notable changes to **History Maker Super App** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Every code, schema, configuration, UI, or documentation change MUST append an entry here per [`AGENTS.md`](AGENTS.md).

---

## [Unreleased]

---

## [0.3.0] - 2026-12-26 — Cross-Rayon Feedback Analytics, Unified Home Calendar, WhatsApp-Style Profile & Grouped Navigation

### Added
- **Standalone Visi & Misi Page (`/visi-misi`):**
  - Added `GET /visi-misi` (`vision-mission.show`) in `routes/web.php`, `UserProfileController::visionMission()`, and `resources/js/pages/VisionMission/Index.tsx` (moved Vision statement with interactive `"rumah"` / `"menjangkau"` tooltips, 3 Mission pillars, and mobile-friendly breakdown cards out of Profile).
- **Compressed Profile Avatar Upload (`< 80KB`, `320x320`):**
  - Added `avatar_path` migration (`database/migrations/2026_12_26_000001_add_avatar_path_to_users_table.php`), `App\Actions\Media\CompressProfileAvatarAction` (pure PHP GD center-crop square compressor targeting strictly `< 80KB`), `User::avatarUrl()`, `POST /profile/avatar` (`profile.update-avatar`), `DELETE /profile/avatar` (`profile.destroy-avatar`), and shared `auth.user.avatar_url` via `HandleInertiaRequests.php`.
- **Head Depart FC Cross-Rayon Feedback Analytics (`/head/feedback`):**
  - Added `App\Services\FamilyCare\HeadFeedbackAnalyticsService`, `App\Http\Controllers\Head\HeadFeedbackAnalyticsController`, and `resources/js/pages/Head/FeedbackAnalytics.tsx` (read-only cross-Wilayah & cross-Rayon analytics with KPI strip, Firman/Penerimaan distributions, Wilayah sentiment comparison BarChart, clickable Rayon watchlist, 4-dimension underline tabs, full Prayer & Care details, and cards/table toggle).
  - Registered `GET /head/feedback` (`head.feedback.index`) in `routes/web.php` strictly behind `EnsureHeadDepartFc`, added `can_view_head_feedback` shared ability in `HandleInertiaRequests.php`, added TypeScript types in `resources/js/types/index.ts`, added navigation link in `AuthenticatedLayout.tsx` (with `exactMatch` on `/head`), and added quick link in `Head/Dashboard.tsx`.
  - Added `tests/Feature/HeadFeedbackAnalyticsTest.php` covering RBAC, aggregations, watchlist sorting, filters, and full Prayer & Care visibility.

### Changed
- **Release Version Bump (`0.3.0`):**
  - Updated default app version from `0.2.0` to `0.3.0` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, and `resources/js/layouts/AuthenticatedLayout.tsx`.
- **WhatsApp-Style Profile Page (`/profile`) & Independent Field Updates:**
  - Redesigned `resources/js/pages/Profile/Index.tsx` as a focused vertical row list with centered circular avatar/initials + camera button, opening bottom-sheet editors (`Sheet side="bottom"`) for Avatar, Name (with live character counter), Email, Birth Date, and Password; Phone, Member ID, Wilayah/Rayon, and Roles display cleanly as read-only rows.
  - Updated `UserProfileController::updateInfo()` to accept independent `sometimes` updates for `name`, `email`, and `birth_date` without overwriting untouched fields; polished `resources/js/components/ui/sheet.tsx` bottom sheet radius, overlay, and close button.
- **Mobile Header Three-Dot Menu, Grouped Sub-Menu Navigation & `/events` as Home:**
  - Updated `resources/js/layouts/AuthenticatedLayout.tsx`: mobile header left displays Logo + `"History Maker"` only; replaced mobile hamburger menu/drawer with a Radix three-dot (`MoreVertical`) dropdown containing `Profil`, `Visi & Misi`, and `Keluar`; removed `"Lainnya"` from mobile bottom nav and surfaced `Profil` directly; grouped `/head`, `/wilayah`, `/lead` under **`Dashboard`** and `/attendance`, `/feedback-data` (plus `/head/feedback` for dual-role Head+Rayon) under **`Layanan`** using bottom-sheet submenus on mobile and matching Radix dropdowns on desktop; renamed `/events` menu item to **`Home`** with `Home` icon; added `Visi & Misi` to desktop account dropdown and footer.
  - Updated `User::defaultHomeRouteName()` in `app/Models/User.php` to redirect login & logo clicks to `/events` (`events.index`) for all roles with `canAccessEvents()` (FU Team remains `/profile`).
  - Updated `tests/Feature/AuthAndRbacTest.php` and `tests/Feature/ProfileAndFamilyCareManagementTest.php` covering `/visi-misi`, partial profile edits, compressed avatar upload/replace/delete, and `/events` home redirects.
- **Unified Dynamic Calendar & Blog-Style Events Page (`/events`):**
  - Opened `/events` and `/events/{event}` read routes to `Head Depart FC`, `Leader Wilayah FC`, `Leader Rayon FC`, and `Member FC` via `User::canAccessEvents()` and updated `EnsureCanAccessEvents.php` & `HandleInertiaRequests.php` (keeping `/attendance`, `/feedback-data`, and event mutations strictly Rayon-Leader-only).
  - Extended `CalendarFeedService::getEventsForMonth()` with `includeDraftsForFamilyCareId` and `can_manage` flag, and updated `EditorialCalendar.tsx` modal button text to distinguish manageable vs read-only events.
  - Refactored `EventController::index()` & `show()` and redesigned `resources/js/pages/Events/Index.tsx` to host a single dynamic calendar (all Wilayahs for Head, own Wilayah for Leader Wilayah, own Rayon for Leader Rayon, hidden for Member FC), move birthday display/toggle into `/events` (auto-shown for Leader Rayon, shown for Head/Leader Wilayah when filtering a single Rayon), present events in a magazine/blog-style layout (Featured story + responsive article grid with editorial cover fallbacks), and rename the `"Arsip Done"` tab to `"Acara yang Sudah Selesai"`.
  - Displayed Rayon/Wilayah context on `resources/js/pages/Events/Show.tsx`.
  - Updated `tests/Feature/AuthAndRbacTest.php` and `tests/Feature/LeadDashboardAndCalendarTest.php`, and synced access invariants & codebase map in `AGENTS.md`.
- **Mobile-First Ergonomics (Figma Methodology) & `/unslop` Craft Pass:**
  - Refined text tokens in `resources/css/app.css` and `resources/views/app.blade.php` to **3 WCAG AA-compliant text roles** (`#23192D`, `#42354F`, `#685B75`), removed `--ink-subtle`, added `--ease-editorial`, and added the `.no-scrollbar` utility.
  - Upgraded UI primitives (`button.tsx`, `input.tsx`, `dialog.tsx`) with `>= 44px` mobile touch targets, `text-base sm:text-sm` inputs, `rounded-xl`/`rounded-lg` nested radii, `max-h-[90dvh]` scrollable modals, `h-9 w-9` close buttons, and `gap-2` stacked modal footers.
  - Replaced all `UPPERCASE` wide-tracked labels, `< 12px` text (`text-[10px]`/`text-[11px]`), `font-bold` PIN displays, `underline-offset-[14px]` wrapped tabs, and `transition-all` bars across all 16 views/partials/shared components with sentence-case labels, `text-xs` minimum text, `tabular-nums`, standardized `h-4 w-4`/`h-5 w-5` icons, concise descriptions/placeholders, and horizontal scroll `border-b-2` tabs.
  - Added mobile card/list layout (`md:hidden`) alongside desktop table (`hidden md:block`) on `Members/Index.tsx`; added opaque sticky first column (`sticky left-0`) on the `Attendance/Index.tsx` matrix; upgraded Leader reset/revoke buttons (`h-10 w-10 sm:h-8 sm:w-8`) and 1-column modal grids in `WilayahManagerSection.tsx` & `RayonManagerSection.tsx`.
  - Varied monthly analytics layout on `Head/Dashboard.tsx` and `Wilayah/Dashboard.tsx` into `lg:col-span-7` primary BarChart (`Jumlah Meet`) + `lg:col-span-5` ranked horizontal bar list (`Penambahan Anggota`), and updated Recharts ticks to `#685B75` (`12px`).
  - Documented the 5-Line Unslop Direction, Figma Mobile-First Design Contract, and 3 WCAG AA text roles in `docs/DESIGN.md` and synced Section 3 of `AGENTS.md` (zero logic or backend changes).
- **Warm Cream & Editorial Violet Color Palette (`#FFFBF5`, `#F7EFE5`, `#C3ACD0`, `#7743DB`):**
  - Updated core CSS theme tokens (`--background`, `--foreground`, `--ink`, `--ink-subtle`, `--sand`, `--lavender`, `--primary`, `--accent`, `--border`, `--input`, `--ring`, `--chart-*`) in `resources/css/app.css` and `theme-color` / `body` selection colors in `resources/views/app.blade.php`.
  - Updated UI primitives (`button.tsx`, `input.tsx`, `checkbox.tsx`, `dialog.tsx`) and aligned the `violet` calendar token & fallback in `resources/js/lib/fc-colors.ts` to `#7743DB` while preserving all 8 Regional FC color keys and semantic status indicators (`emerald`, `amber`, `rose`).
  - Migrated all pages, layouts, shared components, modals, and Recharts visualizations (`#3D236B`, `#7743DB`, `#C3ACD0`, grid `#E5D9CC`, ticks `#6E627A`) to the new semantic palette across `AuthenticatedLayout.tsx`, `EditorialCalendar.tsx`, `PageHeader.tsx`, `EmptyState.tsx`, `ViewModeToggle.tsx`, `auth/login.tsx`, `Feedback/GuestPortal.tsx`, `Profile/Index.tsx`, `Head/*`, `Wilayah/*`, `Lead/*`, `Events/*`, `Attendance/Index.tsx`, `FeedbackData/Index.tsx`, and `Members/Index.tsx` (zero logic or layout structure changes).
  - Synced color system documentation in `docs/DESIGN.md` and the single color-theme guideline in `AGENTS.md`.

### Removed
- **Duplicate Dashboard Calendars:**
  - Removed `EditorialCalendar` sections and calendar payload props (`calendarMonth`, `calendarEvents`, scope/birthday calendar params) from `HeadDashboardController` / `Head/Dashboard.tsx`, `WilayahDashboardController` / `Wilayah/Dashboard.tsx`, and `LeadDashboardController` / `Lead/Dashboard.tsx` (replaced on `/lead` with a `"Kalender & Acara"` link to `/events`).

---

## [0.2.0] - 2026-12-23 — 3-Level Hierarchy, Done Event Locking, 4-Dimension Feedback & Tiered Directory

### Added
- **3-Level FC Hierarchy (`Head Depart FC` → `Leader Wilayah FC` → `Leader Rayon FC`):**
  - Added `wilayahs` table, `App\Models\Wilayah`, and nullable `wilayah_id` + `has_served_as_rayon_leader` columns (`database/migrations/2026_12_23_000001_create_wilayahs_and_upgrade_fc_hierarchy.php`).
  - Added `Leader Wilayah FC` dashboard at `/wilayah` (`WilayahAnalyticsService`, `WilayahDashboardController`, `pages/Wilayah/Dashboard.tsx`, `RayonManagerSection.tsx`) with Rayon CRUD, leader assignment/revocation/password reset, calendar, 4 comparative charts, and Top 5 Rayon leaderboard.
  - Added `WilayahManagementAction` and `WilayahManagementController` enforcing that only users who currently serve or previously served as `Leader Rayon FC` can be promoted to `Leader Wilayah FC`.
  - Added `EnsureLeaderWilayahOrHead` and `EnsureCanManageMembers` middleware.
  - Added `tests/Feature/WilayahAndRayonHierarchyTest.php`.
- **4-Dimension Anonymous Feedback Schema:**
  - Added `App\Enums\WordUnderstanding` and `App\Enums\AtmosphereFeeling` enums with dynamic follow-up prompt copy.
  - Added migration `2026_12_23_000002_redesign_feedbacks_table_remove_star_rating.php` replacing `rating`/`category`/`message` with `word_understanding`, `word_explanation`, `atmosphere_feeling`, `atmosphere_explanation`, `suggestion_critique`, and `prayer_request`.
  - Added dimension breakdown bars and underline filter tabs (`Semua`, `Firman`, `Penerimaan`, `Saran & Kritik`, `Prayer & Care`) on `/feedback-data` (`FeedbackDataController`, `pages/FeedbackData/Index.tsx`).
- **Header, Footer & App Version:**
  - Added `'version' => env('APP_VERSION', '0.2.0')` in `config/app.php` shared via `HandleInertiaRequests` alongside `auth.unreviewedFeedbackCount`.
  - Added role/Wilayah/Rayon header context, amber unread Feedback indicator dot for `Leader Rayon FC`, desktop Radix `DropdownMenu` account menu, and global footer displaying History Maker branding, quick links, and `v{appVersion}` (`resources/js/layouts/AuthenticatedLayout.tsx`).

### Changed
- **Event Status Lifecycle & Immutability (`/events`):**
  - Renamed `EventStatus` strictly to `Draft`, `Published`, and `Done` (removed parenthetical descriptions).
  - Enforced `scheduled_at >= now()` when creating new events (`EventController::store`, `min` attribute on `pages/Events/Index.tsx`).
  - Enabled highlight photo uploads while `Published` (`EventController::uploadPhotos`, `ManageEventTab.tsx`).
  - Added Radix confirmation dialog before changing status to `Done`, and enforced permanent read-only lock (`403` on all backend mutations, read-only banner and disabled inputs on `Show.tsx`, `AttendanceTab.tsx`, `FeedbackTab.tsx`, `ManageEventTab.tsx`).
- **Tiered Member Directory (`/members`):**
  - Opened `/members` to `Head Depart FC`, `Leader Wilayah FC`, and `Leader Rayon FC` with explicit scope isolation, Wilayah/Rayon filters and transfers, `Leader Wilayah FC` / `Leader Rayon FC` promotions, Head-only bootstrap `has_served_as_rayon_leader` & `is_fu_team` toggles, and tiered password resets (`MemberManagementController`, `pages/Members/Index.tsx`).
- **Head & Lead Dashboards:**
  - Upgraded `/head` (`HeadFcAnalyticsService`, `HeadDashboardController`, `pages/Head/Dashboard.tsx`, `WilayahManagerSection.tsx`) to aggregate across Wilayahs and Rayons with `COUNT(DISTINCT)` and `Top 5 Wilayah`.
  - Upgraded `/lead` (`LeadFcAnalyticsService`, `LeadDashboardController`, `pages/Lead/Dashboard.tsx`) to support `Head Depart FC` and `Leader Wilayah FC` switchers while removing star-rating progression charts.
- **Terminology & Seed Data:**
  - Replaced `leader_fc` with `leader_rayon_fc` and removed all `"Co-Leader"` / `"Wakil Leader"` titles across code, seeders, UI, and tests (`AppRole`, `DatabaseSeeder`, `ShepherdRadarService`, `Attendance/Index.tsx`, `auth/login.tsx`, `Profile/Index.tsx`).
  - Seeded 8 Wilayahs, 16 Rayons (`FC-1A`–`FC-8B`), and updated demo accounts (`HM-HEAD-01`, `HM-LW-01`, `HM-LR-01`, `HM-LR-02`, `HM-M1-01`, `HM-FU-01`).
- **Documentation & Tests:**
  - Updated all 6 existing feature tests to match the v0.2.0 schema, routes, and permissions (`17` Pest tests, `296` assertions).
  - Synced `AGENTS.md`, `README.md`, `docs/ARCHITECTURE.md`, and `docs/DESIGN.md`.

### Fixed
- Fixed `AttendanceAnalyticsController` calling stale `$actor->canManageOwnFamilyCare()` instead of `$actor->canManageOwnRayon()`.

### Removed
- Removed star rating columns, `FeedbackCategory` enum, rating progression chart on `/lead`, and `FamilyCareManagementController` / `FamilyCareManagerSection.tsx` (replaced by `WilayahManagementController` & `WilayahManagerSection.tsx` + `RayonManagementController` & `RayonManagerSection.tsx`).
- Removed `"Co-Leader"` / `"Wakil Leader"` labels and Unicode emoji from `Events/Show.tsx` WhatsApp share template.

---

## [0.1.0] - 2026-12-22 — Initial Family Care (FC) Platform Release (Phases 0–6)

### Added
- **Phase 0 — Stack & cPanel-Native Foundation:**
  - Scaffolded application on **PHP 8.4**, **Laravel 13**, **Inertia.js v3**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui (Radix)**, **Recharts**, **TanStack Table v9**, **`date-fns` v4**, **Spatie Permission v8**, **Spatie Activitylog v5**, and **Pest v4**.
  - Configured Calm Editorial Warm Neutral theme tokens (`resources/css/app.css`), `Asia/Jakarta` timezone, `id` locale, cPanel-native database drivers (`sessions`, `cache`, `jobs`), and History Maker brand assets (`public/img/logoHM.png`).
  - Enabled `Model::preventLazyLoading(! app()->isProduction())` in `AppServiceProvider`.
- **Phase 1 — UUID Database Schema, Multi-Role RBAC & Phone/ID Authentication:**
  - Created UUID-based migrations for `family_cares`, `users`, `family_care_membership_histories`, `event_types`, `events`, `event_photos`, `event_attendances`, `feedbacks` (100% anonymous — no `user_id`, IP, or user-agent), and UUID-customized Spatie Permission & Activitylog tables.
  - Added domain enums (`AppRole`, `EventStatus`, `AttendanceStatus`, `FeedbackCategory`, `MembershipChangeReason`) supporting 5 roles (`head_depart_fc`, `leader_fc`, `member_fc`, `participant`, `fu_team`) with multi-role assignments.
  - Implemented `PhoneNormalizer` (E.164 `628xxx`), `MemberCodeGenerator` (`HM-YYYY-XXXX`), whitelist login via Phone or Member ID (`LoginRequest`, `AuthenticatedSessionController`, `pages/auth/login.tsx`), and explicit RBAC middleware.
  - Built `RoleSeeder` and `DatabaseSeeder` seeding FC 1–8 Semarang, multi-role members, participants, FU Team, sample events, attendances, and feedbacks.
- **Phase 2 — Mobile-First Shell, Profile & Head FC Management:**
  - Built Mobile-First `AuthenticatedLayout.tsx`, `/profile`, and Head FC management actions/UI.
- **Phase 3 — Member Directory & 4-Tab Event Hub:**
  - Built `/members`, `/events`, and `/events/{event}` with PHP GD `< 300KB` image compression, 1-click attendance check-in, and Quick-Add Participant.
- **Phase 4 — Attendance Analytics, Shepherd Radar & Anonymous Feedback:**
  - Built `/attendance`, `/feedback-data`, and public `/feedback` portal.
- **Phase 5 — Mobile-First Editorial Calendar & Lead FC Dashboard:**
  - Built `CalendarFeedService`, `LeadFcAnalyticsService`, `EditorialCalendar.tsx`, and `/lead`.
- **Phase 6 — Head Depart FC Command Center & Production Hardening:**
  - Built `HeadFcAnalyticsService`, `/head`, and hourly expired feedback PIN cleanup scheduler in `routes/console.php`.
- Project documentation suite in English: `README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, and `CHANGELOG.md`.

### Removed
- Pruned unused Laravel React starter-kit scaffolding to keep the codebase clean and cPanel-native.
