# LOGS — Design system

LOGS is an archive of New Zealand competitive running. The interface is
editorial, archival, data-led and understated: warm paper, charcoal ink,
hairline rules, one serif for headlines and figures, one mono for everything
else. This document records the audit that preceded the refinement, then the
system itself. `src/index.css` is the single source of tokens; this file
explains them.

---

## 1. Audit (December 2026)

The site already had a strong, coherent base (paper/ink palette, DM Serif
Display + DM Mono, hairline borders, square containers). The issues were
drift, not a missing identity.

### Colour

| Finding | Where |
| --- | --- |
| A saturated green (`#2f7d4f`, `#3a7a4a`) stood in for "secondary / comparison" — off-palette; sage `#7F9A7B` was never defined. | Compare athlete A, year-tile "best", report "Qualified" chip |
| Terracotta (`#B9552A`) unchanged in dark mode: 3.9:1 on the dark background, below AA for the small labels it is used on. | All `var(--accent)` text in dark mode |
| Terracotta used for small text at 4.3:1 in light mode (just under AA for 10px labels). | Shared-name chip, trail tag, "1st NZL", disclosure headings |
| Five unused legacy components carried ~70 hardcoded hex values. | `HeroSection`, `CourseRecordCard`, `RecentResults`, `UpcomingRaces`, `ProgressionChart` |
| `rgba(185,85,42,…)` hardcoded for the row highlight; `#1a1a18` hardcoded for `<option>` backgrounds. | `.tbl tr.row-hl`, `.cmp-select option` |
| shadcn HSL compat tokens had no dark-mode values. | `:root` |

### Typography

| Finding | Where |
| --- | --- |
| The wordmark is specified as Cormorant Garamond but rendered in DM Serif Display; Cormorant was not loaded. | Nav, footer |
| Page titles at seven different sizes: 32, 36, 48, 52, clamp(36–64), 76, 86 px. | NotFound, Profile-not-found, Results/Records/Athletes/Calculator, Compare, Race, Methodology, Athlete |
| Label sizes 8.5 / 9 / 9.5 / 10 / 10.5 / 11 px and tracking 0.04–0.22em used interchangeably for the same role. | Throughout |
| Eyebrow rendered a double dash ("— — Tools") where a literal "—" was typed in front of the `.eyebrow` rule. | Calculator, Athlete report |

### Components

| Finding | Where |
| --- | --- |
| Pills/chips/toggles were round (999px) on some pages and square on others, for the same control. | Race distance pills, chart toggles, Calculator chips, Compare rail vs Compare filter bar, A–Z grid |
| `.cmp-pill` and `.cmp-pill-row` defined twice with conflicting values. | `index.css` |
| Chart-series toggles rendered all "on" states as solid black pills, so the selected state was indistinguishable from the default. | Race averages chart |
| Section headers with a centred label between rules defined three times (`.lp-section-head`, `.athlete-profile .section-rule-bar`, `.methodology .section-rule-bar`). | Home, Athlete, Methodology |
| Five link-button styles for one role (dashed-underline text action). | `.help-link`, `.rail-reset`, `.canvas-share`, `.lp-more`, `.related-cell .more` |
| Four select styles, three boxed-input styles. | Races, Compare rail, Compare filter, pill-select |
| No visible keyboard focus state anywhere; disabled states inconsistent (0.25 / 0.3 opacity / none). | Global |
| Floating theme switch was a rounded capsule. | Global |

### Layout

| Finding | Where |
| --- | --- |
| Mobile gutter was 16px under 600px, 20px under 860px — two values for one role. | `.page` |
| Athlete performance tiles broke out of the 1280px container (full-bleed) while every other block on the page was contained. | Athlete profile |
| Section headings with a right-aligned note did not stack on mobile, squeezing the heading to 3–4 words per line. | Race profile, Trail race profile |
| Course-record dark card overflowed the viewport by ~50px on a 390px phone. | Race profile |
| Athlete report used a full-bleed dark header band; no other page header does. | Athlete report |

---

## 2. Tokens

All tokens live in `:root` (light) and `html[data-theme="dark"]` in
`src/index.css`. Existing short names (`--ink`, `--meta`, `--rule`…) are kept
because they are used in hundreds of places; semantic aliases sit alongside.

