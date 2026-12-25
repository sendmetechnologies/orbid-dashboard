# Orbid Admin Design System

Register: **Product** — internal operations console, dense working surface, dark brand-refined theme.
Created from the actual M1 frontend tokens in `src/styles.css`. Every token below is a real CSS custom property consumed by components.

## Color system

Dark-only strategy: deep navy operations canvas with warm gold accent restricted to primary actions, active navigation, emphasis and charts. No gradients, glow, glassmorphism or decorative graphics.

| Token | OKLCH | sRGB equivalent | Role |
|---|---|---|---|
| `--bg` | `oklch(0.15 0.03 263)` | `#050B18` | Page canvas |
| `--bg-sidebar` | `oklch(0.13 0.03 263)` | `#030713` | Navigation sidebar and login brand plane |
| `--surface` | `oklch(0.205 0.032 263)` | `#0F1726` | Panels, tables, modals, stat tiles |
| `--surface-2` | `oklch(0.25 0.032 263)` | `#192231` | Secondary buttons, hover rows, nested surfaces |
| `--surface-3` | `oklch(0.29 0.032 263)` | `#232B3B` | Raised hover, progress track, avatar base |
| `--border` | `oklch(0.36 0.03 263 / 0.55)` | `#353D4D · 55%` | Default panel/table dividers |
| `--border-strong` | `oklch(0.45 0.035 263 / 0.8)` | `#4B5669 · 80%` | Inputs, secondary buttons, modal edge |
| `--text` | `oklch(0.96 0.008 250)` | `#EEF2F7` | Primary text |
| `--text-2` | `oklch(0.85 0.018 255)` | `#C6CFDA` | Secondary text, body tables |
| `--muted` | `oklch(0.80 0.022 258)` | `#B5BECC` | Metadata, hints, labels, subdued icons |
| `--accent` | `oklch(0.79 0.15 72)` | `#F5A939` | Primary action, active nav, emphasis |
| `--accent-hover` | `oklch(0.85 0.14 75)` | `#FFC05A` | Primary hover |
| `--accent-ink` | `oklch(0.22 0.04 72)` | `#261704` | Text on gold primary |
| `--accent-bg` | `oklch(0.28 0.05 72 / 0.5)` | `#382409 · 50%` | Active nav tint, gold badge background |
| `--success` | `oklch(0.80 0.14 155)` | `#6AD895` | Success text/indicators |
| `--success-bg` | `oklch(0.29 0.05 155 / 0.55)` | `#143320 · 55%` | Success badge background |
| `--danger` | `oklch(0.80 0.15 25)` | `#FF948C` | Danger text, destructive action |
| `--danger-bg` | `oklch(0.27 0.06 25 / 0.55)` | `#3F1917 · 55%` | Danger badge/error surface |
| `--info` | `oklch(0.78 0.10 245)` | `#7FBEF3` | Informational status |
| `--info-bg` | `oklch(0.27 0.05 245 / 0.55)` | `#0E293D · 55%` | Info badge surface |
| `--warning` | `oklch(0.83 0.13 80)` | `#F3BD5C` | Warning text, pending state |
| `--warning-bg` | `oklch(0.28 0.05 80 / 0.5)` | `#362607 · 50%` | Warning badge surface |
| `--neutral-bg` | `oklch(0.28 0.02 263 / 0.7)` | `#242933 · 70%` | Neutral badges and pills |
| `--overlay` | `oklch(0.08 0.02 263 / 0.72)` | — | Modal and drawer scrim |

## Typography

- Display: **Bricolage Grotesque** (`--font-display`) for page titles, panel titles, metric values and brand moments.
- Body: **DM Sans** (`--font-body`) for all controls, tables, body copy and forms.
- Mono: system monospace stack (`--font-mono`) for references, IDs and tracking codes.
- Font files are local WOFF2 copies from the Orbid brand (`public/fonts/`).

Scale in use:

