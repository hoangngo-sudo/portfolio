---
version: alpha
name: Portfolio
description: Single-page portfolio with a Dark and a Light theme. Each theme covers the whole page; no section mixes them.

# Primitives: one neutral gray scale, shared by both themes. Names carry no
# meaning; roles below say the job.
colors:
  white: oklch(1 0 0)
  gray.50: oklch(0.993 0 0)
  gray.100: oklch(0.942 0 0)
  gray.200: oklch(0.855 0 0)
  gray.300: oklch(0.763 0 0)
  gray.400: oklch(0.72 0 0)
  gray.450: oklch(0.674 0 0)
  gray.600: oklch(0.446 0 0)
  gray.650: oklch(0.375 0 0)
  gray.800: oklch(0.278 0 0)
  gray.850: oklch(0.254 0 0)
  gray.900: oklch(0.21 0 0)
  gray.950: oklch(0.162 0 0)
  shadow.light: rgb(0 0 0 / 0.06)
  shadow.dark-drop: rgba(0, 0, 0, 0.18)
  shadow.dark-highlight: rgba(255, 255, 255, 0.05)
  shadow.dark-ring: rgba(255, 255, 255, 0.02)

# Themes. Every theme defines the same roles; the switcher sets
# data-theme on <html> and the whole page follows. {x} references a primitive
# or another role.
themes:
  default: dark
  dark:
    roles:
      surface: "{gray.950}"
      surface-raised: "{gray.850}"
      surface-card: color-mix(in oklch, {gray.400} 6%, {gray.850})
      surface-card-hover: color-mix(in oklch, {accent} 15%, oklch(0 0 0 / 0.01))
      surface-inset: oklch(0 0 0 / 0.4)
      surface-chip-hover: color-mix(in oklch, {accent} 10%, oklch(0 0 0 / 0.01))
      surface-button: "{gray.850}"
      border-card: color-mix(in oklch, {accent} 10%, oklch(0 0 0 / 0.01))
      border-chip: color-mix(in oklch, {accent} 25%, oklch(1 0 0 / 0.01))
      content-primary: "{gray.100}"
      content-secondary: "{gray.200}"
      content-tertiary: "{gray.450}"
      content-on-image: "{gray.100}"
      accent: "{gray.400}"
      link: "{gray.100}"
    shadows:
      elevation-2: >-
        inset 0 1px 0 0 {shadow.dark-highlight}, inset 0 0 0 1px {shadow.dark-ring},
        0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 1px -0.5px {shadow.dark-drop},
        0 3px 3px -1.5px {shadow.dark-drop}
    vars:
      glow-lightness: 0.72
      glow-chroma: 0.15
      glow-blur: 8px
      glow-shell: oklch(1 0 0 / 0.06)
    contrast-more:
      content-tertiary: "{gray.300}"
  light:
    roles:
      surface: "{gray.50}"
      surface-raised: "{white}"
      surface-card: "{white}"
      surface-card-hover: color-mix(in oklch, {accent} 8%, oklch(1 0 0 / 0.01))
      surface-inset: oklch(0.21 0 0 / 0.05)
      surface-chip-hover: color-mix(in oklch, {accent} 10%, oklch(1 0 0 / 0.01))
      surface-button: "{gray.850}"
      border-card: color-mix(in oklch, {accent} 15%, oklch(1 0 0 / 0.01))
      border-chip: color-mix(in oklch, {accent} 25%, oklch(1 0 0 / 0.01))
      content-primary: "{gray.900}"
      content-secondary: "{gray.800}"
      content-tertiary: "{gray.600}"
      content-on-image: "{gray.100}"
      accent: "{gray.600}"
      link: "{gray.650}"
    shadows:
      elevation-2: >-
        0 0 0 1px {shadow.light}, 0 1px 1px -0.5px {shadow.light},
        0 3px 3px -1.5px {shadow.light}
    vars:
      glow-lightness: 0.7
      glow-chroma: 0.2
      glow-blur: 7px
      glow-shell: oklch(0.21 0 0 / 0.05)
    contrast-more:
      content-tertiary: "{gray.650}"

typography:
  fonts:
    heading: var(--font-allo)
    body: var(--font-allo)
    mono: var(--font-geist-mono)
    pixel: var(--font-geist-pixel)
  sizes: [xs, sm, base, xl, 3xl, 4xl, 6xl]
  weights: [normal, medium, semibold, bold]

rounded: [sm, DEFAULT, md, lg, xl, 2xl, full]

