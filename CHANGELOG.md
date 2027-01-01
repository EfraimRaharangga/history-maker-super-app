# Changelog

All notable changes to **History Maker Super App** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Every code, schema, configuration, UI, or documentation change MUST append an entry here per [`AGENTS.md`](AGENTS.md).

---

## [Unreleased]

---

## [0.8.0] - 2027-01-01 — Quick Participant Promotion & Restricted Leader Member Editing

### Added
- **Shared Quick Promotion Endpoint (`routes/web.php`, `app/Http/Controllers/Members/MemberManagementController.php`):**
  - Added `POST /members/{member}/promote` (`members.promote`) scoped under `EnsureCanManageMembers` with strict `canActorMutateTarget()`, `Participant`-only role guard (`403`), required Rayon assignment check, mandatory unique normalized WhatsApp phone, atomic `DB::transaction` role promotion (`participant` -> `member_fc` preserving `fu_team`), `family_care_membership_histories` audit (`Promoted`), and automatic 24-hour `activation_invite` session flash.
- **Reusable Promotion Modal (`resources/js/components/shared/PromoteParticipantModal.tsx`):**
  - Added mobile-first keyboard-safe bottom-sheet modal (`DialogContent mobileSheet` + `useVisualViewportInset`) supporting 1-click confirmation when WhatsApp is already saved and a single required `Nomor WhatsApp` input when missing.
- **Attendance Promotion Flag (`app/Services/FamilyCare/ShepherdRadarService.php`):**
  - Added `can_promote` boolean on `shepherdRadar` and `matrixRows` items using already eager-loaded `roles` (zero N+1 queries).
- **Feature Tests (`tests/Feature/MemberPromotionAndEditRestrictionsTest.php`):**
  - Covered promotion success with/without existing phone, duplicate phone rejection, missing Rayon rejection, `403` out-of-scope & non-Participant guards, Leader update restriction across all 3 leader tiers, owner `/profile` editing, and `/attendance` payload fields.

### Changed
- **Quick Promotion UI (`resources/js/pages/Members/Index.tsx`, `resources/js/pages/Attendance/Index.tsx`):**
  - Wired `<PromoteParticipantModal />` on `/members` (mobile card, desktop table row, and Detail modal footer) and `/attendance` (`Participant — Top 5 Paling Rajin` button and subtle `Promosikan` link in the sticky matrix name column), plus `<AccountLinkShareModal />` on `/attendance` for instant activation link sharing.
- **Members Edit Modal (`resources/js/pages/Members/Index.tsx`):**
  - Removed `email`, `birth_date`, `instagram_handle`, `district`, `sub_district`, and `address` inputs (plus unused combobox imports) from the Edit modal and added an informational note that personal fields are self-managed on `/profile`, keeping them read-only in the Detail modal.
- **Existing Feature Tests (`tests/Feature/ProfileInstagramAndAddressTest.php`, `tests/Feature/MembersAndEventsTest.php`):**
  - Updated assertions to match the new policy where Leaders cannot overwrite personal fields or direct passwords through `members.update`.
- **Release Version Bump (`0.8.0`):** Updated default app version from `0.7.1` to `0.8.0` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `resources/js/pages/Landing/Index.tsx`, `AGENTS.md`, and `README.md`.

### Security
- **Restricted Leader Member Editing (`app/Http/Controllers/Members/MemberManagementController.php`):**
  - Removed `email`, `birth_date`, `instagram_handle`, `district`, `sub_district`, `address`, and direct `password` from `update()` validation and persistence so payloads containing those fields are completely ignored; personal data is editable exclusively by the account owner via `/profile`, and password resets use one-time 1-hour reset links.

---

## [0.7.1] - 2026-12-29 — Landing Page Theme Toggle

### Added
- **Landing Page Dark/Light Mode Toggle (`resources/js/pages/Landing/Index.tsx`):** Added an accessible theme toggle button (`Sun`/`Moon`, `h-11 w-11 sm:h-9 sm:w-9`) in the public header backed by `useAppPreferences()` and `resolveIsDark()`, syncing with `localStorage` (`hm_app_preferences`) and OS `prefers-color-scheme: dark` when set to `system`.

### Changed
- **Release Version Bump (`0.7.1`):** Updated default app version from `0.7.0` to `0.7.1` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `resources/js/pages/Landing/Index.tsx`, `AGENTS.md`, and `README.md`.

---

## [0.7.0] - 2026-12-29 — Public Landing Page, PWA Install Flow & Privacy-Safe Event Shelf

### Added
- **Public Landing Page Controller & Route (`app/Http/Controllers/Public/LandingPageController.php`, `routes/web.php`):**
  - Replaced guest redirect on `/` with a dedicated public Landing Page (`Landing/Index`) while keeping authenticated users redirecting to `defaultHomeRouteName()` (`/home`, or `/profile` for `FU Team`).
  - Synced active scheduled `HomeBanner` items (max 4) with strict `link_url` sanitization (external `http(s)://` and public `/feedback`, `/login` only; internal auth paths sanitized to `null`).
  - Exposed at most 8 `Published` (upcoming first) and recent `Done` events using an allow-list of public-safe fields only (`id`, `title`, `status`, `status_label`, `event_type_name`, `scheduled_at`, `event_date_formatted`, `poster_url`, `family_care_name`, `family_care_code`, `wilayah_name`, `color_token`). Strictly excludes `Draft` events, `internal_meetings`, highlight photos, locations, descriptions, devotions, RSVP, attendance counts, PINs, and personal member data.
  - Added optional `APP_ANDROID_APK_URL` (`config/app.php` `'android_apk_url'`, `.env.example`) passed to the Landing Page install dialog when configured.
- **Public Landing UI (`resources/js/pages/Landing/Index.tsx`, `resources/js/data/landing-content.ts`, `resources/js/types/index.ts`):**
  - Added sticky public header with `History Maker Super App` branding, `Download App` button (auto-hidden in `standalone` mode), and `Login` primary button (`>= 44px` mobile touch targets).
  - Implemented 5 editorial mobile-first sections (Light & Dark Mode): Hero (banner carousel 16:9 or warm editorial fallback), **Apa itu History Maker**, reused **Visi & Misi History Maker**, **Tema Tahun Ini (`Culture Shapers`, Matius 5:16 & Roma 12:2)**, and horizontal **Acara FC Terbaru** shelf with lightweight preview dialog and `Login untuk Detail Lengkap` CTA.
  - Added public footer with `Isi Feedback Anonim`, `Login`, and monospace `v{appVersion}`.
- **Reusable Vision & Mission Component (`resources/js/components/shared/VisionMissionContent.tsx`):**
  - Extracted interactive Vision tooltips and 3 Mission Pillars from `VisionMission/Index.tsx` so `/` and `/visi-misi` share one source of truth with zero duplication.
