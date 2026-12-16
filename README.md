# *Portfolio Template* project

This is a portfolio I built with **Next.js 16**, **Tailwind CSS v4**, and **Motion**. It has a single-page layout with a photo gallery hero, an interactive globe, a GitHub contribution heatmap, and a highlighted Resume chip. One file, `portfolio.config.ts`, controls all site content, and `DESIGN.md` controls the look.

## Architecture

```mermaid
flowchart TB
    USER([User]) --> HERO["HeroSection<br/>Photo gallery + headline"]
    HERO --> |Scroll| SYNOPSIS["SynopsisSection<br/>About me + 3D Globe"]
    HERO --> |Scroll| PROJECTS["ProjectsSection<br/>SpotlightCards + GitHub heatmap + commit sparklines"]
    HERO --> |Scroll| SKILLS["SkillsSection<br/>Categorized skill pill grid"]
    HERO --> |Scroll| COURSES["CoursesSection<br/>SpotlightCard coursework"]
    HERO --> |Scroll| CONTACT["ContactSection<br/>Sticky footer — 'Online' text + social chips"]

    HAPTICS -.->|paired 1:1| AUDIO


    PROJECTS --> |GraphQL| GITHUB[("GitHub API<br/>Contribution data")]
    GITHUB --> |ISR cached| HEATMAP["GitHubHeatmap<br/>Contribution graph + AnimateNumber tooltip"]
    PROJECTS --> |REST| GHREST[("GitHub API<br/>Commit activity")]
    GHREST --> |ISR cached| COMMITS["ProjectCommitsWidget<br/>12-week sparkline"]

    SYNOPSIS --> GLOBE["Globe3D<br/>cobe WebGL + haptic drag + arcs"]

    USER --> |Toggle| THEME{"Dark / Light Theme"}
    THEME --> |localStorage| USER

    USER --> |Drag / Tap| HAPTICS["web-haptics<br/>Detent + light + medium"]
    USER --> |Click / Drag / Toggle| AUDIO["@web-kits/audio<br/>Synthesized UI sounds"]

    USER --> |Scroll| PROGRESS["ScrollProgressBar"]
    USER --> |Scroll down| FAB["BackToTopFAB"]
```

## Features

