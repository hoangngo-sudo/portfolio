"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Dialog } from "@base-ui/react/dialog";
import { IconMagnifierSparkle2FillDuo18 } from "nucleo-ui-fill-duo-18";
import { searchItems, type SearchItem } from "@/lib/search";
import { smoothScrollToId } from "@/lib/scroll";
import { useWebHaptics } from "web-haptics/react";
import { useSound } from "@web-kits/audio/react";
import { expand, collapse } from "@/lib/audio/minimal";

export function SearchOverlay() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const shouldReduceMotion = useReducedMotion();
  const haptic = useWebHaptics();
  const playExpand = useSound(expand);
  const playCollapse = useSound(collapse);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 600, damping: 20 };

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      // Radix returns focus to the trigger after dialog closes (accessibility).
      // Use setTimeout to blur AFTER Radix finishes its focus management,
      // so the sibling chips don't stay blurred from :focus-within.
      setTimeout(() => triggerRef.current?.blur(), 50);
    }
  }, []);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchItems(query);
  }, [query]);

  // Group results by section
  const grouped = useMemo(() => {
    const map = new Map<string, SearchItem[]>();
    for (const item of results) {
      const list = map.get(item.section) ?? [];
      list.push(item);
      map.set(item.section, list);
    }
    return map;
  }, [results]);

  // Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Sound: expand on open, collapse on close
  const prevOpen = useRef(open);
  useEffect(() => {
    if (open && !prevOpen.current) playExpand();
    if (!open && prevOpen.current) playCollapse();
    prevOpen.current = open;
  }, [open, playExpand, playCollapse]);

  const handleSelect = useCallback(
    (item: SearchItem) => {
      setOpen(false);
      setQuery("");
      if (item.href) {
        window.open(item.href, "_blank", "noopener,noreferrer");
      } else {
        // Delay scroll until after dialog unmounts
        requestAnimationFrame(() => {
          smoothScrollToId(item.sectionId);
        });
      }
    },
    []
  );

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger
        ref={triggerRef}
        render={({
          onAnimationStart: _a,
          onDragStart: _ds,
          onDragEnd: _de,
          onDrag: _d,
          onDragOver: _do,
          ...safeProps
        }) => (
          <div className="rainbow-shell button-group__item">
            <motion.button
              {...safeProps}
              onClick={(e) => {
                haptic.trigger("medium");
                setOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full btn-natural btn-natural-accent px-4 py-2 text-sm focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none select-none"
              whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
              transition={springTransition}
            >
              <IconMagnifierSparkle2FillDuo18 size={14} />
              Search
              <kbd className="hidden items-center justify-center rounded-md bg-white/10 px-1.5 py-1 text-[10px] font-medium leading-none text-content-secondary sm:inline-flex">
                Ctrl K
              </kbd>
            </motion.button>
          </div>
        )}
      />

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-100 bg-black/60 backdrop-blur-sm" />
        <Dialog.Popup aria-label="Search" className="fixed top-[15%] left-1/2 z-101 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 rounded-xl border border-border-card bg-surface-raised p-0 shadow-2xl">
          <div className="flex items-center gap-3 border-b border-border-card px-4 py-3">
            <IconMagnifierSparkle2FillDuo18 size={18} className="shrink-0 text-content-tertiary" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search"
              placeholder="Search skills, projects, courses..."
              className="flex-1 bg-transparent text-base text-content-primary outline-none placeholder:text-content-tertiary"
              autoFocus
            />
            <Dialog.Close className="rounded px-2 py-1 text-xs text-content-tertiary transition-colors duration-150 ease-out hover:bg-surface-card-hover hover:text-content-primary">
              ESC
            </Dialog.Close>
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-2">
            {query.trim() && results.length === 0 && (
              <div className="px-3 py-6 text-center">
                <p className="text-sm text-content-tertiary">
                  No results for &ldquo;{query}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="mt-2 text-sm text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:underline"
                >
                  Clear search
                </button>
              </div>
            )}

            {!query.trim() && (
              <p className="px-3 py-6 text-center text-sm text-content-tertiary">
                Start typing to search...
              </p>
            )}

            {Array.from(grouped.entries()).map(([section, items]) => (
              <div key={section} className="mb-2">
                <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-content-tertiary">
                  {section}
                </p>
                {items.map((item, i) => (
                  <motion.button
                    key={`${item.title}-${i}`}
                    onClick={() => handleSelect(item)}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                    transition={shouldReduceMotion ? { duration: 0 } : springTransition}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-150 ease-out hover:bg-surface-card-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-content-primary">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="truncate text-xs text-content-tertiary">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </motion.button>
                ))}
              </div>
            ))}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