- **PWA Install Hook (`resources/js/hooks/use-pwa-install.ts`):**
  - Detects `standalone` mode, iOS Safari (2-step Add to Home Screen guide dialog), Android/desktop `beforeinstallprompt` native install trigger, and optional APK download link without modifying deployment PWA assets in `public/`.
- **Feature Tests (`tests/Feature/PublicLandingPageTest.php`):**
  - Covered guest `200` Landing render, authenticated role redirects, strict public event allow-list privacy (no `draft`, `internal_meetings`, `feedback_pin`, `location`, `description`, attendance, RSVP, or member data), banner sync & link sanitization, empty-banner fallback, and `android_apk_url` config passthrough.

### Changed
- **Release Version Bump (`0.7.0`):** Updated default app version from `0.6.0` to `0.7.0` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `AGENTS.md`, and `README.md`.
- **Refactored Vision & Mission Page (`resources/js/pages/VisionMission/Index.tsx`):** Reused `<VisionMissionContent />`.

---

## [0.6.0] - 2026-12-29 — Dark Mode, Home Shortcuts (Max 8 Slots) & Display Preferences

### Added
- **Warm Plum-Charcoal Dark Mode (`resources/css/app.css`, `resources/views/app.blade.php`):**
  - Added `@custom-variant dark (&:where(.dark, .dark *));`, `color-scheme: light` / `dark`, dynamic `--chart-1..5` CSS variables, and a WCAG AA `.dark` palette (`#16121C` canvas, `#1F1A27` card/popover, `#282233` secondary/sand, `#A47BF5` primary with `#140E1D` primary-foreground) active globally across authenticated and public pages.
  - Added an inline anti-FOUC `<script>` inside `<head>` of `resources/views/app.blade.php` reading `localStorage` key `hm_app_preferences` (default `'system'`) to apply `.dark` and update `<meta name="theme-color">` (`#16121C` / `#FFFBF5`) before CSS/React mount.
- **Zero-Migration Device Display Preferences (`resources/js/lib/preferences.ts`, `resources/js/hooks/use-app-preferences.ts`):**
  - Added typed `localStorage` preference store (`theme`, `showHomeCalendar`, `showHomeBanner`) with SSR-safe `try/catch`, strict JSON sanitization, `resetAppPreferences()`, cross-tab `storage` sync, in-tab custom event sync, and OS `prefers-color-scheme: dark` listener initialized in `resources/js/app.tsx`.
- **Max 8 Shortcut Slots Helper (`resources/js/lib/shortcuts.ts`):**
  - Added `MAX_SHORTCUT_SLOTS = 8` and `partitionShortcutTiles()` enforcing at most 8 shortcut slots (`7` priority icons + mandatory 8th `Lainnya` trigger opening a full-width mobile bottom sheet when items `> 8`).
- **Display Preferences UI (`resources/js/pages/Profile/Index.tsx`):**
  - Added inline `#pengaturan-tampilan` section with a 3-option theme segmented control (`Terang`, `Gelap`, `Ikuti Perangkat`), Home visibility switches (`Kalender di Beranda` for `Head Depart FC`, `Banner Beranda` for roles with `/home`), and a direct `Reset Pengaturan Tampilan` button with brief status feedback.

### Changed
- **Release Version Bump (`0.6.0`):** Updated default app version from `0.5.3` to `0.6.0` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `AGENTS.md`, and `README.md`.
- **Home `Kalender` Shortcut & Display Preferences Integration (`resources/js/pages/Home/Index.tsx`):**
  - Removed the separate `Kalender` button from the `/home` context bar for `Leader Rayon FC` and moved `Kalender` (`CalendarDays`) into the shortcut icon grid (5 icons: `Acara`, `Meet Internal`, `Kalender`, `Absensi`, `Feedback`).
  - Applied `partitionShortcutTiles(shortcuts)` with a `Lainnya` (`LayoutGrid`) mobile bottom-sheet overflow drawer.
  - Wired `useAppPreferences()` so `showHomeBanner` and `showHomeCalendar` cleanly collapse Home sections without leaving empty spacing while keeping the `Kalender` shortcut tile accessible.
- **Header Quick Link (`resources/js/layouts/AuthenticatedLayout.tsx`):**
  - Added `Pengaturan Tampilan` (`SunMoon`) quick links pointing to `/profile#pengaturan-tampilan` in both desktop account dropdown and mobile 3-dot menu.
- **Recharts & Hardcoded Light-Mode Color Audit (`resources/js/`):**
  - Migrated all 5 Recharts components (`AttendanceTrendChart.tsx`, `LeadAttendanceChart.tsx`, `HeadFeedbackChart.tsx`, `HeadAnalyticsCharts.tsx`, `WilayahAnalyticsCharts.tsx`) to semantic CSS variables (`var(--border)`, `var(--muted-foreground)`, `var(--popover)`, `var(--ink)`, `var(--foreground)`, `var(--secondary)`, `var(--chart-1..3)`).
  - Updated `fc-colors.ts` (all 8 chips), `EditorialCalendar.tsx`, `CreateActionFab.tsx`, `dialog.tsx`, `AccountLinkShareModal.tsx`, `FilterSheetModal.tsx`, `ErrorBoundary.tsx`, `AuthenticatedLayout.tsx`, `Attendance/Index.tsx` (sticky opaque matrix column), `Home/Index.tsx`, `Events/*`, `InternalMeetings/*`, `Members/Index.tsx`, `Profile/Index.tsx`, `FeedbackData/Index.tsx`, `FeedbackAnalyticsView.tsx`, `Head/*`, `Wilayah/*`, `login.tsx`, `GuestPortal.tsx`, `ActivateAccount.tsx`, and `ResetPasswordLink.tsx` with semantic tokens and WCAG AA `dark:` utilities.
- **Guardrail Documentation (`AGENTS.md`, `docs/DESIGN.md`):**
  - Documented the **Max 8 Shortcut Slots** rule (`7 + Lainnya` mobile bottom-sheet) in `AGENTS.md` and `docs/DESIGN.md`, and recorded `v0.6.0` in `AGENTS.md`.

---

## [0.5.3] - 2026-12-29 — Keyboard-Safe Bottom Sheets, Uniform Filter Modals, Searchable Area Combobox & Minimalist Copy

### Added
- **Mobile Virtual Keyboard Viewport Hook (`resources/js/hooks/use-visual-viewport-inset.ts`):** Tracks `window.visualViewport` (`resize` & `scroll`) on compact screens (`< 640px`) to lift bottom sheets above the soft keyboard, cap `maxHeight`, and auto-scroll focused inputs into view.
- **Uniform Filter Modal/Sheet (`resources/js/components/shared/FilterSheetModal.tsx`):** Reusable `FilterTriggerButton` (`SlidersHorizontal`, active violet dot & count), removable `ActiveFilterChips`, and `FilterSheetModal` (`mobileSheet` bottom sheet on mobile, centered modal on desktop, `Reset filter` & `Terapkan`).
- **Searchable Inline Area Combobox (`resources/js/components/shared/AreaCombobox.tsx`):** Replaces native `<datalist>` inputs with a touch-friendly inline searchable dropdown showing choices immediately on tap, cascading `Kelurahan / Desa` from selected `Kecamatan`, and offering Title-Case custom entry (`"Gunakan area lain: ..."`). Added `ALL_SUB_DISTRICT_NAMES`, `isKnownDistrict()`, `normalizeAreaName()`, and A–Z sorting in `resources/js/data/semarang-areas.ts`.

