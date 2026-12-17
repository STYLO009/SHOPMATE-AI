"use client";

/**
 * Route transition wrapper.
 *
 * App Router re-mounts `template.tsx` on every navigation, giving us a
 * clean mount point for a Liquid Glass page transition.
 *
 * IMPORTANT: this wrapper sits *above* every page, and pages render the
 * fixed sidebar (`<Navbar />`). A `transform` on an ancestor changes the
 * containing block for `position: fixed`, so the sidebar would drift and
 * stop being viewport-anchored. The transition is therefore opacity-only
 * (no transform, no filter) — page-level entrance motion lives in each
 * page's own `motion.div`s, which contain nothing fixed.
 *
 * `MotionConfig reducedMotion="user"` (root layout) makes reduced-motion
 * users get an instant cut.
 */

import { motion } from "framer-motion";
import type { ReactNode } from "react";

export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="flex min-h-full flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}
