"use client";

/**
 * Shared shell for the three auth routes (sign in / sign up / reset).
 *
 * A detached glass slab with a spectrum ribbon and a decorative "refraction"
 * panel on large screens, so the auth screens read as part of the Liquid
 * Glass system instead of a plain card on a dark page. Pure presentation —
 * no data fetching, so it stays trivially testable.
 */

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

interface AuthShellProps {
  title: ReactNode;
  subtitle: string;
  children: ReactNode;
  /** Footer row under the card body (e.g. "Already registered?"). */
  footer?: ReactNode;
  /** Hide the decorative side panel (narrow screens already hide it). */
  side?: ReactNode;
}

const RIBBON =
  "linear-gradient(90deg, #4f8cff, #22d3ee, #a78bfa, #f472b6, #fbbf24, #34d399)";

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
  side,
}: AuthShellProps) {
  return (
    <main className="bg-grid flex flex-1 items-center justify-center px-4 py-14">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="glass-strong flex w-full max-w-4xl overflow-hidden rounded-[1.75rem]"
      >
        {/* ------------------------------------------------------- card */}
        <div className="relative flex-1 px-6 py-8 sm:px-9">
          <div className="h-1 w-full" style={{ background: RIBBON }} aria-hidden />

          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-accent"
          >
            <ArrowLeft size={13} /> Back to home
          </Link>

          <div className="mt-5 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent via-accent-2 to-[#a78bfa] text-[#04101f] shadow-[0_8px_18px_-8px_var(--accent)]">
              <Sparkles size={17} />
            </span>
            <span className="display text-gradient text-lg font-bold">ShopMate AI</span>
          </div>

          <h1 className="display mt-6 text-2xl font-bold leading-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>

          {children}
          {footer && (
            <div className="mt-5 border-t border-border pt-4 text-center text-sm text-muted">
              {footer}
            </div>
          )}
        </div>

        {/* -------------------------------------------------- side panel */}
        {side && (
          <aside
            className="relative hidden w-[19rem] shrink-0 overflow-hidden border-l border-border lg:block"
            aria-hidden="true"
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(90% 70% at 20% 10%, color-mix(in srgb, var(--accent) 45%, transparent), transparent 70%), radial-gradient(80% 70% at 90% 90%, color-mix(in srgb, var(--accent-2) 38%, transparent), transparent 70%)",
              }}
            />
            <div className="bg-grid absolute inset-0 opacity-70" />
            <div className="relative flex h-full flex-col justify-between p-7 text-sm">
              <p className="display text-lg font-semibold leading-snug text-foreground">
                Every recommendation, explained factor by factor.
              </p>
              <ul className="flex flex-col gap-3 text-muted">
                {[
                  "7 specialist agents",
                  "Real provider data",
                  "Sample data always badged",
                  "No black-box scores",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-2" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </motion.div>
    </main>
  );
}
