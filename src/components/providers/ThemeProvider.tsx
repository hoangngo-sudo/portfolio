"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import config from "@/config/portfolio.config";
import {
  THEME_ROLES,
  type ThemeName,
  type ThemeRoles,
} from "@/config/themes.generated";

interface ThemeContextValue {
  theme: ThemeName;
  colors: ThemeRoles;
  setTheme: (theme: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "portfolio-theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Must match SSR: server has no localStorage, so always start with the
  // default theme. The useEffect below corrects the state after hydration.
  // Reading localStorage here (even behind typeof window guard) causes a
  // hydration mismatch because the server rendered the default theme.
  const [theme, setThemeState] = useState<ThemeName>(config.themes.default);

  // After hydration, adopt whatever <ThemeScript> put on <html> before first
  // paint (saved choice, else the OS setting). It already set data-theme, so
  // there is nothing to write to the DOM here.
  useEffect(() => {
    const resolved = document.documentElement.dataset.theme as ThemeName;
    // Defer to avoid the synchronous-setState-in-effect lint warning.
    const raf = requestAnimationFrame(() => setThemeState(resolved));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Clear stuck :focus/:hover on touch devices when the user scrolls or taps
  useEffect(() => {
    function onTouchStart() {
      if (document.activeElement && document.activeElement !== document.body) {
        (document.activeElement as HTMLElement).blur();
      }
    }
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    return () => document.removeEventListener("touchstart", onTouchStart);
  }, []);

  const setTheme = useCallback((next: ThemeName) => {
    setThemeState(next);
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.setAttribute("data-theme", next);
  }, []);

  return (
    <ThemeContext.Provider
      value={{ theme, colors: THEME_ROLES[theme], setTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
