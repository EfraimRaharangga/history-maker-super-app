# System Architecture & ERD — History Maker Super App

## 1. Architectural Overview

**History Maker Super App** is designed as a **Layered Modular Monolith** optimized for **cPanel Shared Hosting** and **MySQL 8.4 LTS**. Domain logic for **Family Care (FC 1–8+)** is isolated into dedicated `Actions`, `Services`, `Enums`, and `Controllers` namespaces so the upcoming **Thrive & FU Team** module can be mounted onto the same user directory and RBAC foundation without schema rewrites.

```mermaid
flowchart TD
    Client["Mobile-First Browser Client (React 19 + Inertia.js v3 + Tailwind CSS v4)"]

    subgraph HTTP["HTTP & Security Boundary (Laravel 13 / PHP 8.4)"]
        MW["Middleware: SecurityHeaders, auth, EnsureWhitelistedActiveUser, EnsureHeadDepartFc, EnsureLeaderWilayahOrHead, EnsureLeaderFc, EnsureCanAccessEvents, EnsureCanManageMembers"]
        REQ["Validation & Normalization (LoginRequest, PhoneNormalizer, MemberCodeGenerator)"]
        CTRL["Thin Domain Controllers (Head / Wilayah / Lead / Events / Attendance / Feedback / Members / Profile)"]
    end

    subgraph Domain["Domain Layer"]
        ACT["Write Actions (WilayahManagement, CreateFamilyCare, ResetUserPassword, GenerateEventPin, CompressEventImage, CompressProfileAvatar)"]
        SVC["Read & Analytics Services (HeadFcAnalytics, HeadFeedbackAnalytics, WilayahAnalytics, LeadFcAnalytics, CalendarFeed, ShepherdRadar)"]
    end

    subgraph Infra["cPanel-Native Persistence (Zero Redis / Zero Supervisor)"]
        DB[("MySQL 8.4 LTS (Domain Tables + sessions + cache + jobs + activity_log)")]
        FS[("Public Storage (events/{fc_id}/ <300KB & avatars/ <80KB)")]
        CRON["Single cPanel Cron (* * * * * artisan schedule:run)"]
    end

    Client <-->|"Inertia v3 JSON / Scoped Ziggy + Wayfinder"| MW
    MW --> REQ --> CTRL
    CTRL --> ACT
    CTRL --> SVC
    ACT --> DB
    ACT --> FS
    SVC --> DB
    CRON --> DB
```

