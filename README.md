# History Maker Super App

**Multi-Region Family Care (FC 1–8+) Community Management Platform — Prepared for Thrive & Follow-Up Operations**

Built for **History Maker** (Christian youth community in Semarang, Indonesia) to replace ad-hoc spreadsheets and manual coordination across weekly **Family Care (FC)** cell gatherings (held 3x/week across regions) and establish a unified person directory ready for monthly **Thrive** services.

Engineered with **Laravel 13** (PHP 8.4), **Inertia.js v3**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui (Radix)**, and **MySQL 8.4 LTS** — designed **Mobile-First**, styled in **Calm Editorial Warm Neutral**, and optimized natively for **cPanel Shared Hosting**.

---

## 1. Core Capabilities & Roles

### Multi-Role Access Model (`App\Enums\AppRole`)
Users can hold **multiple roles simultaneously** (e.g., `Member FC` + `FU Team`, or `Leader Wilayah FC` + `Leader Rayon FC`), backed by `spatie/laravel-permission` v8:

| Role | Scope & Access |
| :--- | :--- |
| **`Head Depart FC`** | Cross-Wilayah command center (`/head`), complete cross-Wilayah calendar, create/manage Wilayahs, connect/revoke/reset passwords for `Leader Wilayah FC`, monitor `/wilayah` & `/lead` via switchers, global `/members` directory (transfers, FU Team, bootstrap flag), and `/profile`. |
| **`Leader Wilayah FC`** | Wilayah dashboard (`/wilayah`), create/manage Rayon FCs under own Wilayah, connect/revoke/reset passwords for `Leader Rayon FC`, monitor `/lead` with own-Wilayah Rayon switcher, Wilayah `/members` directory, and `/profile`. Must have served as `Leader Rayon FC`. |
| **`Leader Rayon FC`** | Rayon dashboard & birthday calendar (`/lead`), full 4-tab Event Hub (`/events`), Attendance analytics + Shepherd Radar (`/attendance`), 4-dimension Anonymous Feedback triage (`/feedback-data`), Rayon `/members` directory, and `/profile`. Equal title (no "Co-Leader" labels). |
| **`Member FC`** | Read-only access to their own Rayon's `Published` and `Done` events (posters, schedules, devotion notes, highlight gallery) at `/events`, plus `/profile`. |
| **`Participant`** | Walk-in guests/newcomers tracked in attendance & directory (including optional birth date). No login access until promoted to `Member FC`. |
| **`FU Team`** | Follow-Up team role pre-seeded and multi-role ready for the upcoming **Thrive** module. Currently accesses `/profile`. |

