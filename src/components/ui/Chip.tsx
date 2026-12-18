"use client";

import { useRef, useSyncExternalStore } from "react";
import type { MouseEventHandler, ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSound } from "@web-kits/audio/react";
import { tap } from "@/lib/audio/minimal";
import { PRESS_SPRING } from "@/lib/motion-tokens";
import { AnimatedLabel } from "@/components/ui/AnimatedLabel";

interface ChipProps {
  label: string;
  href?: string;
  external?: boolean;
  icon?: ReactNode;
  iconKey?: string;
  className?: string;
  id?: string;
  download?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

/**
 * Icon crossfade with blur + scale + opacity.
 * Shares the same duration and easing as AnimatedLabel so both
 * resolve together as one unified motion.
 * First render is a plain element with no animation to avoid
 * slide-in/scale-in on initial page load.
 */
const noopSubscribe = () => () => {};

function AnimatedIcon({ icon, iconKey, reduced }: { icon: ReactNode; iconKey?: string; reduced: boolean }) {
  /* false on the server and during hydration, true once hydrated. */
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);

  if (!icon) return null;
  if (!ready) {
    return <span style={{ display: "inline-flex" }}>{icon}</span>;
  }
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={iconKey}
        initial={reduced ? false : { opacity: 0, scale: 0.5, filter: "blur(4px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={reduced ? undefined : { opacity: 0, scale: 0.5, filter: "blur(4px)" }}
        transition={reduced ? { duration: 0 } : { duration: CROSSFADE.duration, ease: CROSSFADE.ease }}
        style={{ display: "inline-flex" }}
      >
        {icon}
      </motion.span>
    </AnimatePresence>
  );
}

const CROSSFADE = {
  slide:     6,           // px horizontal offset
  blur:      "2px",       // match ThemeToggle
  duration:  0.25,        // seconds; short because the user triggered it
  ease:      [0, 0, 0.2, 1] as const, // ease-out, matches EASE_OUT from motion-tokens
};

export function Chip({ label, href, external, icon, iconKey, className = "", id, download, onClick }: ChipProps) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const spanRef = useRef<HTMLSpanElement>(null);
  const playTap = useSound(tap);
  const reduced = useReducedMotion();

  const baseClasses =
    "inline-flex cursor-pointer items-center gap-2 rounded-lg btn-natural btn-natural-accent px-4 py-2 text-sm focus-ring";

// ease-out-cubic, matches ShowMoreButton + TagPill for consistent hover easing
const CHIP_TRANSITION = "var(--hover-transition)";

  if (href) {
    return (
      <motion.a
        ref={linkRef}
        id={id}
        href={href}
        download={download}
        onClick={(e) => {
          playTap();
          onClick?.(e);
          (e.currentTarget as HTMLElement).blur();
        }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        transition={reduced ? { duration: 0 } : PRESS_SPRING}
        className={`${baseClasses} ${className} outline-offset-2`}
        style={{ transition: CHIP_TRANSITION }}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        <AnimatedIcon icon={icon} iconKey={iconKey ?? label} reduced={!!reduced} />
        <AnimatedLabel label={label} enterFrom={label === "Copied!" ? "left" : "right"} instant={!!reduced} />
      </motion.a>
    );
  }

  return (
    <motion.span
      ref={spanRef}
      id={id}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          (onClick as unknown as React.KeyboardEventHandler)?.(e);
        }
      }}
      onClick={(e) => {
        playTap();
        onClick?.(e as unknown as React.MouseEvent<HTMLAnchorElement>);
        (e.currentTarget as HTMLElement).blur();
      }}
      whileTap={reduced ? undefined : { scale: 0.96 }}
      transition={reduced ? { duration: 0 } : PRESS_SPRING}
      className={`${baseClasses} cursor-pointer select-none ${className}`}
      style={{ transition: CHIP_TRANSITION }}
    >
      <AnimatedIcon icon={icon} iconKey={iconKey ?? label} reduced={!!reduced} />
      <AnimatedLabel label={label} enterFrom={label === "Copied!" ? "left" : "right"} instant={!!reduced} />
    </motion.span>
  );
}
