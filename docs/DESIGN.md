# Design System — History Maker Super App

**Aesthetic Direction:** Calm Editorial Warm Neutral (Unboxed Alabaster Canvas, Hairline Dividers, Typographic Hierarchy)  
**Interaction Paradigm:** Mobile-First Ergonomics (Built for smartphones during live FC gatherings, scaling cleanly to desktop)  
**Theme Mode:** Restrained Light Mode (`#FCFCFA` Warm Alabaster Canvas + `#F5F5F4` Soft Tonal Surfaces + `#E7E5E4` Hairline Dividers + `#1C1917` Charcoal Ink)

---

## 1. Visual Philosophy & Anti-AI-Slop Rules

The interface is intentionally restrained so community leaders can check in members, share feedback PINs, and review pastoral trends in seconds without visual fatigue.

### Mandatory Do's & Don'ts (Anti-AI-Slop Contract)

| Anti-Pattern (Strictly Forbidden) | Editorial Standard (Use Instead) |
| :--- | :--- |
| Wrapping every section in nested bordered `<Card>` grids with heavy shadows | Place primary sections, KPI strips, lists, and tables directly on the `#FCFCFA` alabaster canvas separated by `space-y-8`/`space-y-10` and hairline dividers (`border-stone-200/80`). |
| Rainbow pill badges on every table column and status cell | Use a minimal `6px` colored dot (`h-1.5 w-1.5 rounded-full`) + plain text (`Published`, `Draft`, `Done`) and quiet secondary typography (`text-xs text-stone-500`). |
| Neon gradients, glassmorphism cards, or glowing CTA buttons | Solid charcoal primary buttons (`bg-stone-900 text-white`) and soft tonal surfaces (`bg-stone-100/80` or `bg-indigo-50/70`) only where grouping or pastoral callout is meaningful. |
| Unicode emojis in headings, buttons, or empty states | Exclusively use clean `lucide-react` stroke icons (`14px`–`20px`). |
| Cluttered multi-color charts | Cohesive Stone + Muted Indigo Recharts progression (`#1C1917`, `#4F46E5`, `#78716C`, `#A8A29E`). |

---

## 2. Mobile-First Ergonomics

FC leaders and members predominantly access the application on mobile phones during evening gatherings:

1. **Adaptive Navigation (`AuthenticatedLayout.tsx`):**
   - **Mobile (`< 768px`):** Compact sticky top bar (`h-14`) + fixed **Bottom Navigation Bar** (`min-h-14`, `pb-safe` safe-area inset) exposing up to 5 role-relevant destinations plus a slide-down drawer for overflow items and logout.
   - **Desktop (`>= 768px`):** Clean single-row top editorial navigation bar with active charcoal pill highlight.
2. **Touch Targets & Form Inputs:**
   - Interactive controls, calendar navigation buttons, and primary CTAs maintain a minimum height of `40px`–`44px` (`h-10` / `h-11`).
   - Primary text inputs on mobile use `text-base sm:text-sm` (`16px` on mobile) to prevent iOS Safari forced viewport zoom.
3. **Responsive Editorial Calendar (`EditorialCalendar.tsx`):**
   - **Mobile (`< 768px`):** Compact 7-column month grid showing muted FC color dots and birthday amber dots per date, paired directly beneath with an interactive **Selected Date Agenda Panel** listing all items for the tapped day.
   - **Desktop (`>= 768px`):** Full Google-Calendar-style monthly grid rendering truncated left-bordered event chips and birthday chips directly inside date cells, opening a clean detail modal on click.

---

## 3. Color Tokens

### 3.1 Core Surface, Ink & Semantic Tokens (`resources/css/app.css`)

| Token | Scale Reference | Hex | Usage |
| :--- | :--- | :--- | :--- |
| `--background` | Warm Alabaster | `#FCFCFA` | Primary page canvas |
| `--secondary` / `--muted` | `stone-100` | `#F5F5F4` | Soft tonal containers, search inputs, hover surfaces |
| `--card` / `--popover` | Pure White | `#FFFFFF` | Modals, dialogs, dropdowns, calendar cells |
| `--foreground` | `stone-800` | `#292524` | Primary body copy |
| `--primary` | `stone-900` | `#1C1917` | Primary buttons, page titles, KPI numerals, active tabs |
| `--muted-foreground` | `stone-500` | `#78716C` | Descriptions, timestamps, metadata labels |
| `--border` | `stone-200` | `#E7E5E4` | `1px` hairline dividers |
| `--ring` / Indigo Accent | `indigo-600` | `#4F46E5` | Focus rings, active calendar selection, primary chart series, Prayer & Care callouts |
| Success | `emerald-700` / `500` | `#047857` | Flash confirmations, `Terbit` / `Hadir` / `Aktif` dots |
| Warning | `amber-700` / `500` | `#B45309` | Birthdays, `Draf` / `Belum Dibahas` dots, pastoral alerts |
| Destructive | `rose-600` | `#E11D48` | Delete actions, validation errors, `Absen` dots |