### Changed
- **Release Version Bump (`0.5.3`):** Updated default app version from `0.5.2` to `0.5.3` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `AGENTS.md`, and `README.md`.
- **Uniform Filter Modal Rollout:** Applied `FilterSheetModal`, `FilterTriggerButton`, and `ActiveFilterChips` across `Events/Index.tsx`, `InternalMeetings/Index.tsx`, `Members/Index.tsx`, `FeedbackData/Index.tsx`, `FeedbackAnalyticsView.tsx` (`/head/feedback` & `/wilayah/feedback`), `Attendance/Index.tsx`, `Calendar/Index.tsx`, and the inline calendar on `Home/Index.tsx` (preserving all query parameters and single-dropdown dashboard context switchers).
- **Area Combobox Integration:** Replaced `<datalist>` Kecamatan & Kelurahan fields with cascading `AreaCombobox` in `Profile/Index.tsx` (`Alamat Domisili` bottom sheet) and `Members/Index.tsx` (`Edit Anggota` dialog).
- **Minimalist Copy & Brand Rename (`"History Maker Super App"`):**
  - Renamed `"Family Care Hub"` to **`History Maker Super App`** in `login.tsx`, `AuthenticatedLayout.tsx` footer, `resources/views/app.blade.php` meta description, and `resources/js/app.tsx` fallback title.
  - Removed redundant technical parentheticals (`(PIN 4-Digit)`, `(PIN 4-Digit · 24 Jam)`, `(Participant)`, and related PIN sub-copy) across `login.tsx`, `FeedbackTab.tsx`, `GuestPortal.tsx`, `AuthenticatedLayout.tsx`, `FeedbackData/Index.tsx`, `Events/Show.tsx`, and `AttendanceTab.tsx`.
- **Design System & Guardrails Docs:** Documented Mobile-Safe Bottom Sheets, Uniform Filter Modals, Searchable `AreaCombobox`, and Minimalist Copy / `"History Maker Super App"` branding in `docs/DESIGN.md` and `AGENTS.md`.

### Fixed
- **Full-Width Mobile Bottom Sheets (No Left Shift / Right Gap):** Fixed `DialogContent` (`mobileSheet` prop) in `resources/js/components/ui/dialog.tsx` and `SheetContent side="bottom"` in `resources/js/components/ui/sheet.tsx` to enforce `w-full inset-x-0 bottom-0` and `visualViewport` keyboard offset, migrating all ad-hoc bottom dialogs in `InternalMeetings/Create.tsx`, `Events/Create.tsx`, `CreateActionFab.tsx`, `Events/Index.tsx`, and `InternalMeetings/Index.tsx`.

---

## [0.5.2] - 2026-12-28 — Navigation Submenu Layanan & Home Shortcuts Alignment

### Changed
- **Release Version Bump (`0.5.2`):** Updated default app version from `0.5.1` to `0.5.2` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `AGENTS.md`, and `README.md`.
- **Submenu `Layanan` & Member `Acara` Link (`resources/js/layouts/AuthenticatedLayout.tsx`):**
  - Kept `Home` as a direct 1-tap link to `/home` and preserved total top/bottom navbar slot counts (5 for Leaders, 3 for `Member FC`).
  - Converted slot 3 (`Layanan`, primary icon switched to `Layers`) into a grouped dropdown/mobile sheet for all pure and multi-role Leaders containing **`Acara FC`** (`/events`), **`Meet Internal`** (`/internal-meetings`), and **`Kalender`** (`/calendar`) under **`Jadwal & Kegiatan`**, separated by a hairline divider (desktop) / sentence-case section header (mobile bottom sheet, `min-h-14` touch targets) from **`Evaluasi & Operasional`** (`Absensi`, `Feedback Rayon`/`Feedback`, `Feedback Dept`, or `Feedback Wilayah` per role). Active state now highlights `Layanan` when visiting `/events`, `/internal-meetings`, or `/calendar`.
  - Added a direct **`Acara`** link (`/events`) alongside `Home` for `Member FC` without exposing `Meet Internal` or `Kalender`.
- **4-Icon Shortcut Strip & Context Line (`resources/js/pages/Home/Index.tsx`):**
  - Aligned 1-tap shortcuts (`grid-cols-4`) per role: `Head Depart FC` (`Acara`, `Meet Internal`, `Dashboard`, `Kalender`), `Leader Wilayah FC` (`Acara`, `Meet Internal`, `Dashboard`, `Kalender`), `Leader Rayon FC` (`Acara`, `Meet Internal`, `Absensi`, `Feedback`), and `Member FC` (`Acara`, `Feedback`, `Visi & Misi`, `Profil`).
  - Removed the redundant `+ Meet Internal` link from the top context bar on `/home` while keeping the `Kalender` link for `Leader Rayon FC` and the `Buat` action on the `Meet Internal` shelf header.

### Fixed
- Removed stray `Kelola Banner` (`/head/banners`) item from `Leader Wilayah FC`'s `Dashboard` submenu in `resources/js/layouts/AuthenticatedLayout.tsx` (strictly restricted to `Head Depart FC`).

---

## [0.5.1] - 2026-12-28 — Separated Home/Events, FAB, Add-Details Create Pages, 16:9 Banners, Instagram & Domicile Address

### Added
- **Instagram & Domicile Address Fields (`users`):**
  - Added migration `database/migrations/2026_12_28_000005_add_instagram_and_address_to_users_table.php` adding nullable `instagram_handle` (`string(40)`), `district` (`string(80)`), `sub_district` (`string(80)`), and `address` (`text`) to `users`.
  - Added `App\Support\InstagramHandleNormalizer` (`normalize()`, `isValid()`, `toProfileUrl()`) converting `@username`, spaces, or `instagram.com`/`instagr.am` URLs to lowercase usernames matching `^[a-z0-9._]{1,30}$`, with no OAuth/Meta API calls.
  - Added `instagramUrl()`, `formattedAddress()`, and `googleMapsUrl()` helpers plus automatic normalization hooks on `App\Models\User`.
  - Added static local dataset `resources/js/data/semarang-areas.ts` (`DISTRICT_SUB_DISTRICTS`, `DISTRICT_NAMES`, `getSubDistrictSuggestions()`) covering all 16 Kecamatan of Kota Semarang, surrounding buffer kecamatan, and Kabupaten Grobogan via free-entry `<datalist>` autocomplete.
  - Added **Instagram** and **Alamat Domisili** editable rows and WhatsApp-style bottom `<Sheet>` editors in `resources/js/pages/Profile/Index.tsx` backed by `UserProfileController`.
  - Added clickable member name **Detail Anggota** modal (`<Dialog>`) in `resources/js/pages/Members/Index.tsx` (direct `https://instagram.com/{username}` link, formatted domicile address, **`Cari di Maps`** Google Maps search link, `Chat WA`, and `Edit`) plus optional Instagram & Alamat Domisili fields inside **Edit Anggota** (keeping **Tambah Anggota** strictly at 5 core fields) backed by `MemberManagementController` and updated `MemberDirectoryItem` in `resources/js/types/index.ts`.
  - Added `tests/Feature/ProfileInstagramAndAddressTest.php` covering normalization, profile/member updates, and strict peer `Member FC` privacy (no `address`/`district`/`sub_district` leaked).
