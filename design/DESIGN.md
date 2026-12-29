---
name: "JARVIS Telemetry HUD"
description: "Dark-mode tactical second-brain design system inspired by Stark's JARVIS HUD, built for daily productivity in Next.js, Tailwind CSS, and shadcn/ui."
---

## Overview

**JARVIS Telemetry HUD** is a dark-first, high-clarity design system crafted for a personal second-brain and task-organization workspace. Designed for a young Brazilian AI entrepreneur and student, it channels the precision of an Iron Man arc-reactor heads-up display—deep obsidian surfaces, crisp cyan telemetry accents, and tabular monospace readouts—while stripping away sci-fi clutter so the interface remains calm, fast, and practical for daily execution.

The aesthetic blends **Technical Minimalism** with **Tonal Layering**: zero heavy drop shadows, razor-thin 1px hairline borders, and subtle arc-reactor cyan rings reserved strictly for active AI states (such as voice listening and AI organization).

## Colors

The palette anchors on deep obsidian neutrals (`#0E141A` base surface, `#090F15` recessed canvas) to prevent eye strain and light halation during long work sessions. **Arc Cyan** (`#38BDF8` container / `#8ED5FF` foreground) drives primary actions, active navigation, and JARVIS AI telemetry. **Telemetry Amber** (`#FFB95F` / `#EE9800`) highlights medium priorities, streaks, and AI effort/cost indicators, while semantic **Success**, **Warning**, and **Danger** tokens are reserved exclusively for status, priority, and validation states.

- **Primary (`#8ED5FF` / `#38BDF8`):** Active navigation, primary CTAs, AI organizing triggers, and progress arcs.
- **Secondary (`#FFB95F`):** Telemetry highlights, amber status indicators, and secondary accents.
- **Surfaces (`#090F15` to `#2F353C`):** Stepped obsidian containers that separate sidebar, board columns, cards, and modals without heavy shadows.

```yaml
colors:
  primary: "#8ED5FF"
  on-primary: "#00354A"
  primary-container: "#38BDF8"
  on-primary-container: "#004965"
  secondary: "#FFB95F"
  on-secondary: "#472A00"
  secondary-container: "#EE9800"
  on-secondary-container: "#5B3800"
  tertiary: "#FFC176"
  on-tertiary: "#472A00"
  tertiary-container: "#F1A02B"
  on-tertiary-container: "#613B00"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#93000A"
  on-error-container: "#FFDAD6"
  background: "#0E141A"
  on-background: "#DDE3EC"
  surface: "#0E141A"
  surface-dim: "#0E141A"
  surface-bright: "#343A41"
  surface-container-lowest: "#090F15"
  surface-container-low: "#161C22"
  surface-container: "#1A2027"
  surface-container-high: "#252B31"
  surface-container-highest: "#2F353C"
  on-surface: "#DDE3EC"
  surface-variant: "#3E484F"
  on-surface-variant: "#BDC8D1"
  outline: "#87929A"
  outline-variant: "#3E484F"
  inverse-surface: "#DDE3EC"
  inverse-on-surface: "#2B3138"
  inverse-primary: "#00668A"
  shadow: "#000000"
  scrim: "#000000"
  success: "#4EDEA3"
  on-success: "#003824"
  success-container: "#005236"
  on-success-container: "#6FFBBE"
  warning: "#FFB95F"
  on-warning: "#472A00"
  warning-container: "#653E00"
  on-warning-container: "#FFDDB8"
  danger: "#FFB3AD"
  on-danger: "#68000A"
  danger-container: "#930013"
  on-danger-container: "#FFDAD7"
```

## Typography

A three-role technical pairing balances personality with rapid scannability:
- **Space Grotesk** (`headline`): Geometric, slightly futuristic proportions for screen titles, greetings, and KPI figures.
- **Geist** (`body`): High-legibility neo-grotesque for Kanban cards, descriptions, checklists, and navigation labels.
- **Geist Mono** (`mono`): Tabular monospace for HUD counters, dates, task ratios (`2/5`), and AI score readouts (`Esforço`, `Custo`, `Potencial`).