### Key Implemented Modules (v0.5.3)
- **Phone / Member ID Authentication (`/login`):** Single-field login accepting normalized Indonesian & international phone numbers (`08xxx`, `+628xxx`, `+62 08xxx`, `+81xxx` → E.164 digits) or auto/custom Member ID (`HM-YYYY-XXXX`) + password. Whitelist-only with dual IP/identifier rate limiting, dummy hash check, session revocation on password reset/change, and `Inertia::location()` reload across auth boundaries.
- **Unified Home Calendar & Blog-Style Event Hub (`/events` & `/events/{event}`):** Dynamic calendar tailored per role (`Head`: all Wilayahs; `Leader Wilayah`: own Wilayah; `Leader Rayon`: own Rayon + Drafts + manage; `Member FC`: blog-only without calendar), birthday projections (Feb 29 leap-year handling + WhatsApp greeting link), magazine/blog layout, and paginated *Acara yang Sudah Selesai* archive (25/page). Strict lifecycle (`Draft`, `Published`, `Done`) — past-date creation blocked, highlight photos (max 4, `< 300KB`, EXIF-rotated) uploaded while `Published`, confirmation dialog before `Done`, and permanent locking (`403`, clears active PIN) once `Done`.
- **3-Level Dashboards (`/head`, `/head/feedback`, `/wilayah`, `/lead`):** Wilayah & Rayon managers, multi-role-safe KPI strips (`COUNT(DISTINCT)`), lazy-loaded Recharts visualizations, Top 5 Wilayah / Rayon leaderboards, and dedicated read-only **Cross-Rayon Feedback Analytics** for `Head Depart FC` at `/head/feedback` (25/page).
- **Attendance & Shepherd Radar (`/attendance`):** **Ready-to-Attend Events** section before the lazy-loaded stacked role attendance trend, 4-card Shepherd Radar (uses `heldMeets()`, excludes leaders/FU Team, 14-day grace period), and native scrollable matrix with sticky opaque first column.
- **100% Anonymous 4-Dimension Feedback (`/feedback` & `/feedback-data`):** Public IP-rate-limited 4-digit PIN portal storing zero `user_id`, IP, UA, or star ratings. Captures Firman & Pengajaran, Penerimaan (with dynamic follow-up prompts), optional Saran & Kritik, and optional Prayer & Care request. Leader page includes **Ready-to-Feedback Events**, SQL-aggregated distribution bars, dimension tabs (`Semua`, `Firman`, `Penerimaan`, `Saran & Kritik`, `Prayer & Care`), and 25/page pagination.
- **Tiered Member Directory (`/members`), WhatsApp-Style Profile (`/profile`) & Standalone Visi & Misi (`/visi-misi`):** SQL-filtered/paginated (25/page) directory scoped to `Head Depart FC`, `Leader Wilayah FC`, and `Leader Rayon FC` with dual-role `Leader Wilayah FC + Leader Rayon FC` support. Focused profile page with bottom-sheet editors and compressed `320x320` `< 80KB` avatar upload. Global shell features mobile 3-dot header menu, grouped `Dashboard`/`Layanan` submenus, unread Feedback indicator dot (cached 60s), skip-to-content link, and footer displaying `v{appVersion}`.
- **Production Hardening (v0.3.1–v0.5.3):** Scoped Ziggy route groups (`config/ziggy.php`), `SecurityHeaders` middleware (`Content-Security-Policy-Report-Only`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), hardened `public/.htaccess` (HTTPS 301, HSTS, static & immutable Vite caching), `ErrorBoundary`, WCAG 2.2 focus rings, `ConfirmDialog` replacements, and daily `activitylog:clean --force` scheduling.

---

## 2. Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | PHP 8.4, Laravel 13 (`^13.0`), Inertia.js Laravel (`^3.0`), Laravel Wayfinder, Ziggy (`^2.7`) |
| **RBAC & Audit** | `spatie/laravel-permission` (`^8.5`), `spatie/laravel-activitylog` (`^5.1`) |
| **Frontend** | React 19, `@inertiajs/react` (`^3.0`), TypeScript, Tailwind CSS v4, shadcn/ui (Radix UI), `lucide-react` |
| **Data Viz & Dates** | Recharts (`^3.x`, lazy-loaded chunks), `date-fns` (`^4.x`, `id` locale) |
| **Database & Hosting** | MySQL 8.4 LTS (InnoDB, `utf8mb4`), cPanel-native database drivers (`sessions`, `cache`, `jobs`), PHP GD |
| **Testing & Quality** | Pest v4 (`^4.0`), Laravel Pint, TypeScript (`tsc --noEmit`), Vite 6 |

---

## 3. Local Development Setup

### Prerequisites
- **PHP 8.4+** with extensions: `pdo_mysql`, `pdo_sqlite`, `gd`, `exif`, `intl`, `opcache`, `mbstring`, `bcmath`, `xml`, `curl`, `zip`
- **Composer 2.8+**
- **Node.js 20+ / 24+** and `npm`
- **MySQL 8.4 LTS** (or SQLite for rapid local prototyping/testing)

### Installation
```bash
# 1. Install PHP and JavaScript dependencies
composer install
npm install

# 2. Configure environment and application key
cp .env.example .env
php artisan key:generate

# 3. Create storage symlink for compressed event posters & highlight photos
php artisan storage:link

# 4. Run migrations and seed FC 1–8 Semarang + demo accounts
php artisan migrate:fresh --seed

# 5. Verify tests, code style, types, and production bundle
php artisan test --compact
./vendor/bin/pint --test
npm run types
npm run build

# 6. Start local development servers
composer run dev
```