| Role | Size | Weight | Line height | Tracking |
|---|---|---|---|---|
| Page title | 28px (`1.75rem`), 24px ≤680px | 800 | 1.12 | -0.025em |
| Modal/panel large heading | 18–24px | 700–800 | 1.15–1.25 | -0.02em |
| Panel title | 16px | 700 | 1.25 | -0.012em |
| Metric XL | 34px (28px mobile) | 800 | 1.08 | -0.03em |
| Metric LG | 24px | 700 | 1.15 | -0.02em |
| Body / table | 13–14px | 400–600 | 1.45–1.5 | 0 |
| Metadata / labels | 10.5–12.5px | 500–600 | 1.4 | 0.01em |
| Nav group labels | 10.5px | 700 | 1.2 | 0.09em uppercase |

## Spacing scale

Base 4px. All layout, panel, gap and padding decisions use these steps:

`--s-1: 4px`, `--s-2: 8px`, `--s-3: 12px`, `--s-4: 16px`, `--s-5: 20px`, `--s-6: 24px`, `--s-7: 32px`, `--s-8: 40px`.

## Radius, elevation, focus

- `--radius-sm: 6px` — badges, small image tiles, compact pills.
- `--radius-md: 9px` — buttons, inputs, search bars, tabs-in-controls.
- `--radius-lg: 14px` — panels, stat tiles, approvals, login card surfaces.
- `--radius-xl: 18px` — modals only.
- Dots use `border-radius: 50%` for status indicators and avatar initials; not used on buttons or cards.
- `--shadow-panel` — inset hairline highlight + soft dark depth; borders do most separation work.
- `--shadow-modal` — elevated overlay depth only.
- Focus: global `:focus-visible` outline `2px solid var(--accent)` with `2px` offset; inputs additionally use a 3px gold ring via `box-shadow`.
- Reduced motion: all animation/transition durations collapsed under `prefers-reduced-motion: reduce`.

## Component tokens

- **Buttons** (`.btn`): `btn-primary` (gold), `btn-secondary` (raised surface + strong border), `btn-ghost` (subtle), `btn-danger` (danger fill + dark ink), `btn-sm`, `btn-icon`. States: hover, active, disabled, focus-visible.
- **Inputs** (`.input`, `.select`, `.textarea`): dark canvas fill, strong border, focus ring, invalid border. Labels are always visible; placeholders only show examples.
- **Panels** (`.panel`): bordered surface; `panel-flush` for table panels; panel head/body/notes.
- **Badges** (`.badge`): tones neutral/success/warning/danger/info/accent; optional semantic dot; never color alone (text label + dot).
- **Sidebar navigation** (`.nav-group`, `.nav-group-toggle`, `.nav-item`): 12 collapsible groups, one page button per data view (55 pages for Super Admin). Inline tab strips are not part of this system — page views live in the sidebar per the owner's navigation rule.
- **Tables** (`.table`): tabular figures, density ~44px rows, hover row, horizontal scroll wrapper on small viewports.
- **Modals** (`.modal`): focus trap, Escape close, previous focus restored, background scrim; sizes sm/md/lg.
- **Toasts**: bottom-right stack, auto-dismiss, tone border, close button.
- **Charts**: `BarChart` in mono blue with one gold emphasized series; `TrendLine` gold; tabular labels; accessible `role="img"` labels.

## Motion

- Calm product motion only: `--transition-fast: 140ms ease-out` for controls; modal enter 180ms (fade + 8px rise + 0.985 scale); toast 200ms; bars/trends transition height/width 320ms/300ms.
- No scroll reveals, no parallax, no bounce/elastic, no page-load splash. `prefers-reduced-motion` supported globally.

## Anti-references

- No purple/blue gradients, glass blur panels, neon halos, heavy drop shadows, feature-tile grids, pill-everything, emoji, exclamation marks or Title Case button copy.
- No inline tab/button strips switching page views; every data view is its own sidebar page. Modals are for actions and confirmations only.
- No decorative illustrations or invented icons; one icon family (Lucide) across the interface.
- No visible fake-data claim outside the explicit “Design preview · dummy data” controls; simulated mutations stay in memory.

## Not yet tokenized

- Responsive breakpoints (1220px, 1024px, 860px, 680px) are media-query literals because CSS custom properties are not usable in media conditions.
- A handful of one-off component sizes (chart heights, logo heights, modal widths, table cell widths) remain inline declarations by design scope; they derive from the spacing scale where possible.
