"use client";

import { useRef } from "react";

interface TagPillProps {
  tag: string;
  /** From getIcon(tag) in @/lib/icons, or null for a text-only pill. */
  icon?: React.ReactNode;
}

export function TagPill({ tag, icon }: TagPillProps) {
  const ref = useRef<HTMLSpanElement>(null);

  return (
    <span
      ref={ref}
      className="inline-flex h-6.5 cursor-default items-center gap-1.5 rounded-md border-0 bg-surface-raised px-1.5 py-0.5 text-xs font-medium leading-none text-content-tertiary elevation-2 [@media(hover:hover)]:hover:bg-surface-chip-hover [@media(hover:hover)]:hover:text-content-primary [&_img]:pointer-events-none [&_img]:shrink-0"
      style={{ transition: "var(--hover-transition)" }}
    >
      {icon}
      {tag}
    </span>
  );
}