- **YouTube Shorts "Add details"-Style Create Pages (`/events/create` & `/internal-meetings/create`):**
  - Added `EventController::create()` (`GET /events/create`, `EnsureLeaderFc`) + `resources/js/pages/Events/Create.tsx` (compact `w-24 aspect-4/5` poster picker, borderless title, hairline `divide-y` editor sheets for `Tanggal & Jam`, `Jenis Acara`, `Lokasi`, collapsible `Info tambahan (opsional)`, and sticky `Simpan sebagai Draft` bar).
  - Added `InternalMeetingController::create()` (`GET /internal-meetings/create`, `Head`/`Leader Wilayah` only) + `resources/js/pages/InternalMeetings/Create.tsx` (`Tanggal & Jam`, `Sasaran Peserta`, `Mode Rapat`, `Tempat / Lokasi` or `Link Meeting`, collapsible `Agenda / Catatan`, and sticky `Simpan sebagai Draft`).
- **WhatsApp-Style FAB (`CreateActionFab`):** Added `resources/js/components/shared/CreateActionFab.tsx` (`bg-primary #7743DB`, white `Plus`, `rounded-2xl`, `bottom-20 right-4 md:bottom-6 md:right-6`) across `/home` (smart role behavior + multi-role chooser sheet), `/events`, and `/internal-meetings`.

### Changed
- **Release Version Bump (`0.5.1`):** Updated default app version from `0.5.0` to `0.5.1` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `AGENTS.md`, and `README.md`.
- **Banner Aspect Ratio `16:9` & Cleaner `/home`:** Changed banner carousel (`resources/js/components/home/HomeBannerCarousel.tsx`) and Head preview (`resources/js/pages/Head/Banners.tsx`) to `aspect-video` (`16:9`), and removed the `Kelola Banner` shortcut link from `resources/js/pages/Home/Index.tsx` (`Head Depart FC` accesses `/head/banners` via the `Dashboard` submenu).
- **Separated `/home` from Dedicated `/events` & `/internal-meetings`:**
  - Updated `User::defaultHomeRouteName()` to `'home.index'` (`/home` -> `EventController::home()` -> `resources/js/pages/Home/Index.tsx`), redirected `/events/all` to `/events`, and updated `AuthenticatedLayout.tsx` + back links.
  - Rebuilt `EventController::index()` & `resources/js/pages/Events/Index.tsx` and `InternalMeetingController::index()` & `resources/js/pages/InternalMeetings/Index.tsx` with sticky search + `SlidersHorizontal` filter sheet (active dot & chips), horizontal scrollable `Mendatang` | `Draft` (managers only) | `Selesai` tabs, month-grouped compact editorial rows on mobile (`< md`, `min-h-[72px]`, `64x64` poster or `#F7EFE5` date box, `6px` status dot, RSVP status tag on `Published`), desktop 2–3 col grid, `EmptyState` with `Reset filter`, and 25/page pagination.
- **Calm RSVP Confirmation UX (`Events/Show.tsx`):** Replaced instant `Hapus jawaban` button with a calm 1-line status row (`6px` green/amber dot + saved reason) and **`Ubah`** button once answered; edit mode lets users switch between `Hadir` and `Berhalangan` without exposing a one-tap delete button in UI (backend `DELETE` endpoint kept intact).
- Updated feature tests (`AuthAndRbacTest`, `AccountActivationTest`, `PasswordResetLinkTest`, `HomeBannersTest`, `HomeShelfRedesignTest`, `LeadDashboardAndCalendarTest`, `InternalMeetingsTest`, `MembersAndEventsTest`) for `/home`, `/events`, `/events/create`, `/internal-meetings`, and `/internal-meetings/create`.

### Removed
- Removed replaced `resources/js/pages/Events/All.tsx` page (merged into `/events`).

### Security
- Added `home.*` and `events.create` to `noindex, nofollow` in `resources/views/app.blade.php`, `Disallow: /home` + `Disallow: /events/create` in `public/robots.txt`, and `->whereUuid(...)` route constraints on `/events/{event}` and `/internal-meetings/{internalMeeting}`.
- Preserved strict domicile address privacy: `address`, `district`, and `sub_district` are never shared through `HandleInertiaRequests` or `/events/{event}` to peer `Member FC` users.

---

## [0.5.0] - 2026-12-28 — Mobile-First Home Shelf Redesign, Banner Carousel, Meet Internal & Authenticated RSVP

### Added
- **Home Banner Carousel & Head CRUD (`/head/banners`):**
  - Added migration `database/migrations/2026_12_28_000004_create_home_banners_table.php` (`home_banners`), `App\Models\HomeBanner` (`scopeActiveNow()`), `App\Actions\Media\CompressBannerImageAction` (pure PHP GD, EXIF-rotated, `< 300KB`), `App\Http\Controllers\Head\BannerManagementController`, and `resources/js/pages/Head/Banners.tsx` (strictly `Head Depart FC`).
  - Added `resources/js/components/home/HomeBannerCarousel.tsx` (max 4 active slides, `16:7`, `rounded-xl`, swipe + dot indicators + 6s auto-slide respecting `prefers-reduced-motion`, auto-collapse when empty).
- **Dedicated `/calendar`, `/events/all`, and `/internal-meetings` Pages:**
  - Added `App\Http\Controllers\Calendar\CalendarController` (`GET /calendar`) & `resources/js/pages/Calendar/Index.tsx` (strictly `Head`, `Leader Wilayah`, `Leader Rayon`; `403` for `Member FC` & `FU Team`).
  - Added `EventController::all()` (`GET /events/all`) & `resources/js/pages/Events/All.tsx` preserving full Wilayah/Rayon filters, Event Type filter, search, and 25/page pagination (registered before `/events/{event}`).
  - Added `InternalMeetingController::index()` (`GET /internal-meetings`) & `resources/js/pages/InternalMeetings/Index.tsx` with search, `Akan Datang`/`Selesai` tabs, pagination, and creation modal.
  - Added `resources/js/components/home/HorizontalShelf.tsx` for horizontal snap shelves with desktop `<` `>` arrows and `Lihat semua` links.
  - Added `tests/Feature/HomeBannersTest.php` and `tests/Feature/HomeShelfRedesignTest.php`.