motion:
  easing:
    expo-out: [0.16, 1, 0.3, 1]
    out-cubic: [0.215, 0.61, 0.355, 1]
    out: [0, 0, 0.2, 1]
    in-out-cubic: [0.645, 0.045, 0.355, 1]
  spring:
    press: { stiffness: 600, damping: 20 }
---

# Portfolio design system

Generated output: `src/app/tokens.generated.css`, `src/config/themes.generated.ts`,
`src/lib/motion-tokens.ts`. Edit this file, then run `npx tsx scripts/ds-theme.ts`.
Never edit generated files by hand.

## Themes

Two themes, **Dark** (default) and **Light**, both neutral gray with no hue.
A theme covers the whole page: hero, every section and the footer change
together. There are no dark sections inside the light theme or the reverse, so
components never pick a color by which section they sit in. They use the roles
below, and the theme decides the value.

On a first visit the page follows the OS setting (`prefers-color-scheme`).
Once someone presses the toggle, their choice is saved and wins from then on.

## Surfaces

- **surface**: The page background. Every section uses it.
- **surface-raised**: Small things floating on the page.
  - Use: Tag pills, tooltips, round icon buttons.
- **surface-card** / **surface-card-hover**: Project, course and globe cards, and
  their hover fill. Pair with `.elevation-2`.
- **surface-inset**: A recessed panel inside a card.
  - Use: The "Recent Commit" panel on project cards.
- **surface-chip-hover**: Hover fill for tag pills.
- **surface-button**: The dark button surface used by `.btn-natural-accent`
  (chips, theme toggle, back to top). It is dark in both themes on purpose, so
  buttons read as solid dark buttons on the light page.
  - Avoid: Using it for anything but buttons. Use `surface-raised` instead.
- **border-card** / **border-chip**: Card and chip outlines.

## Content

Contrast on surface / surface-card. Dark theme, then light theme.

- **content-primary** (16.3 / 17.4): Headings and main text.
- **content-secondary** (12.4 / 14.4): Body copy and nav text. The page default.
- **content-tertiary** (6.6 / 7.4, lowest 4.9 on a dark card): Labels,
  metadata, timestamps.
- **content-on-image**: Text over a photo (the contact footer). Light in both
  themes, because the photo does not change with the theme.
  - Avoid: Anywhere that is not on a photo. Use `content-primary`.
- Button text is white (`.btn-natural`), because `surface-button` is dark in
  both themes (15.8:1).

## Rainbow glow shell

`.rainbow-shell` wraps the one highlighted nav chip. Its per-theme values live in
`themes.*.vars`:

- **glow-lightness** / **glow-chroma**: every hue of the rotating rainbow uses the
  same OKLCH lightness and chroma, so no color looks heavier than another as it
  turns. Light uses more chroma and a little less lightness so the glow still
  shows against a white page.
- **glow-blur**: how far the glow spreads past the shell.
- **glow-shell**: the shell's tint. It has no rim; the glow alone defines its edge.

## Accent

- **accent**: Progress bar, focus ring, heatmap highlights, scrollbar, and the
  "View all" link. Gray in both themes (7.8 / 7.4).
- **link**: Inline links inside body copy (16.3 / 10.0). Always underlined,
  because in the dark theme it matches content-primary.

## Type

Tailwind's default scale, limited to `text-xs`, `text-sm`, `text-base`, `text-xl`,
`text-3xl`, `text-4xl`, `text-6xl`. Weights: `font-normal`, `font-medium`,
`font-semibold`, `font-bold`. One family, Allo (variable, 300–700), for headings
and body. Geist Mono for code and commit hashes. `font-pixel` (Geist Pixel, one
weight) only on short tracked labels: the hero clock and section overlines.
Never on sentences; it is hard to read past a few words.

## Shape

Radii: `rounded-sm`, `rounded`, `rounded-md`, `rounded-lg`, `rounded-xl`,
`rounded-2xl`, `rounded-full`. Elevation: `.elevation-2`, which switches its
shadow stack with the theme.

## Motion

Import from `@/lib/motion-tokens`, never inline a curve.

- **EASE_OUT**: User-initiated interactions (hover, press release).
- **EASE_OUT_CUBIC**: Entrances started by the system.
- **EASE_EXPO_OUT**: Large, slow reveals (theme wipe). Also `var(--ease-expo-out)` in CSS.
- **EASE_IN_OUT_CUBIC**: Oscillations such as shakes.
- **PRESS_SPRING**: Tap and press feedback.

## Components

Reusable components live in `src/components/ui`. The design-system set:

- Chip, TagPill, ShowMoreButton, SpotlightCard, SectionWrapper, ArcTooltip

Everything else in `src/components/ui` is a product widget and may compose these.
