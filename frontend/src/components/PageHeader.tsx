"use client";

/**
 * Standard page header used by every app route: a tinted glass banner with
 * the spectrum ribbon, an icon slot, title/subtitle and optional actions.
 *
 * Centralising it keeps spacing, typography (Sora display face) and the
 * glass treatment identical on dashboard, explore, deals, compare, saved,
 * watchlist, history and settings.
 */

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const RIBBON =
  "linear-gradient(90deg, #4f8cff, #22d3ee, #a78bfa, #f472b6, #fbbf24, #34d399)";

interface PageHeaderProps {
  icon?: LucideIcon;
  /** Accent hue for the icon chip — defaults to the brand accent. */
  hue?: string;
  title: ReactNode;
  subtitle?: string;
  actions?: ReactNode;
  /** Extra row rendered under the title (chips, counts, meta). */
  children?: ReactNode;
}

export default function PageHeader({
  icon: Icon,
  hue = "var(--accent)",
  title,
  subtitle,
  actions,
  children,
}: PageHeaderProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="glass relative overflow-hidden rounded-[1.5rem] px-5 py-5 sm:px-6"
    >
      <div className="h-1 w-full" style={{ background: RIBBON }} aria-hidden />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(60% 120% at 8% 0%, color-mix(in srgb, ${hue} 22%, transparent), transparent 62%)`,
        }}
        aria-hidden
      />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {Icon && (
            <span
              className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border"
              style={{
                background: `color-mix(in srgb, ${hue} 20%, transparent)`,
                color: hue,
                boxShadow: `inset 0 1px 0 color-mix(in srgb, ${hue} 40%, transparent)`,
              }}
              aria-hidden
            >
              <Icon size={20} />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="display text-2xl font-bold leading-tight sm:text-[1.7rem]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
      {children && <div className="relative mt-4">{children}</div>}
    </motion.header>
  );
}