- **Meet Internal (Rapat Leader) terpisah dari Acara & Analitik FC:**
  - Added migration `database/migrations/2026_12_28_000001_create_internal_meetings_and_event_rsvps_tables.php` creating `internal_meetings` and `internal_meeting_attendances` (UUID PKs, soft deletes, composite indexes; never stored inside `events`, keeping `Event::scopeHeldMeets()` and all FC analytics 100% isolated).
  - Added `App\Enums\InternalMeetingScope` (`wilayah_rayons`, `head_wilayah`, `head_all_leaders`), `App\Models\InternalMeeting`, `App\Models\InternalMeetingAttendance`, and `App\Services\FamilyCare\InternalMeetingAudienceService` (distinct by `users.id`, including active `Head Depart FC` on Head-scope rosters and explicit tenant scoping).
  - Added `App\Http\Controllers\InternalMeetings\InternalMeetingController` and 6 routes (`internal-meetings.*`) in `routes/web.php` supporting equal-leader co-management per scope, default `Draft`, forward-only `Publish` / `Tandai Done`, immutable `403` once `Done`, and 1-click attendance for invited leaders only.
  - Added `resources/js/pages/InternalMeetings/Show.tsx` and integrated `Acara FC` | `Meet Internal` tabs below the calendar in `resources/js/pages/Events/Index.tsx`, dynamic **`Buat Meet Internal`** button/modal, and `internal_meeting` calendar rendering in `EditorialCalendar.tsx` via `CalendarFeedService::getInternalMeetingsForMonth()`.
  - Added `tests/Feature/InternalMeetingsTest.php`.
- **Format Rapat (`Offline` / `Online`) pada Meet Internal:**
  - Added `database/migrations/2026_12_28_000002_add_meeting_mode_to_internal_meetings_table.php` (`meeting_mode`, default `'offline'`), `App\Enums\MeetingMode`, and `meeting_mode` cast/default on `App\Models\InternalMeeting`.
  - Exposed `meeting_mode` & `meeting_mode_label` across `InternalMeetingController`, `EventController`, `CalendarFeedService`, and `resources/js/types/index.ts`.
  - Added 2-option **`Format Rapat`** (`Offline` | `Online`) selector in the **Buat Meet Internal** modal (`resources/js/pages/Events/Index.tsx`) and edit form (`resources/js/pages/InternalMeetings/Show.tsx`), dynamically switching the input label between **`Tempat / Lokasi`** (`Offline`) and **`Link Meeting (Opsional)`** (`Online`), plus mode indicators across `/events` cards, detail header, and `EditorialCalendar.tsx`.
  - Extended `tests/Feature/InternalMeetingsTest.php` for `offline`/`online` validation, updates, and Inertia props.
- **RSVP Acara FC (Khusus User Login):**
  - Added `event_rsvps` table in `database/migrations/2026_12_28_000001_create_internal_meetings_and_event_rsvps_tables.php`, `App\Enums\EventRsvpResponse` (`going`, `declined`), `App\Models\EventRsvp`, and `Event::rsvps()` relation.
  - Added `App\Http\Controllers\Events\EventRsvpController` (`PUT /events/{event}/rsvp` & `DELETE /events/{event}/rsvp`) strictly scoped to active members of the event's `family_care_id` during `Published` status (`403` on `Draft`, `Done`, cross-Rayon, pure Head, pure Leader Wilayah; never writes to `event_attendances`).
  - Added calm **`Konfirmasi kehadiran Anda`** (`Saya Hadir` / `Berhalangan` + `Hapus jawaban`) controls in `resources/js/pages/Events/Show.tsx` (hiding total counts from regular `Member FC`) and unboxed RSVP summary strip + filter tabs (`Sudah Hadir`, `Konfirmasi Hadir`, `Berhalangan`, `Belum Jawab`, `Semua`) + inline RSVP indicators in `resources/js/pages/Events/Partials/AttendanceTab.tsx`.
  - Added `tests/Feature/EventRsvpTest.php`.
- **Alasan Wajib pada RSVP `Berhalangan` & Tombol Langsung `Chat WA`:**
  - Added migration `database/migrations/2026_12_28_000003_add_decline_reason_to_event_rsvps_table.php` (`decline_reason` nullable `string(300)`), added `'decline_reason'` to `EventRsvp::$fillable`, and enforced `required|min:3|max:300` when `response === 'declined'` in `EventRsvpController::update()` (automatically resetting `decline_reason` to `null` when switching back to `going`).
  - Added inline **`Alasan Berhalangan`** textarea + character counter + `Ubah alasan` controls in `resources/js/pages/Events/Show.tsx` (`Saya Hadir` remains 1-click).
  - Exposed `myRsvpDeclineReason`, `rsvp_decline_reason`, and pre-filled `rsvp_whatsapp_url` (via `PhoneNormalizer::toWhatsAppUrl()`) in `EventController::show()`, rendered inline decline reasons and mobile-friendly **`Chat WA`** buttons on `Belum Jawab` and `Berhalangan` rows (and matching rows in `Semua`) in `resources/js/pages/Events/Partials/AttendanceTab.tsx`, and extended `tests/Feature/EventRsvpTest.php`.

### Changed
- **Release Version Bump (`0.5.0`):** Updated default app version from `0.4.0` to `0.5.0` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `AGENTS.md`, and `README.md`.
- **Mobile-First Home Shelf Redesign (`/events`):** Replaced the hero header, filter bar, search bar, and tab list in `resources/js/pages/Events/Index.tsx` and `EventController::index()` with a 1-line role/scope context bar, optional banner carousel, role-adaptive 4-icon shortcut strip, Head-only inline `EditorialCalendar`, compact RBAC-scoped `Draft` strip with direct **`Publish`** `<ConfirmDialog>`, and horizontal shelves (`Acara Published`, `Meet Internal`, `Acara Done`). Added `Kelola Banner` to Head Depart FC's `Dashboard` submenu in `AuthenticatedLayout.tsx` and updated `InternalMeetings/Show.tsx` back link to `/internal-meetings`.
- Updated `tests/Feature/LeadDashboardAndCalendarTest.php`, `tests/Feature/InternalMeetingsTest.php`, and `tests/Feature/MembersAndEventsTest.php` for `/calendar`, `/events/all`, and `/internal-meetings`.
- Updated `app/Http/Controllers/Events/EventController.php` and `resources/js/types/index.ts` to expose Meet Internal calendar/list props (strictly empty/hidden for `Member FC` and `FU Team`) and eager-loaded RSVP state/summaries (excluding login-ineligible `Participant` accounts from pending counts).