### Colour

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--bg` | `#F5F4F0` | `#14140F` | Page background (warm paper) |
| `--bg-alt` / `--hover` | `#EEECEA` | `#1A1A15` | Alternate rows, hover, current cell |
| `--bg-deep` | `#EBE9E4` | `#1E1E19` | Rails, insets |
| `--ink` | `#1A1A18` | `#ECE9DF` | Primary text, controls, structural rules |
| `--ink-soft` | `#2A2A26` | `#D9D6CC` | Long-form prose |
| `--meta` | `#6B6B65` | `#8A887F` | Secondary text, labels |
| `--rule` | `#C8C6BE` | `#2E2E28` | Borders |
| `--rule-soft` | `#DEDBD3` | `#23231E` | Row dividers, inner borders |
| `--accent` | `#B9552A` | `#D27C54` | **Terracotta** — PBs, course records, highlights, selected marks |
| `--accent-text` | `#A64A23` | `#D27C54` | Terracotta for small text (≥ 4.5:1) |
| `--accent-wash` | 8% terracotta | 14% terracotta | Highlighted row / tile background |
| `--sage` | `#7F9A7B` | `#93AD8F` | **Sage** — comparison data, supporting indicators (fills, lines) |
| `--sage-text` | `#566F52` | `#93AD8F` | Sage for text (≥ 4.5:1) |
| `--sage-wash` | 12% sage | 16% sage | Sage tile background |
| `--surface-dark`, `--on-dark`, `--on-dark-meta`, `--on-dark-rule` | | | Inverted feature cards |
| `--focus` | `--ink` | `--ink` | Focus ring |
| `--scrim` | 60% ink | 70% black | Overlay backdrop |

Semantic aliases: `--pb` and `--record` → `--accent`; `--cmp-a` (`--aA`) →
sage, `--cmp-b` (`--aB`) → terracotta; `--accent-good` → sage.

**Rules.** Terracotta appears only where a result is notable or an item is
selected — never decoratively. Sage marks comparison and supporting
information. Everything else is charcoal and greys. No further accent colours.

### Typography

| Role | Family | Token / class | Size |
| --- | --- | --- | --- |
| Wordmark | Cormorant Garamond 600 | `.wordmark-title` | 26px nav, 32px footer |
| Display (home hero, athlete name) | DM Serif Display | `--fs-display` | clamp(44px, 7vw, 86px) |
| Page title | DM Serif Display | `--fs-title`, `.page-title` | clamp(38px, 5vw, 64px) |
| Section title | DM Serif Display | `--fs-h2`, `.section-title` | clamp(24px, 2.6vw, 32px) |
| Card / sub-heading | DM Serif Display | `--fs-h3` | 22px |
| Figure XL / L / M / S | DM Serif Display | `--fs-fig-xl/l/m/s` | 64 / 46 / 28 / 22px |
| Body | DM Mono | `--fs-body` | 13px |
| Small | DM Mono | `--fs-small` | 11.5px |
| Label | DM Mono, upper | `--fs-label`, `.label` | 10.5px, 0.14em |
| Micro label | DM Mono, upper | `--fs-micro` | 9.5px, 0.18em |

Tracking: `--track-label` 0.14em, `--track-wide` 0.18em, `--track-title`
−0.025em. Line-heights: titles 0.96–1.05, body 1.6, prose 1.75. Figures always
use `font-variant-numeric: tabular-nums`.

### Space and layout

| Token | Value |
| --- | --- |
| `--max-w` | 1280px |
| `--gutter` | 40px desktop, 20px ≤ 860px |
| `--section-y` | 64px desktop, 40px ≤ 860px |
| `--pad-card` | 28px desktop, 20px ≤ 600px |
| `--space-1…7` | 4, 8, 12, 16, 24, 32, 48px |

Breakpoints: 1100px (tablet), 860px (gutter/section change), 700px (nav
collapses), 600px (phone).

### Lines, corners, elevation

`--hair: 0.5px` for every border; `--rule-strong: 1px` only for section rules
and the active underline. Corners are square (`--radius: 0`). The only round
shapes are data markers (chart dots) and the theme switch knob. No shadows.

---

## 3. Components

