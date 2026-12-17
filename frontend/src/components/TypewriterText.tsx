"use client";

/**
 * Progressive reveal of an already-received reply.
 *
 * The research graph returns its answer in one payload, so there are no
 * server tokens to render — this component animates the *real* text in
 * (never invents words) and is a no-op for users who prefer reduced motion.
 *
 * Constraints this implementation deliberately respects:
 *  - no ref writes during render: `onDone` is mirrored into a ref by an
 *    effect so the interval callback always sees the latest closure;
 *  - no synchronous setState inside an effect body: the starting count comes
 *    from the state initializer (identical on server and client, so no
 *    hydration mismatch) and every later update is queued from an interval
 *    or timeout *callback*;
 *  - the interval always clears on unmount, and `onDone` fires exactly once.
 *
 * Each instance is mounted once per message (the parent keys on the entry
 * id), so `text` never changes and the reveal never has to restart.
 */

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

interface TypewriterTextProps {
  text: string;
  /** Reveal progressively (false = paint the full string at once). */
  animate?: boolean;
  onDone?: () => void;
  className?: string;
}

const TICK_MS = 24;

export default function TypewriterText({
  text,
  animate = false,
  onDone,
  className,
}: TypewriterTextProps) {
  const prefersReduced = useReducedMotion() === true;
  const total = text.length;
  const [count, setCount] = useState(() => (animate ? 0 : total));
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  // Drive the reveal. Everything happens inside callbacks, never in the
  // effect body itself.
  useEffect(() => {
    if (!animate) return;

    if (prefersReduced) {
      const id = window.setTimeout(() => setCount(total), 0);
      return () => window.clearTimeout(id);
    }

    const step = Math.max(2, Math.ceil(total / 30));
    let current = 0;
    const id = window.setInterval(() => {
      current = Math.min(current + step, total);
      setCount(current);
      if (current >= total) window.clearInterval(id);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [animate, prefersReduced, total]);

  // Fire `onDone` exactly once, from an effect (never during render).
  useEffect(() => {
    if (!animate || count < total || doneRef.current) return;
    doneRef.current = true;
    onDoneRef.current?.();
  }, [animate, count, total]);

  const finished = count >= total;

  return (
    <span className={className}>
      {text.slice(0, count)}
      {animate && !finished && (
        <span
          className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-accent align-middle"
          style={{ animation: "caret-blink 1s steps(1) infinite" }}
          aria-hidden
        />
      )}
    </span>
  );
}