### Fixed
- Pinned `$member1`'s `birth_date` in `tests/Feature/LeadDashboardAndCalendarTest.php` so random factory birthdays do not collide with the padded February 2026 calendar window during full-suite test runs.

### Security
- Added `calendar.*` and `internal-meetings.*` to `<meta name="robots" content="noindex, nofollow">` in `resources/views/app.blade.php` and `Disallow: /calendar` + `Disallow: /internal-meetings` in `public/robots.txt`.
- Enforced strict URL validation (relative `/...` without `//` or `http://`/`https://` only) on `home_banners.link_url` and `EnsureHeadDepartFc` middleware on all `/head/banners` routes.

---

## [0.4.0] - 2026-12-27 — One-Time Activation & Reset Links, Streamlined Onboarding/Events & Wilayah Feedback Analytics

### Added
- **Wilayah-Scoped Read-Only Feedback Analytics (`/wilayah/feedback`):**
  - Added `App\Http\Controllers\Wilayah\WilayahFeedbackAnalyticsController` reusing `HeadFeedbackAnalyticsService` (strictly locked to own `wilayah_id` for `Leader Wilayah FC`, ignoring `?wilayah_id=` spoof params and hiding `wilayahOptions`; switchable for `Head Depart FC`; 100% read-only and anonymous) and registered `GET /wilayah/feedback` (`wilayah.feedback`) under `EnsureLeaderWilayahOrHead` in `routes/web.php`.
  - Extracted shared `resources/js/components/feedback/FeedbackAnalyticsView.tsx` (broadening `HeadFeedbackChart.tsx` for both Wilayah and Rayon comparison), turned `Head/FeedbackAnalytics.tsx` into a thin wrapper, created `resources/js/pages/Wilayah/FeedbackAnalytics.tsx`, and added navigation entry points in `Wilayah/Dashboard.tsx` and `AuthenticatedLayout.tsx` (adding `exactMatch: true` on `/wilayah`).
  - Added `tests/Feature/WilayahFeedbackAnalyticsTest.php`.
- **Searchable Leader Wilayah Picker (`LeaderCandidatePicker`):** Added `resources/js/components/shared/LeaderCandidatePicker.tsx` (mobile-first `min-h-11` searchable picker by name, `member_code`, role, or origin Rayon) used in both **Buat Wilayah** (with `"Pilih nanti / kosongkan"`) and **Tugaskan Leader Wilayah** in `WilayahManagerSection.tsx` (no "Akun Baru" mode).
- **Dedicated Event Status Transition Endpoint:** Added `PATCH /events/{event}/status` (`events.status.update`) in `routes/web.php` and `EventController::updateStatus()` enforcing strictly forward transitions (`draft -> published` including past-date drafts, and `published -> done` clearing PIN and locking permanently; `403` when already `done`).
- **One-Time 1-Hour Password Reset Links (`/reset-password/{token}`):**
  - Added `purpose` column migration (`database/migrations/2026_12_27_000002_add_purpose_to_account_invitations_table.php`) and `PURPOSE_ACTIVATION` / `PURPOSE_PASSWORD_RESET` constants in `App\Models\AccountInvitation`.
  - Added `App\Actions\Auth\CreatePasswordResetLinkAction` (SHA-256 `token_hash`, 1-hour expiry, leaves existing password and sessions intact until reset completes, invalidates prior unused reset tokens, Copy Link + WhatsApp payload).
  - Added `App\Http\Controllers\Auth\PasswordResetLinkController` (`GET /reset-password/{token}`, `POST /reset-password/{token}`, `POST /reset-password/{token}/logout`) and `resources/js/pages/Auth/ResetPasswordLink.tsx` (1-step reset form with eye toggles, auto-login via `Inertia::location()`, full DB session revocation, friendly `expired`/`used`/`invalid` states, and `authenticated_conflict` notice).
  - Added shared `resources/js/components/shared/AccountLinkShareModal.tsx` for both activation and reset link sharing, plus `tests/Feature/PasswordResetLinkTest.php`.
- **One-Time 24-Hour Account Activation Links:**
  - Added `account_invitations` migration (`database/migrations/2026_12_27_000001_create_account_invitations_table.php`), `App\Models\AccountInvitation` (SHA-256 `token_hash` only, 24h expiry, single-use `used_at`), `User::accountInvitations()`, and `User::isPendingActivation()`.
  - Added `App\Actions\Auth\CreateAccountInvitationAction` (invalidates old unused tokens, generates `Str::random(48)` token hashed with SHA-256, logs audit event without raw token, builds Copy Link + WhatsApp greeting payload).
  - Added `App\Http\Controllers\Auth\AccountActivationController` (`GET /activate/{token}`, `POST /activate/{token}`, `POST /activate/{token}/logout`) and `resources/js/pages/Auth/ActivateAccount.tsx` (1-step password + optional `birth_date`/`email` form, auto-login via `Inertia::location()`, friendly `expired`/`used`/`invalid` states, and `authenticated_conflict` logout notice when opened while signed in).
  - Added `POST /members/{member}/activation-link` (`members.activation-link`) and daily expired invitation pruning in `routes/console.php`.
  - Added `ActivationInvitePayload` and pending activation fields in `resources/js/types/index.ts`, plus `tests/Feature/AccountActivationTest.php`.
- **Password Visibility Toggle on `/login`:** Added an accessible `44px` eye icon toggle button (`Eye` / `EyeOff`) inside the password input on `resources/js/pages/auth/login.tsx` so users can show or hide their password while typing (UI-only local state; no authentication logic changed).

### Changed
- **Release Version Bump (`0.4.0`):**
  - Updated default app version from `0.3.1` to `0.4.0` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `resources/js/layouts/AuthenticatedLayout.tsx`, `AGENTS.md`, and `README.md`.
- **Leader Wilayah FC Self-Assignment as Leader Rayon FC:**
  - Included `leader_wilayah_fc` inside `$candidateLeaders` in `app/Services/FamilyCare/WilayahAnalyticsService.php` (strictly scoped to `$usersInWilayah`).
  - Added `ensureCanAssignAsRayonLeader()` in `app/Http/Controllers/Wilayah/RayonManagementController.php` allowing `Leader Wilayah FC` to assign themselves (preserving `leader_wilayah_fc` multi-role via `CreateFamilyCareAction::attachExistingAsLeader()`) while still blocking `Head Depart FC` and fellow `Leader Wilayah FC` on assignment and preserving strict `ensureCanMutateTargetUser()` on `revokeLeader()`/`resetLeaderPassword()`.
  - Extended `tests/Feature/WilayahAndRayonHierarchyTest.php`.