| Component | Class | Spec |
| --- | --- | --- |
| Navigation | `.nav`, `.nav-item` | Sticky, `--bg`, hairline bottom. Items: label type, `--meta`; hover `--ink`; active `--ink` + 1px terracotta underline. Collapses to a menu ≤ 700px. |
| Page header | `.page-head` | Eyebrow → `.page-title` → optional right-hand `.page-lede` (italic serif, `--meta`). Padding 56/40px (32/28px mobile), hairline bottom. Stacks ≤ 860px. |
| Section header | `.section-head` | Eyebrow + `.section-title`, optional `.section-note` right-aligned; stacks ≤ 700px. |
| Rule header | `.rule-head` | Centred micro label between 1px ink rules — used for chapter breaks on home, athlete and methodology. |
| Eyebrow | `.eyebrow` | 18px rule + label. Never preceded by a typed dash. |
| Button | `.btn` | Hairline ink border, label type; hover fills ink. `.btn-ghost`: `--rule` border, `--meta`, hover ink. Disabled 0.35 opacity. |
| Text action | `.link-action` | Label type, dashed `--rule` underline; hover ink. |
| Inline link | `.link` | Ink text, hairline `--rule` underline. |
| Input | `.input` (underline), `.field` (boxed) | Mono 13–14px, focus border `--ink`. |
| Select | `.select` | Boxed, square, chevron in `--meta`. `.pill-select` is the filled compact variant. |
| Pill / chip | `.pill` | Square, hairline. Hover ink border; active ink fill; `.pill.accent` terracotta outline. Same in dark rails (`.cmp-pill`). |
| Tabs | `.mode-tab` | Active: ink label + 3px terracotta bar. |
| Toggle | `.sw` | 28×16 track, square-cornered container. |
| Table | `.tbl` | Header: label type, `--rule` bottom. Rows: 13px, `--rule-soft` dividers, hover `--hover`. Highlight row: `--accent-wash` + 3px terracotta inset. Wrap in `.tbl-wrap` for horizontal scroll. |
| Data card | `.card`, `.card-dark` | Hairline border or inverted surface; `--pad-card`. |
| Stat | `.stat-k` / `.stat-v` | Micro label over a serif figure. |
| Tag / status | `.tag`, `.tag.accent`, `.tag.sage` | Square, hairline, micro label. |
| Chart legend | `.chart-legend`, `.legend-swatch` | Small mono `--meta`, 18px line swatches. Charts draw in `currentColor`; terracotta only for highlighted points. |

### Interaction states

| State | Treatment |
| --- | --- |
| Default | Hairline `--rule` border, `--meta` or `--ink` text |
| Hover | Border/text to `--ink`, or background to `--hover` for rows and cells. Never the only signal. |
| Selected | Controls (pills, segmented): ink fill with paper text. Navigation (nav, tabs, A–Z): ink text with terracotta mark. |
| Active (pressed) | Same as selected, no animation |
| Disabled | 0.35 opacity, `cursor: not-allowed` |
| Focus | `:focus-visible` 1px solid `--focus` outline, 2px offset — on every interactive element |

Touch targets are at least 32px tall on mobile; no information relies on hover.

---

## 4. Page patterns

### Calculator — mobile (≤ 700px)

`src/components/CalculatorMobile.tsx`, styles under `.cm-*` in `index.css`.
A pure view: all values come from `pages/Calculator.tsx`, and the pure
helpers live in `src/lib/paceCalc.ts`, so desktop and mobile cannot disagree.

- **Input card**: one hairline card with a `--bg-alt` header bar (ink rule
  beneath), a six-way square segmented control for distance, and large
  serif figure inputs (46px time, 30px pace) on underline fields.
- **Number-pad entry**: digits only; colons are placed from the right
  (`33000` → `3:30:00`). Tapping a figure selects it.
- **Semantic marks**: a 14×2px terracotta rule marks the field that drives
  the calculation (selected state) and "Beats Auckland CR" (record); a sage
  rule/square marks the approximate placing and the given distance
  (supporting / comparison).
- **Results**: tabs (Splits / Equivalents), active tab = ink label with a 2px
  terracotta underline; km/mi uses the standard square `.pill`.
- Every control is a 44px touch target; no rounded chips.

### Athlete results — season ledger (handoff 2a)

The standard format for every athlete profile's Results section
(`src/components/ResultsLedger.tsx`, styles in `src/styles/athlete-profile.css`).

- **Filter bar** (`.res-filter`): *Surface* — square `.pill` All / Road / Trail with
  `aria-pressed`, shown only when the athlete has run both; *Race* — native `.select`
  with a `<label>`, options "All races" then "Name (count)", shown only with more than
  one race. The bar is omitted when neither applies. While filtered, an `aria-live`
  status shows "n of N shown" and a `.link-action` "Clear filters".
- **Behaviour**: filters combine; a race includes all its sub-events; choosing a filter
  that conflicts with the other resets the other. Seasons emptied by a filter are hidden;
  order never changes.
- **Ledger**: outer grid `120px | 1fr` (season year in DM Serif 30px, set once), inner grid
  `1fr | 120 | 130 | 240 | 80` (event, distance, time, position, age band), 24px column gap,
  ink rule under the header, hairline between seasons, soft rule between rows.
  Event name in DM Serif 16.5px with "· sub-event" and location in meta; trail rows carry
  `.surf-tag.trail`; the time is right-aligned with a `.tag.accent` PB before it (withheld
  on shared-name profiles); position starts with a reserved 6×6 square, filled `--sage` for
  a podium, then place in ink, "/ field" and "· national placing" in meta.
  ARIA table roles; rows are focusable and Enter opens the race year.
- **Foot**: "N results logged · showing n".
- **≤ 860px**: header row hidden, year above its rows, each row stacks to
  event | time over distance | position; age band dropped.