```yaml
typography:
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Geist"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Geist Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Geist Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

Designed for a **1440×1024 desktop web application** with a fixed `240px` left navigation rail and a fluid main workspace (`1200px` content area). Multi-column views (4-column Kanban board, 3-column Objetivos grid, 4-column Painel KPI row) use CSS Grid with a strict `4px`/`8px` spatial rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is achieved through **Tonal Layering** and **1px Hairline Outlines** (`outline-variant` `#3E484F`) rather than drop shadows:
- **Level 0 (`surface-container-lowest` `#090F15`):** Recessed Kanban column tracks and inset input wells.
- **Level 1 (`surface` `#0E141A`):** Main application canvas and persistent left sidebar.
- **Level 2 (`surface-container-low` `#161C22`):** Interactive task cards, KPI tiles, and goal cards with `1px` `outline-variant` borders.
- **Level 3 (`surface-container` `#1A2027` / `surface-container-high` `#252B31`):** Elevated modals (Detalhe do Cartão), quick-capture bar, and hover states, framed by a crisp `1px` cyan-tinted or `outline-variant` border.

## Shapes

**Crisp Technical 6px**: Corners are tight and engineered rather than pill-soft, evoking HUD instruments and shadcn/ui's clean geometry. Cards use `6px` (`md`), buttons and inputs use `4px` (`sm`), modals use `8px` (`lg`), and status/tag chips use `4px` or `full` only for circular indicator dots and avatar rings.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, mechanical, and restrained. Hover and focus transitions resolve in `100ms` so daily task triage feels instantaneous. Modal overlays and AI suggestion panels enter cleanly with a decelerating curve. Only `transform`, `opacity`, and `color` are animated, honoring `prefers-reduced-motion`.

**Framer Motion Implementation Guidelines (Next.js):**
- **Kanban Drag-and-Drop:** Apply `whileDrag={{ scale: 1.02, rotate: 1.5 }}` with a subtle `primary` hairline border highlight on lift, and a crisp spring drop (`stiffness: 420, damping: 32`).
- **Reactive Voice Waveform:** Drive SVG bar `scaleY` and `opacity` from live Web Audio API amplitude (`duration: 0.08`) when "Ouvindo…" is active; collapse to a steady 2px baseline when idle.
- **Staggered Card Entrance:** Animate board columns and goal cards with `staggerChildren: 0.04` and `y: 8 -> 0` (`surface-enter`).
- **Task Completion Micro-feedback:** On checkbox toggle, pulse the check icon (`scale: [0.85, 1.1, 1]`) and smoothly interpolate the card's progress bar width (`ease: [0.2, 0, 0, 1]`).

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

All interface copy is in **Brazilian Portuguese** (`pt-BR`), written in a direct, intelligent, encouraging-yet-concise tone suited to an AI co-pilot ("JARVIS") speaking to **Elias**.

- **Tone:** Sharp, helpful, tactical. Avoids corporate buzzwords; uses clear action verbs (`Organizar com IA`, `Novo objetivo`, `Adicionar passo`).
- **Capitalisation:** Sentence case for headings, buttons, and navigation items (`Captura rápida`, `Em execução`, `Ideias paradas há mais de 7 dias`).
- **Numbers & Dates:** `tabular-nums` in `Geist Mono` for counts (`2/5 tarefas`), percentages (`68%`), and Brazilian date formats (`15/01`, `há 9 dias`).
- **Do's and Don'ts:**
  - **Do** use `1px` `outline-variant` borders and tonal surface steps for separation.
  - **Do** keep HUD/arc-reactor accents focused on the JARVIS logo mark, active voice listening state, and AI suggestion headers.
  - **Don't** use external raster images, neon blur blobs, or `border-l-4` thick stripes on cards.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