- **Auto-Generated Wilayah & Rayon Codes + Flexible Note Label:**
  - Made `code` optional in `WilayahManagementController`, `WilayahManagementAction` (`WIL-{n}`), `RayonManagementController`, and `CreateFamilyCareAction` (`FC-{suffix}{A..Z}` fallback `FC-{suffix}-{n}`), preserving existing codes on update and keeping empty Rayon `region` as `null` instead of copying parent Wilayah `region`.
  - Removed `Kode` inputs from Create/Edit modals in `WilayahManagerSection.tsx` and `RayonManagerSection.tsx`, made `Nama Wilayah`/`Nama Rayon` full-width, and relabeled `Sub-Area` to `Catatan / Keterangan (Opsional)` with practical field-note placeholder.
- **Streamlined Event Creation & Header Status Actions:**
  - Defaulted new events in `EventController::store()` and `resources/js/pages/Events/Index.tsx` to `Draft` (with `duration_minutes` defaulting to `90`); removed `Status` and `Durasi (Menit)` from the create modal and `({event.duration_minutes} menit)` from `Events/Show.tsx` header.
  - Added responsive **`Publish`** / **`Tandai Done`** header actions with `<ConfirmDialog>` in `resources/js/pages/Events/Show.tsx`, replaced large `Done` warning banners with a subtle `Lock` icon next to the `Done` status badge, and removed the `Status Acara` dropdown from `ManageEventTab.tsx` (`EventController::update()` always preserves current status).
  - Updated `tests/Feature/MembersAndEventsTest.php` and `tests/Feature/WilayahAndRayonHierarchyTest.php`.
- **Unified Link-Based Password Reset Across `/members`, `/head`, and `/wilayah`:**
  - Replaced manual password input modals in `MemberManagementController::resetPassword()`, `WilayahManagementController::resetLeaderPassword()`, `RayonManagementController::resetLeaderPassword()`, `resources/js/pages/Members/Index.tsx`, `resources/js/pages/Head/Partials/WilayahManagerSection.tsx`, and `resources/js/pages/Wilayah/Partials/RayonManagerSection.tsx` with `<ConfirmDialog>` + `<AccountLinkShareModal />` (1-hour one-time link).
  - Updated `CreateAccountInvitationAction` and `resources/js/types/index.ts` (`ActivationInvitePayload`) with `purpose` and `validity_label`; updated `MembersAndEventsTest`, `ProfileAndFamilyCareManagementTest`, and `WilayahAndRayonHierarchyTest`.