### Seeded Demo Accounts (Password: `password123`)

| Role | Member ID | Phone (`08...` or `628...`) | Default Home |
| :--- | :--- | :--- | :--- |
| **Head Depart FC** | `HM-HEAD-01` | `081100000001` | `/events` |
| **Leader Wilayah FC 1** | `HM-LW-01` | `081210000001` | `/events` |
| **Leader Rayon FC 1A** | `HM-LR-01` | `081200000001` | `/events` |
| **Leader Rayon FC 1A** | `HM-LR-02` | `081200000002` | `/events` |
| **Member FC 1A (+ FU Team)** | `HM-M1-01` | `081301000001` | `/events` |
| **FU Team (Thrive)** | `HM-FU-01` | `081100000099` | `/profile` |
| **Public Anonymous Feedback** | — | Active Rayon 1A PIN: `1111` | `/feedback` |

---

## 4. Production Environment Checklist (`.env`)

```ini
APP_NAME="History Maker"
APP_ENV=production
APP_KEY=base64:...
APP_DEBUG=false
APP_TIMEZONE=Asia/Jakarta
APP_URL=https://app.historymaker.id
APP_LOCALE=id

# MySQL 8.4 LTS
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=cpaneluser_hm_superapp
DB_USERNAME=cpaneluser_dbuser
DB_PASSWORD=strong_database_password

# cPanel-Native Drivers (Zero Redis / Zero Supervisor)
SESSION_DRIVER=database
CACHE_STORE=database
QUEUE_CONNECTION=database
FILESYSTEM_DISK=local
```

---

## 5. cPanel Shared Hosting Deployment Guide

This application is architected to run reliably on budget cPanel shared hosting without Redis, Supervisor, or a production Node.js runtime:

1. **Pre-Compile Frontend Assets Locally:**
   ```bash
   npm run types
   npm run build
   ```
   Verify `public/build/manifest.json` is generated before uploading.
2. **Upload Application & Point Document Root:**
   - Upload the repository (including `public/build/`) to `/home/<cpanel_user>/history-maker-app`.
   - Point your domain/subdomain **Document Root** to `/home/<cpanel_user>/history-maker-app/public`.
3. **Configure PHP 8.4 & Run Production Commands:**
   - Select **PHP 8.4** in cPanel MultiPHP Manager and ensure `pdo_mysql`, `gd`, `exif`, `intl`, `opcache`, `mbstring`, `bcmath`, `xml` are enabled.
   - Recommended `php.ini` / MultiPHP INI Editor values: `upload_max_filesize = 10M`, `post_max_size = 36M`, `memory_limit = 256M`, `expose_php = Off`, and configure `error_log` outside `public/`.
   - Run via cPanel Terminal:
     ```bash
     composer install --no-dev --optimize-autoloader
     php artisan storage:link
     php artisan migrate --force
     php artisan db:seed --class=RoleSeeder --force
     php artisan optimize
     ```
4. **Configure the Single cPanel Cron Job:**
   Add one once-per-minute cron job in cPanel **Cron Jobs** to run Laravel's scheduler (handles hourly expired feedback PIN cleanup, daily `activitylog:clean --force`, and future scheduled jobs):
   ```cron
   * * * * * /usr/local/bin/php /home/<cpanel_user>/history-maker-app/artisan schedule:run >> /dev/null 2>&1
   ```

---

## 6. Documentation Index

- [`AGENTS.md`](AGENTS.md) — Engineering guardrails, domain invariants, verification commands, and mandatory changelog protocol for AI coding agents and contributors.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System architecture, Modular Monolith layering, full Mermaid ERD, MySQL indexes, RBAC matrix, business rules, and Thrive extension blueprint.
- [`docs/DESIGN.md`](docs/DESIGN.md) — Calm Editorial Warm Neutral design system, Mobile-First ergonomics, Anti-AI-Slop rules, 8-FC color palette, and Indonesian microcopy conventions.
- [`CHANGELOG.md`](CHANGELOG.md) — Chronological record of all notable changes to this project.