- **Config-driven**: One file, `portfolio.config.ts`, drives all site content.
- **Design system**: `DESIGN.md` is the single source for both theme palettes, color roles named by their job (`surface`, `surface-card`, `content-secondary`, `accent`…), fonts, radii, and motion curves. `scripts/ds-theme.ts` generates the CSS tokens, the theme module, and the motion tokens from it, so components never hardcode a color.
- **Photo gallery hero**: A desktop fanned layout shows spring arc tooltips on photos. A mobile swipeable card stack plays staggered entrance animations.
- **Interactive 3D globe**: A `cobe` WebGL globe sits in the about section. It supports drag rotation, haptic detents every ~15°, arc curves between markers, and distance labels. The globe turns dark with light pins in the dark theme and light with dark pins in the light theme.
- **GitHub heatmap**: A contribution graph shows year navigation, `AnimateNumber` digit-flip tooltips, and a distance-based spring ripple from the top-left. The GitHub GraphQL API feeds the data with ISR caching. A placeholder appears when you set no token.
- **Project drag carousel**: A horizontal drag-to-scroll carousel uses momentum with pure pointer events. It uses no animation library. Cards are `<a>` links with native link drag suppression.
- **Project commit sparklines**: Per-project GitHub commit activity shows the last 12 weeks.
- **Dark and Light themes**: Each theme covers the whole page, so there are no alternating dark and light sections. Both are neutral gray. A chip-style text button reads "Switch Light" or "Switch Dark" and goes straight to that theme. A first visit follows the OS setting (`prefers-color-scheme`); after someone presses the toggle, their choice is saved and wins. The switch uses an opacity and blur crossfade (250ms ease-out). It also uses a diagonal wipe transition (View Transitions API with clip-path, 0.7s, direction-aware keyframes). The toggle includes haptic and audio feedback. An anti-FOUC inline script prevents theme flash on load.
- **Scroll progress bar + Back-to-top FAB**: Feature flags toggle the scroll progress bar and the back-to-top button.
- **Categorized skill pills**: A categorized grid of theme-aware pills shows the tech stack. The pills use hover effects and local 512px PNG brand icons from `public/icons/tags`, with no CDN calls and no inline SVG. Most are rendered from [theSVG](https://thesvg.org/) at 512px; Gemini, Google ADK, ChromaDB, Streamlit, Mapbox and Paper are separate logo files. Monochrome logos flip per theme so they stay visible: GitHub, Docker, Express, SQLite and Mapbox turn white on dark, and Base UI turns black on light. An inline stack description paragraph includes embedded pill buttons with rounded corners.
- **Sticky footer contact**: Pure CSS sticky reveal lets content sections scroll over with `z-10`. The Contact section sits at `z-0`, pinned to the viewport bottom. Decorative "God bless you." text sits at the bottom edge.
- **SpotlightCard**: A radial-gradient glow follows the cursor on project and coursework cards. The accent color adapts to the active theme.
- **Shadow elevation**: One `elevation-2` class whose shadow stack comes from the active theme: a highlight-and-ring stack in Dark, a 3-layer soft shadow in Light.
- **Theme-aware contrast**: Every text color passes WCAG AA (4.5:1) on every surface in both themes; the lowest pair is tertiary text on a dark card at 4.9:1. `prefers-contrast: more` darkens or lightens the tertiary tier further.
- **Chip-style buttons**: Rounded interactive chips handle nav, contact, and back-to-top actions. An animated rainbow glow ring circles the Resume chip (set `highlight: true` on a nav link). Colors adapt to the active theme.
- **Web haptics**: Touch feedback works on chips, drags, globe rotation, and button taps.
- **Synthesized audio**: Dual-channel haptic and sound feedback accompanies every interaction. Ultra-subtle sine-wave tones from `@web-kits/audio` Minimal patch (9 sounds across 10 components) make the audio. The system auto-respects `prefers-reduced-motion`.
- **Themed scrollbar**: A thin accent-colored scrollbar stays consistent across all scroll containers.
- **Map pin avatars**: SVG map pin markers on the globe embed photos. They counter-rotate and tilt during drag.
- **Motion-optimized**: 83% of 28 animations are S or A-tier with zero layout thrashing. Standardized hover easing (ease-out-cubic) runs across Chip, ShowMoreButton, and TagPill. Theme crossfade tunes to 350ms, within the 400ms page-transition ceiling. Carousel momentum uses native browser `scrollTo`.
- **Accessible**: A skip-to-content link, semantic HTML, keyboard navigation, and `prefers-reduced-motion` support improve accessibility. Overlines and metadata pass WCAG AA in both themes.
- **SEO**: Open Graph tags, JSON-LD Person schema, and semantic heading hierarchy handle SEO.
- **Typography**: Allo (variable, 300–700, with Vietnamese) sets headings and body. Geist Pixel sets short tracked labels like the hero clock and section overlines. Geist Mono sets code and commit hashes.
- **Performance**: Static generation, self-hosted fonts via `next/font` (preloaded, with size-matched fallbacks), and Tailwind v4 deliver performance.

## Tech Stack

```mermaid
graph TD
    subgraph Framework
        NEXT["Next.js 16<br/>App Router + React 19"]
    end

    subgraph Styling
        TW["Tailwind CSS v4<br/>Zero runtime"]
    end

    subgraph Animation
        FM["Motion 12<br/>motion/react + motion"] 
        FMP["Motion Plus<br/>AnimateNumber digit-flip"]
    end

    subgraph Data
        GHAPI["GitHub GraphQL API<br/>Contribution heatmap"]
        GHREST["GitHub REST API<br/>Commit activity"]
    end

    subgraph Fonts
        ALLO["Allo + Geist Pixel<br/>Self-hosted via next/font/local"]
        GEIST["Geist Mono<br/>Code and commit hashes"]
    end

    subgraph Icons
        SKILL["theSVG<br/>Brand icons as local 512px PNGs"]
        NUCLEO["nucleo-ui-fill-duo-18<br/>UI icons"]
        NUCSOCIAL["nucleo-social-media<br/>Social icons"]
    end

    subgraph Haptics
        WH["web-haptics<br/>Touch feedback"]
    end

    subgraph Audio
        WKA["@web-kits/audio<br/>Declarative Web Audio synthesis"]
    end

    subgraph Globe
        COBE["COBE<br/>WebGL globe renderer"]
    end

    NEXT --> TW
    NEXT --> FM
    NEXT --> FMP
    NEXT --> GHAPI
    NEXT --> GHREST
    NEXT --> ALLO
    NEXT --> GEIST
    NEXT --> WH
    NEXT --> WKA
    NEXT --> COBE
```

| Dependency | Purpose |
|---|---|
| [Next.js 16](https://nextjs.org/) | App Router framework with React 19 |
| [Tailwind CSS v4](https://tailwindcss.com/) | Utility-first styling |
| [Motion 12](https://motion.dev/) | Spring animations from `motion/react` + `motion` for vanilla scroll utility |
| [Motion Plus](https://motion.dev/) | `AnimateNumber` for animated digit-flip counters |
| [Allo](https://allo.joshpuckett.me/) | Variable sans for headings and body, self-hosted from `src/fonts` (SIL OFL 1.1) |
| [Geist Pixel](https://github.com/vercel/geist-font) | Pixel face for short labels, self-hosted from `src/fonts` (SIL OFL 1.1) |
| [Geist](https://vercel.com/font) | Mono family via the `geist` package and `next/font` |
| [theSVG](https://thesvg.org/) | Brand icons for skill pills, project tags and the GitHub heatmap, saved as local 512px PNGs |
| [web-haptics](https://haptics.lochie.me/) | Touch haptic feedback |
| [@web-kits/audio](https://audio.raphaelsalaja.com/) | Declarative Web Audio synthesis for UI sound feedback |
| [COBE](https://cobe.vercel.app/) | WebGL globe renderer |
| [nucleo-social-media](https://www.npmjs.com/package/nucleo-social-media) | Social media icon SVGs (used in ContactSection chips) |
| [nucleo-ui-fill-duo-18](https://www.npmjs.com/package/nucleo-ui-fill-duo-18) | UI icon set for chip decorations |
| [interface-kit](https://www.npmjs.com/package/interface-kit) | Dev-mode UI inspection panel (InterfaceKit, dev only) |
| [vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) | Unit and component testing |
| [tsx](https://tsx.is/) + [yaml](https://eemeli.org/yaml/) | Run `scripts/ds-theme.ts`, which reads `DESIGN.md` and generates the tokens |
| Vercel | Recommended hosting with ISR support |

## <a name="credits">Acknowledgment</a>

These open-source projects made this project possible:

- Haptic feedback from [web-haptics](https://haptics.lochie.me/)
- UI sound synthesis from [@web-kits/audio](https://audio.raphaelsalaja.com/)
- Clipped WebGL globe card aesthetic from [COBE](https://cobe.vercel.app/)
- Theme toggle effect from [theme-toggle.rdsx.dev](https://theme-toggle.rdsx.dev/) using View Transition API
- [Allo](https://allo.joshpuckett.me/) by Josh Puckett, based on [Inter](https://github.com/rsms/inter), and [Geist Pixel](https://github.com/vercel/geist-font) by the Geist Project Authors, both under the SIL Open Font License 1.1 (license texts in `public/fonts`)

These websites and designs inspired this project:

- [braydoncoyer.dev](https://www.braydoncoyer.dev/): hero section gallery images display with spring-animated photo fan-out
- [Aceternity UI](https://ui.aceternity.com/): `ArcTooltip` animated tooltip pattern, and `SpotlightCard` cursor-following radial gradient


## Quick Start

```bash
# Clone
git clone <your-repo-url> my-portfolio
cd my-portfolio

# Install
pnpm install

# Configure edit with your info
# src/config/portfolio.config.ts

# Change colors, fonts, or motion: edit DESIGN.md, then regenerate
npx tsx scripts/ds-theme.ts

# Dev
pnpm dev

# Build
pnpm build
```

## Configuration

All content lives in [`src/config/portfolio.config.ts`](src/config/portfolio.config.ts).

| Section | Description |
|---|---|
| `meta` | Name, title, headline, description, production URL (`siteUrl`), OG image |
| `themes` | Fallback theme, used only if the saved choice and OS setting can't be read. The Dark and Light palettes live in `DESIGN.md` |
| `nav` | Navigation links (supports `external`, `download`, and `highlight` flags; `highlight` wraps one link in the rainbow glow) |
| `hero` | Desktop photo positions + mobile photo list |
| `sections.*` | Each section has `enabled: boolean` + content data (Contact: sticky footer outside content z-10 wrapper) |
| `features` | Toggle scroll progress, back-to-top, GitHub heatmap |

### GitHub Heatmap

To display real contribution data, create a `.env.local` file:

```
GITHUB_TOKEN=ghp_your_personal_access_token
```

The token needs the `read:user` scope. Without a token, the app shows a placeholder heatmap.

### Design tokens

[`DESIGN.md`](DESIGN.md) holds every color, font, radius, and easing curve, in YAML front matter with a written rule for each token. After editing it, run:

```bash
npx tsx scripts/ds-theme.ts          # regenerate the token files
npx tsx scripts/ds-theme.ts --check  # exit 1 if a generated file is out of date
```

The script writes `src/app/tokens.generated.css`, `src/config/themes.generated.ts`, and `src/lib/motion-tokens.ts`. Don't edit those by hand. Each theme in `DESIGN.md` defines the same roles, and the generated CSS swaps them under `[data-theme="dark"]` and `[data-theme="light"]` on `<html>`. Components use role classes such as `bg-surface`, `bg-surface-card`, `text-content-primary`, and `text-content-tertiary`, never raw colors, so they never need to know which theme is active.

### Images

Place images in the `public/` directory:

```
public/
├── photos/          # Hero gallery photos
├── og.png           # Open Graph image (1200×630 recommended)
├── resume.docx      # Downloadable resume (DOCX)
├── resume.html      # Web-rendered resume
├── icons/tags/      # Brand icon PNGs for skill pills and project tags
├── fonts/           # Font license texts (SIL OFL)
└── favicon.ico
```

Hero photos use `next/image` with `fill` layout for native lazy loading and zero layout shift.

## Project Structure

```
.
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout, fonts, theme init, JSON-LD, metadata API
│   │   ├── page.tsx                # Single page: conditionally renders sections from config
│   │   ├── robots.ts               # robots.txt metadata route
│   │   ├── sitemap.ts              # sitemap.xml metadata route
│   │   ├── globals.css             # Tailwind v4 + component CSS (buttons, elevation, rainbow shell)
│   │   └── tokens.generated.css    # Generated from DESIGN.md: color roles, easing, fonts
│   ├── components/
│   │   ├── providers/
│   │   │   ├── AudioProvider.tsx     # Audio context + localStorage persistence
│   │   │   ├── ThemeProvider.tsx     # Theme context: sets data-theme + saves the choice
│   │   │   └── ThemeScript.tsx       # Inline script: saved choice or OS setting, before first paint
│   │   ├── sections/
│   │   │   ├── HeroSection.tsx                 # Photo gallery + headline + stagger entrance
│   │   │   ├── SynopsisSection.tsx             # About + GitHub heatmap + globe
│   │   │   ├── ProjectsSection.tsx             # SpotlightCard project cards
│   │   │   ├── SkillsSection.tsx               # Categorized pill grid with local brand icons
│   │   │   ├── CoursesSection.tsx              # SpotlightCard coursework
│   │   │   ├── CourseShowMoreClient.tsx        # Client expand/collapse with staggered entrance
│   │   │   └── ContactSection.tsx              # Social link Chips with nucleo icons
│   │   └── ui/
│   │       ├── ArcTooltip.tsx           # Spring-animated arc tooltip for photo labels
│   │       ├── BackToTopFAB.tsx         # Floating action button (dark button surface, spring press)
│   │       ├── CardStack.tsx            # Mobile: swipeable photo card stack with 3D tilt
│   │       ├── Chip.tsx                 # Tag / link chip (rounded corners, dark button surface)
│   │       ├── SkylineBackground.tsx # Background image for contact section
│   │       ├── GitHubHeatmap.tsx        # Contribution graph (theme-aware SVG + AnimateNumber tooltip)
│   │       ├── Globe3D.tsx              # cobe WebGL interactive globe with haptic drag detents
│   │       ├── GlobeCard.tsx            # Clipped globe card wrapper (dynamic import + skeleton)
│   │       ├── MapPinAvatar.tsx         # SVG map pin marker with embedded photo
│   │       ├── Photo.tsx                # Single draggable photo with ArcTooltip
│   │       ├── PhotoGallery.tsx         # Desktop: staggered spring photo fan-out
│   │       ├── ProjectCommitsWidget.tsx # Per-project GitHub commit sparkline
│   │       ├── ProjectDragCarousel.tsx  # Drag carousel with momentum
│   │       ├── ScrollProgressBar.tsx    # Fixed top scroll indicator
│   │       ├── TagPill.tsx              # Project tag pill with a local brand icon
│   │       ├── SectionWrapper.tsx       # Shared section layout
│   │       ├── ShowMoreButton.tsx       # Expand/collapse toggle button
│   │       ├── SpotlightCard.tsx        # Polymorphic card with cursor-following radial glow
│   │       ├── StaggeredBlurText.tsx    # Staggered word-by-word blur entrance animation
│   │       └── ThemeToggle.tsx          # Theme switcher: chip-style text button + View Transitions API diagonal wipe (0.7s)
│   ├── config/
│   │   ├── portfolio.config.ts     # Single-file site configuration
│   │   └── themes.generated.ts     # Generated from DESIGN.md: theme names + role values for JS
│   ├── fonts/
│   │   ├── index.ts                # next/font/local setup for Allo and Geist Pixel
│   │   └── *.woff2, *-OFL.txt      # Font files and their licenses
│   ├── lib/
│   |   ├── clock.ts               # Realtime clock helpers
│   |   ├── color.ts               # Color manipulation utilities
│   |   ├── github.ts              # GitHub GraphQL client
│   |   ├── icons.tsx              # Tag-to-icon lookup over local PNGs, with per-theme flips
│   |   ├── motion-tokens.ts       # Generated from DESIGN.md: easing curves + press spring
│   |   ├── scroll.ts              # Spring-animated scroll utilities
│   |   └── audio/minimal.ts       # @web-kits/audio sound patch
│   ├── types/
│   │   └── config.ts               # TypeScript config interfaces
├── DESIGN.md                       # Design system: tokens + usage rules (source for generated files)
├── scripts/
│   ├── ds-theme.ts                 # Generates token files from DESIGN.md
│   └── optimize-photos.mjs         # Photo resize/WebP pipeline
└── public/
    ├── photos/                     # Hero gallery images
    ├── og.png                      # Open Graph image (1200×630)
    ├── resume.docx                 # Downloadable resume
    ├── resume.html                 # Web-rendered resume
    ├── icons/tags/                 # Brand icon PNGs (theSVG at 512px, plus six supplied logos)
    └── fonts/                      # Font license texts
```

## Deployment

Deploy to Vercel:

```bash
pnpm dlx vercel
```

Or build and serve statically:

```bash
pnpm build
pnpm start
```

## License

MIT