- **Simplified Member Onboarding (`/members`):**
  - Simplified **Tambah Anggota** modal in `resources/js/pages/Members/Index.tsx` to 5 core fields (`Nama Lengkap`, `No. HP`, `Peran di FC`, `Wilayah FC`, `Rayon FC`) with default role `Member FC`, auto-generated `member_code`, automatic `joined_at = today` and `is_active = true`, locked Wilayah/Rayon context displays, and a post-save **Link Aktivasi Siap Dibagikan** modal (Salin Link + Kirim via WhatsApp).
  - Removed `password` and `is_fu_team` checkbox from both Create and Edit modals in `Members/Index.tsx` (preserving existing `fu_team` role on backend and keeping `FU Team` in Head Depart FC's dropdown).
  - Restricted `has_served_as_rayon_leader` confirmation checkbox strictly to `Head Depart FC` when `role === 'leader_wilayah_fc'` (with contextual backend guard in `MemberManagementController::store()`).
  - Automatically issues a 24-hour activation link when promoting a `Participant` to a login-capable role via Edit without a password.
  - Added `"Menunggu aktivasi"` (`pending_activation`) status indicator, status filter option, and **"Buat Ulang Link Aktivasi"** action (replacing `"Reset Sandi"` on unactivated accounts) in `MemberManagementController` and `Members/Index.tsx`.
  - Exposed `flash.activationInvite` in `app/Http/Middleware/HandleInertiaRequests.php`.

### Security
- **Reset Token Isolation & Session Hardening:**
  - Isolated `activation` vs `password_reset` tokens strictly via `where('purpose', ...)` in `AccountActivationController` and `PasswordResetLinkController`, used `lockForUpdate()` inside `DB::transaction`, revoked all DB sessions upon reset completion (while keeping sessions untouched until used), rate-limited `/reset-password/{token}`, added `password-reset.*` to `config/ziggy.php` `public` group and `noindex, nofollow` in `resources/views/app.blade.php`, and disallowed `/reset-password` in `public/robots.txt`.
- **Public Activation Hardening:**
  - Rate-limited `/activate/{token}` routes (`throttle:30,1` GET, `throttle:15,1` POST/logout), used `lockForUpdate()` inside `DB::transaction` to prevent double-use race conditions, invalidated unused invitations on password reset/deactivation/deletion (`ResetUserPasswordAction`, `MemberManagementController`), scoped Ziggy `public` group (`config/ziggy.php`), added `noindex, nofollow` in `resources/views/app.blade.php`, and disallowed `/activate` in `public/robots.txt`.

### Removed
- **Redundant Breakdown on `/visi-misi`:** Removed the duplicate bottom `Makna "Rumah"` and `Makna "Menjangkau"` breakdown section in `resources/js/pages/VisionMission/Index.tsx` (along with unused `HeartHandshake` and `Users` imports); explanations remain available via the interactive hover/tap tooltips on the vision words.
- **Dashboard `PageHeader` Shortcut Buttons:** Removed the `actions` shortcut links on `/head` (`Analitik Feedback`, `Direktori Semua Anggota` in `resources/js/pages/Head/Dashboard.tsx`), `/wilayah` (`Anggota Wilayah` in `resources/js/pages/Wilayah/Dashboard.tsx`), and `/lead` (`Kalender & Acara` in `resources/js/pages/Lead/Dashboard.tsx`, plus unused `Link` and `ArrowUpRight` imports).

---

## [0.3.1] - 2026-12-26 — Production Audit Hardening, Bug Fixes, SQL Pagination & WCAG 2.2

### Added
- **Security Headers Middleware & Scoped Ziggy Groups:**
  - Added `app/Http/Middleware/SecurityHeaders.php` registered in `bootstrap/app.php` emitting `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy-Report-Only`.
  - Added `config/ziggy.php` defining the `public` route group (`home`, `login`, `login.store`, `feedback.*`) so unauthenticated pages stop exposing internal route names.
- **Shared Frontend Resilience & Pagination Components:**
  - Added `resources/js/components/shared/PaginationBar.tsx`, `ErrorBoundary.tsx`, and `ConfirmDialog.tsx`, plus `PaginationMeta` and `is_leader_rayon_fc` types in `resources/js/types/index.ts`.
  - Added 5 lazy-loaded Recharts chart partials (`HeadAnalyticsCharts.tsx`, `HeadFeedbackChart.tsx`, `WilayahAnalyticsCharts.tsx`, `LeadAttendanceChart.tsx`, `AttendanceTrendChart.tsx`).
- **Scheduled Activity Log Pruning:**
  - Added daily `activitylog:clean --force` schedule in `routes/console.php`.

### Changed
- **Release Version Bump (`0.3.1`):**
  - Updated default app version from `0.3.0` to `0.3.1` in `config/app.php`, `app/Http/Middleware/HandleInertiaRequests.php`, and `resources/js/layouts/AuthenticatedLayout.tsx`.
- **Server-Side ANSI SQL Aggregation & Pagination (25/page):**
  - Migrated KPI/breakdown aggregations and filters to portable ANSI SQL with 25/page pagination on `MemberManagementController`, `FeedbackDataController`, `HeadFeedbackAnalyticsService`, and `EventController` (*Acara yang Sudah Selesai* tab only; *Akan Datang* stays full), wired via `<PaginationBar>` in `Members/Index.tsx`, `FeedbackData/Index.tsx`, `Head/FeedbackAnalytics.tsx`, and `Events/Index.tsx`.
  - Cached `unreviewedFeedbackCount` for 60s per `family_care_id` in `HandleInertiaRequests.php` (invalidated in `GuestFeedbackController::store()` and `FeedbackDataController::toggleReview()`), removed duplicated `ziggy` Inertia prop, and limited `EventController::index()` photo eager-loading to 1 thumbnail per event.
- **Frontend Performance, SEO & Asset Caching:**
  - Updated `resources/views/app.blade.php` with scoped `@routes(auth()->check() ? null : 'public')`, Bunny Fonts `preconnect` + `display=swap` (trimmed unused weight `700`), default `<meta name="description">`, and conditional `noindex, nofollow` on auth/internal routes.
  - Updated `public/robots.txt`, `.gitignore` (`/public/error_log`), and `public/.htaccess` (HTTPS 301 redirect, HSTS, security headers, `unset X-Powered-By`, 7-day static cache, and 1-year `immutable` cache for `/build/assets/`).
  - Removed `@tanstack/react-table/legacy` from `Attendance/Index.tsx` (replaced with native table keeping sticky opaque first column), added `fetchPriority="high"`/`loading="lazy" decoding="async"` on images across `Events/Show.tsx`, `Events/Index.tsx`, and `ManageEventTab.tsx`, and updated `app.tsx` progress bar to `#7743DB` wrapped in `<ErrorBoundary>`.
- **Documentation Sync:**
  - Synced `docs/ARCHITECTURE.md`, `README.md`, and `AGENTS.md` to v0.3.1 (3-level `wilayahs` hierarchy, `done` status, `/events` Home redirect, `/head/feedback`, `/visi-misi`, `CompressProfileAvatarAction`, `SecurityHeaders`, `config/ziggy.php`, pagination, and PHP ini recommendations).

### Fixed
- **Multi-Role `/members`, Validation & Soft-Delete Reuse:**
  - Added `also_leader_rayon_fc` checkbox and secondary role preservation in `MemberManagementController` & `Members/Index.tsx`, replaced `AppRole::from()` with `tryFrom()`, enforced required `wilayah_id`/`family_care_id`, allowed Head to toggle `has_served_as_rayon_leader` off when not actively `leader_rayon_fc`, used `forceDelete()` when removing members with zero attendances (freeing `UNIQUE` phone/email/`member_code`), and preserved query filters via Referer redirect on `update()`/`destroy()`.
- **Domain, Media & Migration Bugs:**
  - Reordered index creation/removal in `database/migrations/2026_12_23_000002_redesign_feedbacks_table_remove_star_rating.php` to avoid MySQL error `1553`.
  - Fixed `PhoneNormalizer` to preserve explicit international prefixes (`+`/`00`) and fix `+62 08...` typos.
  - Fixed `CompressEventImageAction` and `CompressProfileAvatarAction` with EXIF orientation rotation (`3`, `6`, `8`) and strict `ValidationException` instead of raw fallback storage; tightened image rules to `mimes:jpg,jpeg,png,webp` in `EventController` and `UserProfileController`.
  - Fixed strict `!Y-m` month parsing across `CalendarFeedService`, `HeadFcAnalyticsService`, `WilayahAnalyticsService`, `LeadFcAnalyticsService`, `ShepherdRadarService`, and `HeadFeedbackAnalyticsService`; filtered growth series to `Joined`/`Promoted`; aligned `ShepherdRadarService` with `heldMeets()` and excluded non-participants (`Head`/`LeaderWilayah`/`FuTeam`).
  - Fixed `EventController` to restrict `gdrive_archive_url` to `http`/`https`, enforce Draft past-date guard on `update()`, clear `feedback_pin`/`pin_expires_at` on `Done`, and adjust `quickAddParticipant()` flash message when `mark_present` is false; added per-Rayon `EventType` unique name rule in `EventTypeController`; rejected passwordless existing users in `CreateFamilyCareAction::attachExistingAsLeader()`.
  - Synced `verifiedEvent.pin` via `useEffect` and displayed `<InputError>` in `GuestPortal.tsx`; switched `ManageEventTab.tsx` to `form.transform()` + `form.post()`, added `<InputError>` and `region` edit field across `ManageEventTab.tsx` and `RayonManagerSection.tsx`, and replaced `window.confirm()` with `<ConfirmDialog>` in `ManageEventTab.tsx`, `WilayahManagerSection.tsx`, and `RayonManagerSection.tsx`.
- **WCAG 2.2 Accessibility & Craft Fixes:**
  - Added skip-to-main-content link, `id="main-content"`/`tabIndex={-1}`, `<main>` landmarks, `aria-current="page"`, `role="status"`/`role="alert"` on flashes and `InputError`, explicit `<Label htmlFor>` bindings, logo `width`/`height`, `<Button asChild>`, separated calendar date `<button>` from event chips in `EditorialCalendar.tsx`, `rel="noopener noreferrer"` (including `FeedbackTab.tsx`), `prefers-reduced-motion`, `scroll-margin-top`/`bottom`, replaced `transition-all` in `sidebar.tsx`, and replaced bare `focus:outline-none` classes with `focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none`.

### Security
- **Privilege Escalation Guard (`RayonManagementController`):**
  - Added `ensureCanMutateTargetUser()` across `store` (`existing`), `assignLeader` (`existing`), `revokeLeader`, and `resetLeaderPassword` so non-Head users cannot mutate self, `Head Depart FC` (including dual-role), or fellow `Leader Wilayah FC`.
- **Hardened Login, PIN Rate Limiting & Session Revocation:**
  - Updated `LoginRequest` with `max:255` password validation, normalized `MemberCodeGenerator::normalize()` throttle keys, secondary IP limiter (`login-ip:{ip}`, 30/min), and dummy `Hash::check()` on missing users.
  - Added IP `RateLimiter` (15 attempts / 60s) on `GET /feedback?pin=` in `GuestFeedbackController`.
  - Updated `AuthenticatedSessionController::store()`/`destroy()` to return `Inertia::location(...)` across auth boundaries.
  - Updated `ResetUserPasswordAction` and `UserProfileController::updatePassword()` to rotate `remember_token` and delete database sessions (and prevent `ResetUserPasswordAction` from re-whitelisting inactive users).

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
