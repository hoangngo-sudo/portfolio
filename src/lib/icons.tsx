import type { ReactNode } from "react";

/**
 * Brand icons for skill pills and project tags: PNGs served from
 * public/icons/tags, looked up by normalized tag name.
 *
 * `flip` inverts a monochrome logo on one theme so it stays visible:
 * "dark" turns a black logo white on the dark theme, "light" turns a white
 * logo black on the light theme.
 */
interface IconEntry {
  file: string;
  flip?: "dark" | "light";
}

const ICONS: Record<string, IconEntry> = {
  python: { file: "python" },
  cpp: { file: "cpp" },
  java: { file: "java" },
  html: { file: "html" },
  css: { file: "css" },
  javascript: { file: "javascript" },
  typescript: { file: "typescript" },
  sqlite: { file: "sqlite", flip: "dark" },
  bash: { file: "bash" },
  react: { file: "react" },
  nodejs: { file: "nodejs" },
  p5js: { file: "p5js" },
  nextjs: { file: "nextjs" },
  git: { file: "git" },
  github: { file: "github", flip: "dark" },
  linux: { file: "linux" },
  docker: { file: "docker", flip: "dark" },
  vscode: { file: "vscode" },
  figma: { file: "figma" },
  intellij: { file: "intellij" },
  vite: { file: "vite" },
  webpack: { file: "webpack" },
  supabase: { file: "supabase" },
  bootstrap: { file: "bootstrap" },
  express: { file: "express", flip: "dark" },
  mongodb: { file: "mongodb" },
  motion: { file: "motion" },
  baseui: { file: "baseui", flip: "light" },
  tailwindcss: { file: "tailwindcss" },
  gsap: { file: "gsap" },
  gemini: { file: "gemini" },
  googleadk: { file: "google-adk" },
  chromadb: { file: "chromadb" },
  streamlit: { file: "streamlit" },
  mapbox: { file: "mapbox", flip: "dark" },
  paper: { file: "paper" },
};

/** Normalize a tag/key name for lookup: "Next.js" -> "nextjs", "Google ADK" -> "googleadk". */
function normalizeIconKey(key: string): string {
  return key.toLowerCase().replace(/[.\s]/g, "");
}

/** The icon image for a tag/key, or null if there is none. */
export function getIcon(key: string, size = 16): ReactNode | null {
  const entry = ICONS[normalizeIconKey(key)];
  if (!entry) return null;
  const flipClass = entry.flip ? ` invert-in-${entry.flip}` : "";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/icons/tags/${entry.file}.png`}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      loading="lazy"
      className={`shrink-0${flipClass}`}
      style={{ width: size, height: size }}
    />
  );
}
