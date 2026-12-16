<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Working in this repo

## Design system

- `DESIGN.md` is the single source for colors, fonts, radii, shadows and motion. Edit it, then run `npx tsx scripts/ds-theme.ts`. Never edit the generated files: `src/app/tokens.generated.css`, `src/config/themes.generated.ts`, `src/lib/motion-tokens.ts`. `npx tsx scripts/ds-theme.ts --check` fails if they are stale.
- There are two themes, Dark and Light, and each covers the whole page. `data-theme` on `<html>` switches every color at once.
- Use the color classes from `DESIGN.md` (`bg-surface`, `bg-surface-card`, `text-content-primary`, `text-content-tertiary`, `bg-accent`…). Never use raw hex/oklch values or Tailwind palette classes like `bg-white` or `text-gray-500`: they break one of the two themes. Check a change in both themes.
- Buttons use `.btn-natural .btn-natural-accent`, which is dark in both themes on purpose. Use `.elevation-2` for card shadows; it follows the theme.
- Fonts: Allo for headings and body, Geist Pixel (`font-pixel`) only for short tracked labels, Geist Mono for code. They are self-hosted in `src/fonts`; keep each `*-OFL.txt` next to its font and in `public/fonts`.

## Content and assets

- Site content lives in `src/config/portfolio.config.ts`.
- Skill and tag icons are PNGs in `public/icons/tags`, looked up by `getIcon()` in `src/lib/icons.tsx`. Add a new one there. Give a monochrome logo `flip: "dark"` (black logo) or `flip: "light"` (white logo) so it stays visible. Don't add CDN icon links or inline SVG.
- Hero photos go through `node scripts/optimize-photos.mjs`. It writes the WebP widths and `src/lib/photo-variants.ts`, which `<picture>` reads. A photo listed there without its WebP files renders as a broken image. The script also re-compresses every JPG in place, so don't rerun it on photos that are already processed.

## Setup and checks

- Use pnpm. `@motionplus/*` and `@aiforui/*` install from private registries (see `.npmrc`), which need `MOTION_TOKEN` set in your environment. `dev` and `build` load `.env.local`; without `GITHUB_TOKEN` there, the heatmap shows placeholder data.
- Before committing, run `pnpm typecheck`, `pnpm test`, `npx tsx scripts/ds-theme.ts --check` and `pnpm build`.
- `pnpm lint` already reports 6 errors and 3 warnings, in AudioProvider, Chip, Globe3D, MapPinAvatar, SkylineBackground and ThemeScript. Don't add new ones.
- `src/lib/*.test.ts` is gitignored, so tests there run locally but aren't committed.
