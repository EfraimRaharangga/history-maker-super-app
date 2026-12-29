# Design System — History Maker Super App

**Aesthetic Direction:** Balanced Editorial Violet (Unboxed Warm Cream Canvas, Soft Lavender Accents, Hairline Dividers, Typographic Hierarchy)  
**Interaction Paradigm:** Mobile-First Progressive Enhancement (`375px` baseline, `>= 44px` touch targets, `16px` mobile inputs — aligned with Figma Mobile-First Design)  
**Theme Mode:** Warm Light Mode (`#FFFBF5` Warm Cream Ivory Canvas + `#F7EFE5` Warm Sand Tonal Surfaces + `#C3ACD0` Soft Lavender Accents + `#7743DB` Royal Violet Primary + 3 WCAG AA Text Roles: `#23192D`, `#42354F`, `#685B75`)  
**Palette Reference:** [Color Hunt `#FFFBF5 · #F7EFE5 · #C3ACD0 · #7743DB`](https://colorhunt.co/palette/fffbf5f7efe5c3acd07743db)  
**Mobile-First Reference:** [Figma Mobile-First Design](https://www.figma.com/resource-library/mobile-first-design/)

---

## 1. Visual Direction & Anti-AI-Slop Rules (`/unslop`)

The interface is intentionally restrained so community leaders can check in members, share feedback PINs, and review pastoral trends in seconds without visual fatigue.

### 5-Line Direction
- **Product:** Aplikasi manajemen komunitas sel (Family Care) History Maker Semarang agar Leader dan Member mengelola jadwal, absensi, penggembalaan, dan masukan anonim langsung dari ponsel saat pertemuan.
- **Character:** Hangat, tenang, terarah (*warm, grounded, pastoral-editorial*).
- **World:** Buku catatan pelayanan kertas krem dan tinta plum hangat — nyaman dibaca di layar HP saat pertemuan malam hari.
- **Moments:** (1) Kalender pertemuan + agenda harian satu-jempol, dan (2) Grafik kehadiran/pertumbuhan serta panel PIN 4-digit yang fokus.
- **Signature:** Titik status `6px` + angka `tabular-nums` monospace yang rapi tanpa badge warna-warni.

### Mandatory Do's & Don'ts (Anti-AI-Slop & Craft Contract)

| Anti-Pattern (Strictly Forbidden) | Editorial Standard (Use Instead) |
| :--- | :--- |
| Wrapping every section in nested bordered `<Card>` grids with heavy shadows | Place primary sections, KPI strips, lists, and tables directly on the `#FFFBF5` warm cream canvas separated by `space-y-8`/`space-y-10` and warm hairline dividers (`border-border/80` / `#E5D9CC`). |
| Rainbow pill badges on every table column and status cell | Use a minimal `6px` colored dot (`h-1.5 w-1.5 rounded-full`) + plain text (`Published`, `Draft`, `Done`) and quiet secondary typography (`text-xs text-muted-foreground`). |
| Neon gradients, glassmorphism cards, glowing CTAs, or `transition-all` | Solid royal violet primary buttons (`bg-primary text-primary-foreground` / `#7743DB`), soft warm sand surfaces (`bg-secondary` / `#F7EFE5`), lavender pastoral callouts (`bg-accent border border-lavender/60`), and explicit transitions with `cubic-bezier(0.22, 1, 0.36, 1)`. |
| `UPPERCASE` wide-tracked labels (`tracking-wider`), `text-[10px]`/`text-[11px]`, or low-contrast text | Sentence case everywhere, minimum `12px` (`text-xs`) text, **3 WCAG AA text roles** (`#23192D`, `#42354F`, `#685B75`), `tabular-nums` on every figure/date/rank/PIN, and weights `400`–`600` (no `font-bold` on PINs). |
| Twin equal 50/50 bar charts & mismatched radii | Varied dashboard rhythm (`lg:col-span-7` BarChart + `lg:col-span-5` ranked horizontal bar list) and nested radii (`rounded-xl` `12px` outer containers, `rounded-lg` `8px` controls/inner cards, `rounded-md` `6px` small pills). |
| Unicode emojis in headings, buttons, or empty states | Exclusively use clean `lucide-react` stroke icons (`h-4 w-4` inline, `h-5 w-5` nav/state) inheriting their text role color. |
| Cluttered multi-color charts | Cohesive Deep Violet + Royal Violet + Soft Lavender Recharts progression (`#3D236B`, `#7743DB`, `#C3ACD0`, `#685B75`). |

---

## 2. Mobile-First Design Contract (Figma Methodology)

FC leaders and members predominantly access the application on smartphones (`375px` baseline) during evening gatherings. Every view follows Figma's **Progressive Enhancement**, **Inverted Pyramid**, and **Thumb Ergonomics** principles:

1. **Adaptive Navigation (`AuthenticatedLayout.tsx`):**
   - **Mobile (`< 768px`):** Compact sticky top bar (`h-14`, `h-11 w-11` menu trigger) + fixed **Bottom Navigation Bar** (`min-h-14`, `pb-safe`, `12px` labels, `20px` icons) exposing up to 4 primary destinations plus overflow drawer.
   - **Desktop (`>= 768px`):** Single-row top editorial navigation bar with `#7743DB` active highlight and account `DropdownMenu`.
2. **Touch Targets (`>= 44px`) & Zero iOS Auto-Zoom (`16px`):**
   - Every primary button, select, search input, tab (`min-h-11`), `Sapa WA` link, and modal CTA meets `>= 44px` (`h-11` / `min-h-11`) on mobile, compacting cleanly to `sm:h-10` / `sm:h-9` on desktop.
   - All `<input>`, `<select>`, and `<textarea>` elements use `text-base sm:text-sm` (`16px` on mobile) to prevent iOS Safari forced viewport zoom.
   - Multi-action leader rows (`WilayahManagerSection`, `RayonManagerSection`) provide separated `h-10 w-10 sm:h-8 sm:w-8` tap targets with `h-4 w-4` icons to prevent accidental Reset vs Revoke taps.
3. **Progressive Enhancement for Dense Data & Tabs:**
   - **Member Directory (`/members`):** Mobile card/list layout (`md:hidden`) showing Name, ID, Role, Status dot, Wilayah/Rayon, Phone, and `min-h-11` action buttons without horizontal scroll; Desktop editorial table (`hidden md:block`).
   - **Attendance Matrix (`/attendance`):** Horizontal scroll table with opaque sticky first column (`sticky left-0 z-10 bg-[#FFFBF5] group-hover:bg-[#F7EFE5] border-r border-border/60`) so member names stay visible.
   - **Border-Bottom Horizontal Scroll Tabs:** Used in `/events`, `/events/{event}`, `/feedback-data`, and `/members` (`no-scrollbar overflow-x-auto border-b` + `-mb-px min-h-11 border-b-2`). Never wrap underline tabs onto two lines.
4. **Mobile-Safe Modals & Filters:**
   - All `DialogContent` containers use `w-[calc(100%-2rem)] max-h-[90dvh] overflow-y-auto rounded-xl p-5 sm:p-6`, and `DialogFooter` stacks full-width buttons with `gap-2` on mobile.
   - Form grids inside modals collapse to 1 column on mobile (`grid-cols-1 sm:grid-cols-2` / `sm:grid-cols-3`).
   - Selects and search inputs span `w-full` on mobile (`sm:w-auto`) with zero fixed mobile `min-w-*` causing horizontal overflow.
5. **Responsive Editorial Calendar (`EditorialCalendar.tsx`):**
   - **Mobile (`< 768px`):** Compact 7-column month grid showing muted FC color dots and birthday amber dots per date, paired directly beneath with an interactive **Selected Date Agenda Panel** (`rounded-xl bg-secondary/85` + `rounded-lg bg-card` rows `min-h-12`).
   - **Desktop (`>= 768px`):** Full Google-Calendar-style monthly grid rendering truncated left-bordered event chips and birthday chips directly inside date cells.

---

## 3. Color Tokens

### 3.1 Core Surface, Ink & Semantic Tokens (`resources/css/app.css`)

| Token | Scale Reference | Hex | Usage |
| :--- | :--- | :--- | :--- |
| `--background` | Warm Cream Ivory | `#FFFBF5` | Primary page canvas & sticky header/mobile bottom nav |
| `--secondary` / `--muted` / `--sand` | Warm Sand / Linen | `#F7EFE5` | Soft tonal containers, search inputs, agenda panel, footer, hover surfaces |
| `--card` / `--popover` | Pure White | `#FFFFFF` | Modals, dialogs, dropdowns, calendar cells, form inputs |
| `--ink` / `--card-foreground` | Deep Plum-Charcoal (Role 1) | `#23192D` | Headings, KPI numerals, primary titles, emphasized labels (~16:1 contrast) |
| `--foreground` | Warm Plum-Slate (Role 2) | `#42354F` | Primary body copy, table/list values, form inputs (~10.5:1 contrast) |
| `--muted-foreground` | Muted Plum-Gray (Role 3) | `#685B75` | Descriptions, eyebrows, timestamps, metadata labels, icons, axis ticks (~5.8:1 contrast, WCAG AA) |
| `--border` | Warm Linen Divider | `#E5D9CC` | `1px` hairline dividers & Recharts horizontal gridlines |
| `--input` | Warm Sand Border | `#DDD0C3` | Form input & select borders |
| `--lavender` | Soft Lavender | `#C3ACD0` | Soft accent borders, Participant bar series, area chart fill (`fillOpacity={0.35}`) |
| `--accent` | Pale Lavender Tint | `#F4ECF8` | Vision banner, Prayer & Care callouts, Mode Pantau banners, active calendar cell tint |
| `--accent-foreground` | Deep Violet Ink | `#4C2496` | Callout body text & strong violet labels on lavender tints |
| `--primary` / `--ring` | Royal Violet | `#7743DB` | Primary buttons (hover `#6534C4`), active nav/tabs, focus rings, Member FC chart series, highlights |
| `--chart-1` | Deep Violet | `#3D236B` | Leader stacked bar series & primary single bar series (`meets_count`) |
| Success | `emerald-700` / `500` | `#047857` | Flash confirmations, `Published` / `Hadir` / `Aktif` dots |
| Warning | `amber-700` / `500` | `#B45309` | Birthdays, `Draft` / `Belum Dibahas` dots, pastoral alerts |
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
| `violet` | `bg-[#7743DB]` | `bg-[#F4ECF8] text-[#4C2496] border-l-2 border-[#7743DB]` | `#7743DB` |
| `terracotta` | `bg-orange-700` | `bg-orange-50 text-orange-900 border-l-2 border-orange-700` | `#C2410C` |

---

## 4. Typography System

Loaded via Bunny Fonts in `resources/views/app.blade.php`:

- **Headings (`--font-heading`):** `'Space Grotesk', 'Plus Jakarta Sans', sans-serif` — Geometric structure with tight tracking (`tracking-tight`) in `#23192D`.
- **Body (`--font-sans`):** `'Plus Jakarta Sans', system-ui, sans-serif` — Warm legibility (`line-height: 1.6`).
- **Monospace Metadata (`--font-mono`):** `'JetBrains Mono', ui-monospace, monospace` — Used with `tabular-nums` for Member IDs (`HM-LD-01`), phone numbers, 4-digit feedback PINs (`font-semibold`, never `font-bold`), dates/times, attendance fractions, and leaderboard ranks (`01`–`05`).
- **Minimum Size & Casing:** Minimum `12px` (`text-xs`) across all UI elements; **Sentence case everywhere** (zero `UPPERCASE` wide-tracked labels); no negative tracking on small text (`< 16px`).

---

## 5. Standard Layout & Component Patterns

1. **Page Header (`PageHeader.tsx`):** Optional sentence-case eyebrow (`text-xs font-medium text-primary`), `h1` title, concise 1-sentence description, and full-width stacking actions on mobile (`sm:w-auto sm:flex-row`).
2. **Unboxed Horizontal KPI Strip:** Single horizontal strip (`border-y border-border/80 py-5` + `sm:divide-x`) displaying 3–6 headline metrics with `tabular-nums` without outer card boxes.
3. **Border-Bottom Horizontal Scroll Tabs:** Used in `/events`, `/events/{event}`, `/feedback-data`, and `/members` (`no-scrollbar overflow-x-auto border-b border-border/80` + `-mb-px min-h-11 border-b-2 border-primary text-primary`).
4. **Borderless Editorial Tables & Lists:** Separated solely by horizontal hairlines (`divide-y divide-border/70`) with subtle warm sand hover tint (`hover:bg-secondary/60`) and zero vertical gridlines. Pair with a vertical mobile card/list (`md:hidden`) on wide tables like `/members`, or an opaque sticky first column on matrices like `/attendance`.
5. **Recharts Styling & Varied Rhythm:** Horizontal dashed gridlines only (`stroke="#E5D9CC" vertical={false}`), WCAG AA plum-gray axis ticks (`#685B75`, `12px`), white rounded tooltips bordered in `#E5D9CC`, stacked bars ordered Deep Violet (`#3D236B`, `Leader FC`) → Royal Violet (`#7743DB`, `Member FC`) → Soft Lavender (`#C3ACD0`, `Participant`), and yearly area fills using `#7743DB` stroke with `#C3ACD0` fill (`fillOpacity={0.35}`). On `/head` and `/wilayah`, monthly analytics pair a `lg:col-span-7` BarChart (`Jumlah Meet`) with a `lg:col-span-5` ranked horizontal progress bar list (`Penambahan Anggota`) using `transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]`.
6. **Mobile-Safe Bottom Sheets (`SheetContent side="bottom"` & `DialogContent mobileSheet`):** Every mobile bottom sheet MUST span full width (`w-full inset-x-0 bottom-0`, never inheriting `w-[calc(100%-2rem)]` which shifts left on mobile), remain vertically scrollable (`max-h-[90dvh] overflow-y-auto`), and use `useVisualViewportInset` (`resources/js/hooks/use-visual-viewport-inset.ts`) to stay above the soft keyboard and auto-scroll focused inputs into view. On desktop (`sm:`), `DialogContent mobileSheet` transitions cleanly to a centered rounded modal.
7. **Uniform Filter Modal/Sheet (`FilterSheetModal.tsx`):** All multi-filter listing and analytics pages (`/events`, `/internal-meetings`, `/members`, `/feedback-data`, `/head/feedback`, `/wilayah/feedback`, `/attendance`, `/calendar`, and inline calendar on `/home`) MUST use a consistent `Search` + `FilterTriggerButton` (`SlidersHorizontal` icon with active violet dot and count) + removable `ActiveFilterChips` + `FilterSheetModal` (`Reset filter` & `Terapkan`) rather than stacked inline `<select>` rows. Keep single-dropdown dashboard context switchers (`/head`, `/wilayah`, `/lead`) direct and lightweight.
8. **Searchable Area Combobox (`AreaCombobox.tsx`):** Never use native browser `<datalist>` for Kecamatan / Kelurahan selection (mobile keyboards hide or ignore suggestions). Always use inline `AreaCombobox` so options appear immediately upon tap, filter in real time, cascade `Kelurahan / Desa` based on selected `Kecamatan`, and normalize custom out-of-area entries to Title Case via `"Gunakan area lain: ..."`.
9. **Shortcut Icon Grid (Max 8 Slots):** Any shortcut icon grid/strip (such as on `/home`) MUST display at most **8 slots** (`grid-cols-4`). If a role has `<= 8` shortcut items, display all of them. If a role has **`> 8`** items, display the **7 priority items first** and make the **8th slot a mandatory `Lainnya` trigger** (`LayoutGrid` or `MoreHorizontal` from `lucide-react`) that opens a full-width (`w-full`) mobile-first bottom sheet (`SheetContent side="bottom"`) with `>= 44px` (`min-h-12`) touch targets for the remaining items. Implement via `partitionShortcutTiles()` in `resources/js/lib/shortcuts.ts`.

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
- **Minimalist Labels & Product Branding:** Use **`History Maker Super App`** as the application brand (never `"Family Care Hub"`). Avoid redundant technical parentheticals such as `(PIN 4-Digit)`, `(PIN 4-Digit · 24 Jam)`, or `(Participant)` in buttons, menu descriptions, and modal titles; keep `(Opsional)` only on optional form fields where clarity helps.