### 3.2 Regional FC Calendar Palette (`resources/js/lib/fc-colors.ts`)

Eight restrained editorial tones distinguish FC 1–8+ across the Head Depart FC calendar without harsh saturation:

| Token | Dot Class | Chip Accent | Hex |
| :--- | :--- | :--- | :--- |
| `indigo` | `bg-indigo-600` | `bg-indigo-50 text-indigo-800 border-l-2 border-indigo-600` | `#4F46E5` |
| `emerald` | `bg-emerald-600` | `bg-emerald-50 text-emerald-800 border-l-2 border-emerald-600` | `#059669` |
| `amber` | `bg-amber-600` | `bg-amber-50 text-amber-900 border-l-2 border-amber-600` | `#D97706` |
| `rose` | `bg-rose-600` | `bg-rose-50 text-rose-800 border-l-2 border-rose-600` | `#E11D48` |
| `teal` | `bg-teal-600` | `bg-teal-50 text-teal-800 border-l-2 border-teal-600` | `#0D9488` |
| `slate` | `bg-slate-600` | `bg-slate-100 text-slate-800 border-l-2 border-slate-600` | `#475569` |
| `violet` | `bg-violet-600` | `bg-violet-50 text-violet-800 border-l-2 border-violet-600` | `#7C3AED` |
| `terracotta` | `bg-orange-700` | `bg-orange-50 text-orange-900 border-l-2 border-orange-700` | `#C2410C` |

---

## 4. Typography System

Loaded via Bunny Fonts in `resources/views/app.blade.php`:

- **Headings (`--font-heading`):** `'Space Grotesk', 'Plus Jakarta Sans', sans-serif` — Geometric structure with tight tracking (`tracking-tight`) in `#1C1917`.
- **Body (`--font-sans`):** `'Plus Jakarta Sans', system-ui, sans-serif` — Warm legibility (`line-height: 1.6`).
- **Monospace Metadata (`--font-mono`):** `'JetBrains Mono', ui-monospace, monospace` — Used for Member IDs (`HM-LD-01`), phone numbers, 4-digit feedback PINs, dates/times, attendance fractions, and leaderboard ranks (`01`–`05`).

---

## 5. Standard Layout & Component Patterns

1. **Page Header (`PageHeader.tsx`):** Optional uppercase monospace eyebrow (`FC 1 — Tembalang`), `h1` title, concise description, and right-aligned actions stacking cleanly on mobile.
2. **Unboxed Horizontal KPI Strip:** Single horizontal strip (`border-y border-stone-200/80 py-5` + `sm:divide-x`) displaying 3–5 headline metrics without outer card boxes.
3. **Underline Tabs:** Used in `/events`, `/events/{event}`, and `/members` (`underline decoration-stone-900 decoration-2 underline-offset-[14px]`).
4. **Borderless Editorial Tables & Lists:** Separated solely by horizontal hairlines (`divide-y divide-stone-200/70`) with subtle hover tint (`hover:bg-stone-100/50`) and zero vertical gridlines.
5. **Recharts Styling:** Horizontal dashed gridlines only (`stroke="#E7E5E4" vertical={false}`), muted stone axis ticks (`#78716C`), white rounded tooltips, and stacked bars ordered Charcoal (`Leader FC`) → Indigo (`Member FC`) → Soft Stone (`Participant`).

---

## 6. Indonesian UI Copy Conventions

All end-user copy uses warm, concise, pastoral Indonesian (with strict English event status terms):
- **Event Statuses:** `Draft` (`draft`), `Published` (`published`), `Done` (`done`) — no parenthetical descriptions.
- **Attendance Statuses:** `Hadir` (`present`), `Izin` (`excused`), `Absen` (`absent`).
- **Feedback Dimensions:** `Firman & Pengajaran`, `Penerimaan`, `Saran & Kritik`, `Prayer & Care` (zero star ratings).
- **Leadership Titles:** Equal titles only (`Head Depart FC`, `Leader Wilayah FC`, `Leader Rayon FC`) — never use `"Co-Leader"` or `"Wakil Leader"`.
- **Feedback Triage:** `Belum Dibahas` (`is_reviewed = false`), `Sudah Dievaluasi` (`is_reviewed = true`).
- **Outreach CTAs:** `Sapa WA` (Shepherd Radar), `Ucapkan via WhatsApp` (Birthday Calendar), `Salin Undangan WA` (Feedback PIN).
- **Empty States (`EmptyState.tsx`):** Always explain clearly why no data appears and provide the next constructive step.