### Core cPanel-Native Engineering Pillars
1. **Zero External Daemons:** Sessions (`sessions`), Cache (`cache`), and Queues (`jobs`) run on native MySQL database drivers. No Redis, Memcached, Supervisor, or production Node.js SSR server is required.
2. **Pre-Compiled Assets:** Vite compiles TypeScript/React/Tailwind v4 bundles locally into `public/build/manifest.json` for direct static serving on cPanel.
3. **Pure PHP GD Image Pipeline:** `CompressEventImageAction` (max `1600px`, `< 300KB`) and `CompressProfileAvatarAction` (center-crop `320x320`, `< 80KB`) apply EXIF orientation correction, iteratively lower JPEG quality, and reject corrupt/unreadable uploads with `ValidationException` without ImageMagick.
4. **Single Cron Entrypoint:** `routes/console.php` runs hourly cleanup of expired 4-digit feedback PINs and daily `activitylog:clean --force` through a single `* * * * * artisan schedule:run` cron job.
5. **N+1 Protection & Server-Side Pagination:** `Model::preventLazyLoading(! app()->isProduction())` is enforced in development and CI/tests. Listing endpoints (`/members`, `/feedback-data`, `/head/feedback`, and `/events` *Acara yang Sudah Selesai* tab) aggregate KPIs in portable ANSI SQL and paginate at **25 rows/page**.
6. **Scoped Ziggy & Security Headers:** `config/ziggy.php` restricts unauthenticated HTML responses to the `public` route group (`home`, `login`, `login.store`, `feedback.*`). `SecurityHeaders` middleware + `public/.htaccess` enforce HTTPS redirect, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy-Report-Only`.

---

## 2. Authentication & Security Model

### Identifier Login (`Phone` or `Member ID`) + Whitelist
Public self-registration and email-based password reset are intentionally disabled (eliminating SMTP reliability issues on shared hosting).

1. **Single Login Field (`identifier`):**
   - If the input matches a phone pattern (`PhoneNormalizer::looksLikePhone()`), it is normalized to E.164 digits without `+` (e.g., `0812-3456-7890` → `6281234567890`, preserving explicit international prefixes such as `+81` and fixing `+62 08...` typos) and queried against `users.phone`.
   - Otherwise (or alongside phone), it is uppercased/stripped via `MemberCodeGenerator::normalize()` and queried against `users.member_code` (e.g., `HM-LD-01`, `HM-2026-0001`).
2. **Eligibility Gate (`User::canAuthenticate()`):**
   - Requires `is_active = true`, `is_whitelisted = true`, non-empty `password`, and at least one login-capable role (`head_depart_fc`, `leader_wilayah_fc`, `leader_rayon_fc`, `member_fc`, `fu_team`). Pure `participant` accounts are always rejected.
   - Re-verified on every authenticated request by `EnsureWhitelistedActiveUser` so deactivated accounts are immediately logged out.
3. **Brute-Force & Session Protection:**
   - Dual rate limiter: 5 attempts per normalized identifier + IP (`LoginRequest::throttleKey()`) plus 30 attempts/min per IP (`login-ip:{ip}`), with dummy `Hash::check()` on missing accounts and `max:255` password validation.
   - `GET /feedback?pin=` is also IP rate-limited (15 attempts / 60s).
   - Login and logout return `Inertia::location(...)` so the browser reloads Ziggy route groups cleanly across the auth boundary.
   - Password changes/resets rotate `remember_token` and delete database sessions for the target user (`ResetUserPasswordAction` preserves `is_whitelisted = false` on deactivated accounts).
4. **Tiered Supervisor Password Reset:**
   - `Leader Rayon FC` can reset passwords for `Member FC` users within their own Rayon (`/members/{member}/reset-password`).
   - `Leader Wilayah FC` can reset passwords for non-equal/non-Head users inside their own Wilayah (`/wilayah/family-cares/{familyCare}/leaders/{leader}/reset-password`, guarded by `ensureCanMutateTargetUser()`).
   - `Head Depart FC` can reset passwords for `Leader Wilayah FC`, `Leader Rayon FC`, and non-Head members across all Wilayahs.
   - Every password reset and leadership mutation is recorded in `activity_log` via `spatie/laravel-activitylog`.

---

## 3. Multi-Role RBAC & Explicit Tenant Scoping

### Why Explicit Scoping Instead of Global Scopes
Each user belongs to at most one home Wilayah (`users.wilayah_id`) and one home Rayon FC (`users.family_care_id`, nullable for global `Head Depart FC`, non-FC `FU Team`, or future Thrive guests), while each Wilayah and Rayon can have **multiple equal Leaders**. Because a `Head Depart FC` or `Leader Wilayah FC` may simultaneously hold `Leader Rayon FC`, applying a silent Eloquent global scope on `wilayah_id` or `family_care_id` would incorrectly restrict `/head`, `/wilayah`, `/lead?fc_id=...`, and `/members`. Instead:
- Head routes (`/head/*`, `/head/feedback`) explicitly query across all `wilayahs` and `family_cares`.
- Wilayah dashboard (`/wilayah`) locks `Leader Wilayah FC` to `$user->wilayah_id`, while allowing `Head Depart FC` to switch Wilayah via `?wilayah_id=`.
- Lead dashboard (`/lead`) locks `Leader Rayon FC` to `$user->family_care_id`, allows `Leader Wilayah FC` to switch Rayons inside their Wilayah, and allows `Head Depart FC` to switch across all Rayons.
- Unified `/events` read routes adapt dynamically per role (`Head`: all Wilayahs; `Leader Wilayah`: own Wilayah; `Leader Rayon`: own Rayon + Drafts + create/manage; `Member FC`: blog-only own Rayon `Published`/`Done` without calendar).
- Operational routes (`/attendance`, `/feedback-data`, event mutations) enforce `EnsureLeaderFc` + explicit `forFamilyCare($user->family_care_id)` and resource ownership assertions (`403`/`404`).

### Access Control Matrix

| Route / Capability | `Head Depart FC` | `Leader Wilayah FC` | `Leader Rayon FC` | `Member FC` | `FU Team` | `Participant` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `/login` | Allow | Allow | Allow | Allow | Allow | Deny |
| Default Redirect (`/`) | `/events` | `/events` | `/events` | `/events` | `/profile` | — |
| `/head` (Wilayah Manager, KPIs, Charts, Top 5 Wilayah) | Full | 403 | 403 | 403 | 403 | — |
| `/head/feedback` (Read-Only Cross-Rayon Feedback Analytics) | Full | 403 | 403 | 403 | 403 | — |
| `/wilayah` (Rayon Manager, KPIs, Charts, Top 5 Rayon) | All (Switcher) | Own Wilayah | 403 | 403 | 403 | — |
| `/lead` (Rayon KPIs, Monthly Attendance Chart) | All (Switcher) | Own Wilayah (Switcher) | Own Rayon | 403 | 403 | — |
| `/events` & `/events/{id}` (Unified Calendar, Birthdays & Blog) | All (`Published`/`Done`, read-only*) | Own Wilayah (`Published`/`Done`, read-only*) | Own Rayon (incl. `Draft` + manage) | Own Rayon (`Published`/`Done`, no calendar) | 403 | — |
| `/attendance` (Ready-to-Attend + Analytics + Shepherd Radar) | Only if dual Rayon Leader | Only if dual Rayon Leader | Own Rayon | 403 | 403 | — |
| `/feedback-data` (Ready-to-Feedback + 4-Dimension Triage + PIN) | Only if dual Rayon Leader | Only if dual Rayon Leader | Own Rayon | 403 | 403 | — |
| `/members` (Tiered CRUD, Transfers, Promotions, Password Reset) | All Wilayah/Rayon | Own Wilayah | Own Rayon (`Member`/`Participant`) | 403 | 403 | — |
| `/profile` (WhatsApp-style Profile & Avatar Upload) | Allow | Allow | Allow | Allow | Allow | — |
| `/visi-misi` (Standalone Vision & Mission Page) | Allow | Allow | Allow | Allow | Allow | — |
| `/feedback` (Public 4-Dimension Anonymous PIN Portal) | Public | Public | Public | Public | Public | Public |

*\*Full management and `Draft` visibility on `/events` apply when the user also holds `leader_rayon_fc` for that Rayon.*

---

## 4. Entity-Relationship Diagram (MySQL 8.4 — UUID Schema)

All domain primary keys use `CHAR(36)` UUIDs. Spatie Permission (`model_has_roles.model_id`, `model_has_permissions.model_id`) and Spatie Activitylog (`subject_id`, `causer_id`) migrations are customized to UUID morph columns for full MySQL 8.4 compatibility.

```mermaid
erDiagram
    WILAYAHS ||--o{ FAMILY_CARES : "groups (wilayah_id)"
    WILAYAHS ||--o{ USERS : "leader_wilayah_home (wilayah_id)"
    WILAYAHS ||--o{ FAMILY_CARE_MEMBERSHIP_HISTORIES : "tracks (wilayah_id)"
    FAMILY_CARES ||--o{ USERS : "home_rayon (family_care_id)"
    FAMILY_CARES ||--o{ FAMILY_CARE_MEMBERSHIP_HISTORIES : "tracks (family_care_id)"
    FAMILY_CARES ||--o{ EVENT_TYPES : "owns (family_care_id)"
    FAMILY_CARES ||--o{ EVENTS : "hosts (family_care_id)"
    FAMILY_CARES ||--o{ EVENT_PHOTOS : "scopes (family_care_id)"
    FAMILY_CARES ||--o{ EVENT_ATTENDANCES : "snapshot (family_care_id)"
    FAMILY_CARES ||--o{ FEEDBACKS : "scopes (family_care_id)"

    USERS ||--o{ MODEL_HAS_ROLES : "multi-role (model_id)"
    ROLES ||--o{ MODEL_HAS_ROLES : "role (role_id)"
    USERS ||--o{ FAMILY_CARE_MEMBERSHIP_HISTORIES : "subject (user_id)"
    USERS ||--o{ FAMILY_CARE_MEMBERSHIP_HISTORIES : "actor (changed_by)"
    USERS ||--o{ EVENTS : "created_by"
    USERS ||--o{ EVENT_ATTENDANCES : "attends (user_id)"
    USERS ||--o{ EVENT_ATTENDANCES : "checked_in_by"

    EVENT_TYPES ||--o{ EVENTS : "categorizes (event_type_id)"
    EVENTS ||--o{ EVENT_PHOTOS : "max 4 highlights (event_id)"
    EVENTS ||--o{ EVENT_ATTENDANCES : "records (event_id)"
    EVENTS ||--o{ FEEDBACKS : "100pct anonymous (event_id)"

    WILAYAHS {
        char36 id PK
        string code UK
        string name
        string slug UK
        string region "Nullable"
        string color_token "8 muted tokens"
        boolean is_active
        timestamp deleted_at
    }

    FAMILY_CARES {
        char36 id PK
        char36 wilayah_id FK "Nullable"
        string code UK "e.g. FC-1 .. FC-8"
        string name
        string slug UK
        string region "Nullable"
        string color_token "8 muted tokens"
        string regular_schedule "Nullable"
        boolean is_active
        timestamp deleted_at
    }

    USERS {
        char36 id PK
        char36 wilayah_id FK "Nullable"
        char36 family_care_id FK "Nullable"
        string member_code UK "HM-YYYY-XXXX"
        string name
        string phone UK "Nullable E.164 628xxx"
        string email UK "Nullable"
        string password "Nullable for Participant"
        string avatar_path "Nullable (<80KB, 320x320)"
        date birth_date "Nullable"
        date joined_at "Nullable"
        date became_member_at "Nullable"
        boolean has_served_as_rayon_leader "Eligibility flag"
        boolean is_whitelisted
        boolean is_active
        timestamp last_login_at "Nullable"
        timestamp deleted_at
    }

    ROLES {
        bigint id PK
        string name UK "head_depart_fc | leader_wilayah_fc | leader_rayon_fc | member_fc | participant | fu_team"
        string guard_name
    }

    MODEL_HAS_ROLES {
        bigint role_id FK
        string model_type
        char36 model_id FK "UUID"
    }

    FAMILY_CARE_MEMBERSHIP_HISTORIES {
        char36 id PK
        char36 user_id FK
        char36 wilayah_id FK "Nullable"
        char36 family_care_id FK "Nullable"
        string from_role "Nullable"
        string to_role
        string reason "joined | promoted | transferred | leader_assigned | leader_revoked"
        date effective_date
        char36 changed_by FK "Nullable"
        timestamp created_at
    }

    EVENT_TYPES {
        char36 id PK
        char36 family_care_id FK
        string name
        boolean is_active
    }

    EVENTS {
        char36 id PK
        char36 family_care_id FK
        char36 event_type_id FK "Nullable"
        string title
        string status "draft | published | done"
        datetime scheduled_at
        smallint duration_minutes "Default 90"
        string location "Nullable"
        text description "Nullable"
        string devotion_title "Nullable"
        json devotion_verses "Nullable"
        text devotion_content "Nullable"
        string poster_path "Nullable (<300KB)"
        string gdrive_archive_url "Nullable"
        char4 feedback_pin "Nullable; unique while active"
        timestamp pin_expires_at "Nullable"
        char36 created_by FK "Nullable"
        timestamp deleted_at
    }

    EVENT_PHOTOS {
        char36 id PK
        char36 family_care_id FK
        char36 event_id FK
        string photo_path "<300KB"
        string caption "Nullable"
        tinyint sort_order
    }

    EVENT_ATTENDANCES {
        char36 id PK
        char36 family_care_id FK
        char36 event_id FK
        char36 user_id FK
        string status "present | absent | excused"
        char36 checked_in_by FK "Nullable"
        timestamp checked_in_at "Nullable"
    }

    FEEDBACKS {
        char36 id PK
        char36 family_care_id FK
        char36 event_id FK
        string word_understanding "4 options (NO user_id, IP, UA, or star rating)"
        text word_explanation
        string atmosphere_feeling "4 options"
        text atmosphere_explanation
        text suggestion_critique "Nullable"
        boolean needs_prayer_care
        text prayer_request "Nullable; required if needs_prayer_care"
        string contact_name "Nullable"
        string contact_info "Nullable"
        boolean is_reviewed
    }
```

### Critical Indexes & Constraints

| Table | Indexes / Constraints | Purpose |
| :--- | :--- | :--- |
| `users` | `UNIQUE(member_code)`, `UNIQUE(phone)`, `UNIQUE(email)`, `INDEX(family_care_id, is_active)`, `INDEX(family_care_id, birth_date)`, `INDEX(family_care_id, became_member_at)` | Fast Phone/ID login, duplicate guest prevention, birthday & regional member queries. |
| `family_care_membership_histories` | `INDEX(family_care_id, effective_date, to_role)`, `INDEX(user_id, effective_date)` | Accurate monthly new-member growth chart per FC without retroactive mutation. |
| `events` | `INDEX(family_care_id, status, scheduled_at)`, `INDEX(scheduled_at, status)`, `INDEX(feedback_pin, pin_expires_at)` | Fast calendar windows, held-meet aggregations, Top 5 FC, Ready-to-Attend/Feedback lists, PIN verification. |
| `event_attendances` | `UNIQUE(event_id, user_id)`, `INDEX(family_care_id, event_id, status)`, `INDEX(user_id, status)` | Prevents duplicate check-in and accelerates attendance charts & Shepherd Radar. |
| `feedbacks` | `INDEX(family_care_id, event_id, word_understanding)`, `INDEX(family_care_id, event_id, atmosphere_feeling)`, `INDEX(event_id, is_reviewed, needs_prayer_care)` | Fast 4-dimension breakdowns and feedback triage filters. |

---

## 5. Domain Business Rules

1. **Event Lifecycle (`EventStatus`):**
   - `draft` (`Draft`): Visible only to `Leader Rayon FC` (hidden from `Member FC`, excluded from Wilayah/Head calendars and meet statistics).
   - `published` (`Published`): Visible to `Member FC` & `Leader Rayon FC`; appears in `/attendance` and `/feedback-data`; allows live attendance check-in, Quick-Add Participant, highlight photo uploads (max 4, `< 300KB`), and 24-hour 4-digit feedback PIN.
   - `done` (`Done`): Permanently locked read-only archive (`403` on all mutations); clears active PIN expiry and counts toward held meets.
2. **Held Meet Definition (`Event::scopeHeldMeets()`):**
   - Counted as a held FC meeting if `status = done`, OR `status = published` with `scheduled_at <= now()` and at least 1 `present` attendance record.
3. **Shepherd Radar (`ShepherdRadarService`):**
   - Evaluates active `Member FC` and `Participant` attendance eligibility against `Event::scopeHeldMeets()` starting from each person's `joined_at` (fallback `created_at`).
   - Strictly excludes `Head Depart FC`, `Leader Wilayah FC`, `Leader Rayon FC`, and `FU Team` from all 4 radar cards.
   - Applies a **14-day grace period** on `Participant` Bottom 5 so brand-new walk-in guests do not crowd outreach lists.
4. **Birthday Projection (`CalendarFeedService` on `/events`):**
   - Displays `Leader Rayon FC` and `Member FC` birthdays by default for `Leader Rayon FC` (and for `Head Depart FC` / `Leader Wilayah FC` when filtering a single Rayon), with an optional toggle for `Participant` birthdays (`show_participant_birthdays=1`).
   - Feb 29 birthdays project to Feb 28 in non-leap years; queries cover a +/- 7 day padded month window to handle Dec/Jan calendar overlaps seamlessly.
5. **Member Deletion Integrity (`MemberManagementController::destroy()`):**
   - Members who already have `event_attendances` records are deactivated (`is_active = false`, `is_whitelisted = false`) to preserve historical attendance analytics.
   - Members with **zero** attendance records are permanently removed (`forceDelete()`), freeing their `UNIQUE` phone, email, and `member_code` for re-entry while cleaning avatar, histories, roles, and sessions.

---

## 6. Extension Blueprint: Thrive & FU Team (Future Phase)

The schema intentionally positions `users` as History Maker's **Single Person Directory**:
- `users.family_care_id` is nullable so newcomers attending monthly **Thrive** services or standalone `FU Team` volunteers exist in `users` without requiring an FC assignment first.
- Unique normalized `users.phone` prevents duplicate person records when a Thrive newcomer later joins FC 1–8+ as a `Participant`.
- Future Thrive tables (`thrive_events`, `thrive_attendances`, `thrive_follow_ups`) will simply reference `users.id` and `family_cares.id` while leveraging the already-seeded `fu_team` multi-role.
