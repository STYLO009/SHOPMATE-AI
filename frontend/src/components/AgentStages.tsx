"use client";

/**
 * Live agent execution rail.
 *
 * Renders the canonical LangGraph pipeline and marks each node as
 * `pending` / `active` / `done` from the `stage` events the backend emits
 * while the graph actually runs (see SSE `event: stage`). Nothing here is
 * animated on a timer — a stage only moves forward when the server says a
 * node completed, so the rail can never claim progress that didn't happen.
 */

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { AGENT_STAGES } from "@/lib/agents";

interface AgentStagesProps {
  /** Node keys that have completed, in completion order. */
  completed: string[];
  /** Currently executing node key (undefined when idle). */
  active?: string | null;
  /** Label of the running stage as reported by the backend. */
  activeLabel?: string | null;
}

export default function AgentStages({
  completed,
  active,
  activeLabel,
}: AgentStagesProps) {
  const activeIdx = active ? AGENT_STAGES.findIndex((s) => s.key === active) : -1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="glass-soft stage-rail mt-4"
      data-testid="agent-stages"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
        <span className="relative flex h-2 w-2">
          <span
            className="absolute inset-0 rounded-full bg-accent"
            style={{ animation: "status-ping 1.4s ease-out infinite" }}
          />
          <span className="relative h-2 w-2 rounded-full bg-accent" />
        </span>
        Research graph running
      </div>

      <ol className="flex flex-col gap-2">
        {AGENT_STAGES.map((stage, i) => {
          const isDone = completed.includes(stage.key);
          const isActive = active === stage.key;
          const state = isDone ? "done" : isActive ? "active" : "pending";
          const label =
            isActive && activeLabel ? activeLabel : stage.label;

          return (
            <li key={stage.key} className="stage-node" data-state={state}>
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px]"
                style={{
                  borderColor: isDone
                    ? "color-mix(in srgb, var(--success) 70%, transparent)"
                    : isActive
                      ? "color-mix(in srgb, var(--accent) 80%, transparent)"
                      : "var(--border)",
                  background: isDone ? "var(--success)" : "transparent",
                  color: isDone ? "#04101f" : "transparent",
                }}
                aria-hidden
              >
                {isDone && <Check size={10} strokeWidth={3.5} />}
              </span>
              <span className="truncate">{label}</span>
              {isActive && (
                <span
                  className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                  style={{ animation: "status-ping 1.2s ease-out infinite" }}
                  aria-hidden
                />
              )}
              {!isDone && !isActive && activeIdx > -1 && i > activeIdx && (
                <span className="ml-auto text-[10px] opacity-60">queued</span>
              )}
            </li>
          );
        })}
      </ol>
    </motion.div>
  );
}
