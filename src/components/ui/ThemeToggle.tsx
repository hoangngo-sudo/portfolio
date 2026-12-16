"use client";

import { motion, useReducedMotion } from "motion/react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useWebHaptics } from "web-haptics/react";
import { useSound } from "@web-kits/audio/react";
import { toggleOn, toggleOff } from "@/lib/audio/minimal";
import { useRef, useState } from "react";
import { AnimatedLabel } from "@/components/ui/AnimatedLabel";
import { PRESS_SPRING } from "@/lib/motion-tokens";

// Shake: movement that stays on screen uses ease-in-out.
// Spring only supports 2 keyframes; tween with ease-in-out-cubic
// handles the 6-frame oscillation naturally.
const SHAKE_TRANSITION = {
  type: "tween" as const,
  duration: 0.35,
  ease: [0.645, 0.045, 0.355, 1] as const, // ease-in-out-cubic
};

const SHAKE_KEYFRAMES = [0, -4, 4, -4, 4, 0];

const CROSSFADE_DURATION_MS = 250;
const DOUBLE_CLICK_THRESHOLD_MS = 300;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const haptic = useWebHaptics();
  const reduced = useReducedMotion();
  const playToggleOn = useSound(toggleOn);
  const playToggleOff = useSound(toggleOff);
  const btnRef = useRef<HTMLButtonElement>(null);
  const lastClickRef = useRef<number>(0);
  const isTransitioning = useRef(false);
  const wipeRef = useRef(false);
  const [isShaking, setIsShaking] = useState(false);
  // Set on the first click; until then label changes (the post-hydration
  // correction to a saved theme) swap without animating.
  const [hasSwitched, setHasSwitched] = useState(false);
  const nextLabel = theme === "dark" ? "Light" : "Dark";

  const handleClick = async () => {
    // Guard: ignore clicks during active page wipe
    if (wipeRef.current) return;

    const now = Date.now();
    const elapsed = now - lastClickRef.current;
    lastClickRef.current = now;

    // Rapid double-click during crossfade → shake + error haptic, skip toggle
    if (elapsed <= DOUBLE_CLICK_THRESHOLD_MS && isTransitioning.current) {
      haptic.trigger("error");
      if (!reduced) {
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 400);
      }
      return;
    }

    // Normal click → haptic + toggle
    haptic.trigger("medium");
    setHasSwitched(true);

    const newTheme = theme === "dark" ? "light" : "dark";

    // Play toggle sound: ascending for light, descending for dark
    if (newTheme === "light") playToggleOn();
    else playToggleOff();

    // Track transition window for double-click detection
    if (!reduced) {
      isTransitioning.current = true;
      setTimeout(() => {
        isTransitioning.current = false;
      }, CROSSFADE_DURATION_MS);
    }

    // Instant path: reduced motion or View Transitions API not supported
    if (!document.startViewTransition || reduced) {
      setTheme(newTheme);
      return;
    }

    // Animated path: diagonal wipe via View Transitions API
    wipeRef.current = true;
    document.documentElement.classList.add("diagonal-wipe-transition");
    try {
      const transition = document.startViewTransition(() => {
        setTheme(newTheme);
      });
      await transition.finished;
    } catch {
      // If startViewTransition threw synchronously, the callback never ran.
      // Fall back to instant switch so the user isn't stuck on the old theme.
      setTheme(newTheme);
    } finally {
      document.documentElement.classList.remove("diagonal-wipe-transition");
      wipeRef.current = false;
    }
  };

  return (
    <motion.button
      ref={btnRef}
      role="button"
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      suppressHydrationWarning
      onClick={handleClick}
      whileTap={reduced ? undefined : { scale: 0.96 }}
      transition={reduced ? { duration: 0 } : PRESS_SPRING}
      animate={
        isShaking
          ? { x: SHAKE_KEYFRAMES, transition: SHAKE_TRANSITION }
          : { x: 0 }
      }
      className="inline-flex cursor-pointer items-center gap-1 rounded-md btn-natural btn-natural-accent px-4 py-2 text-sm focus-ring select-none"
    >
      <span>Switch</span>
      {/* Same label swap as the email chip's "Copied!": the old word slides out
          right with a blur while the new one slides in from the side the page
          wipe comes from (dark from the right, light from the left). Animates
          only after a click, so the post-hydration correction is instant. */}
      <AnimatedLabel
        label={nextLabel}
        enterFrom={nextLabel === "Light" ? "right" : "left"}
        instant={!!reduced || !hasSwitched}
      />
    </motion.button>
  );
}

