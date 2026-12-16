import React from "react";

interface SectionWrapperProps {
  id?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Shared section layout. Every section sits on the page surface; the active
 * theme (Dark or Light) decides the colors, so there is no per-section variant.
 */
export function SectionWrapper({ id, children, className = "" }: SectionWrapperProps) {
  return (
    <section id={id} className={`bg-surface text-content-secondary ${className}`}>
      <div className="mx-auto max-w-6xl px-[5%] py-16 md:py-20">
        {children}
      </div>
    </section>
  );
}

export function Overline({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-xs font-medium tracking-[2px] text-content-tertiary">
      {children}
    </p>
  );
}

export function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-8 text-balance font-heading text-3xl font-bold tracking-tight text-content-primary md:text-4xl">
      {children}
    </h2>
  );
}
