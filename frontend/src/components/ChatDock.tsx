"use client";

/**
 * Floating research chatbot docked at the bottom of every page.
 *
 * A launcher bubble expands into a compact chat panel that calls the same
 * `/api/chat?stream=true` endpoint as the full research page (conversation
 * id is kept so follow-ups share memory), so it shows the *real* agent
 * stages while the graph runs. Hidden on /chat itself — that route already
 * is the full-screen version of the same assistant.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Bot,
  MessageSquare,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { ApiRequestError, streamChat } from "@/lib/api";
import { AGENT_STAGES } from "@/lib/agents";
import { useAuth } from "@/context/AuthContext";

interface DockMessage {
  role: "user" | "assistant";
  text: string;
  /** Node keys finished so far (assistant messages only, while streaming). */
  done?: string[];
  /** Node key currently executing. */
  active?: string | null;
}

const GREETING: DockMessage = {
  role: "assistant",
  text: "Hi! I'm your ShopMate research agent. Ask me to find, compare or rank products — e.g. “best laptop under ₹60000”.",
};

const HIDDEN_ROUTES = ["/chat"];

/** One-line ticker of what the graph is doing right now. */
function StageTicker({ active, done }: { active?: string | null; done?: string[] }) {
  const finished = (done ?? []).length;
  const label = active
    ? (AGENT_STAGES.find((s) => s.key === active)?.label ?? "Working…")
    : finished > 0
      ? `${finished}/${AGENT_STAGES.length} agents finished`
      : "Starting research…";
  const pct = Math.round(
    (Math.min(finished + (active ? 0.5 : 0), AGENT_STAGES.length) /
      AGENT_STAGES.length) *
      100,
  );
  return (
    <div className="flex items-center gap-2 self-start px-1 text-[11px] text-muted">
      <span className="relative flex h-1.5 w-1.5 shrink-0">
        <span
          className="absolute inset-0 rounded-full bg-accent"
          style={{ animation: "status-ping 1.3s ease-out infinite" }}
        />
        <span className="relative h-1.5 w-1.5 rounded-full bg-accent" />
      </span>
      <span className="truncate">{label}</span>
      <span className="ml-auto shrink-0 tabular-nums">{pct}%</span>
      <span className="h-1 w-16 shrink-0 overflow-hidden rounded-full bg-surface-2">
        <span
          className="block h-full rounded-full transition-[width] duration-300"
          style={{
            width: `${pct}%`,
            background: "linear-gradient(90deg, var(--accent), var(--accent-2))",
          }}
        />
      </span>
    </div>
  );
}

export default function ChatDock() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<DockMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const hidden = HIDDEN_ROUTES.some((r) => pathname?.startsWith(r));

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setBusy(true);

    // The assistant bubble is appended once, then updated in place as the
    // backend reports real stage transitions — no fake timers.
    setMessages((m) => [...m, { role: "assistant", text: "", done: [], active: null }]);

    let reply = "";
    let error: string | null = null;
    let active: string | null = null;
    const done: string[] = [];

    try {
      await streamChat(
        { message: text, conversation_id: conversationId },
        (event, payload) => {
          if (event === "stage") {
            const key = String(payload.stage ?? "");
            if (!key) return;
            if (payload.phase === "start") {
              active = key;
            } else if (!done.includes(key)) {
              done.push(key);
              if (active === key) active = null;
            }
          } else if (event === "message") {
            const r = payload as unknown as { conversation_id: string; reply: string };
            reply = r.reply;
            setConversationId(r.conversation_id);
          } else if (event === "error") {
            error = (payload as { message?: string }).message ?? "Research failed.";
          }
          setMessages((m) =>
            m.map((msg, i) =>
              i === m.length - 1 && msg.role === "assistant"
                ? { ...msg, text: reply || msg.text, done: [...done], active }
                : msg,
            ),
          );
        },
      );
    } catch (err) {
      error =
        err instanceof ApiRequestError && err.status === 401
          ? "Please sign in to chat with the research agent."
          : err instanceof ApiRequestError
            ? err.message
            : "Something went wrong — please try again.";
    } finally {
      setMessages((m) =>
        m.map((msg, i) =>
          i === m.length - 1 && msg.role === "assistant"
            ? {
                ...msg,
                text: reply || error || msg.text,
                done: [...done],
                active: null,
              }
            : msg,
        ),
      );
      setBusy(false);
    }
  };

  if (hidden) return null;

  const streaming = messages[messages.length - 1];
  const showTicker = busy && streaming?.role === "assistant";

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 print:hidden">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="chat-dock-panel glass-strong flex h-[26rem] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl sm:w-96"
            data-testid="chat-dock-panel"
            role="dialog"
            aria-label="Research chat"
          >
            {/* Header */}
            <div className="relative flex items-center justify-between border-b border-border px-4 py-3">
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(120deg, color-mix(in srgb, var(--accent) 24%, transparent), color-mix(in srgb, var(--accent-2) 14%, transparent) 55%, transparent)",
                }}
                aria-hidden
              />
              <div className="relative flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-[#04101f]">
                  <Bot size={16} />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold">Research agent</p>
                  <p className="flex items-center gap-1 text-[11px] text-muted">
                    <span className="status-dot bg-success text-success" />
                    {user ? `Signed in as ${user.full_name.split(" ")[0]}` : "Guest session"}
                  </p>
                </div>
              </div>
              <div className="relative flex items-center gap-1">
                <Link
                  href="/chat"
                  className="btn-icon !p-1.5"
                  aria-label="Open full research page"
                  title="Open full research page"
                >
                  <Sparkles size={15} />
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-icon !p-1.5"
                  aria-label="Close chat"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="scroll-thin flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
            >
              {messages.map((m, i) => {
                const isLast = i === messages.length - 1;
                return (
                  <div
                    key={i}
                    className={`flex max-w-[90%] flex-col gap-2 ${
                      m.role === "user" ? "self-end items-end" : "self-start items-start"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          m.role === "user"
                            ? "bg-violet-500/25 text-violet-400"
                            : "bg-accent/20 text-accent"
                        }`}
                      >
                        {m.role === "user" ? <User size={12} /> : <Bot size={12} />}
                      </span>
                      <p
                        className={`whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                          m.role === "user"
                            ? "rounded-tr-sm bg-gradient-to-br from-accent to-accent-2 text-[#04101f]"
                            : "glass rounded-tl-sm"
                        }`}
                      >
                        {m.text ||
                          (m.role === "assistant" && isLast && busy ? (
                            <span
                              className="inline-block h-4 w-2 translate-y-[3px] bg-accent"
                              style={{ animation: "caret-blink 1s steps(1) infinite" }}
                              aria-hidden
                            />
                          ) : (
                            ""
                          ))}
                      </p>
                    </div>
                    {showTicker && isLast && (
                      <StageTicker active={m.active} done={m.done} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Composer */}
            <form
              onSubmit={send}
              className="flex items-center gap-2 border-t border-border p-3"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask the research agent…"
                className="input flex-1 !py-2 text-sm"
                aria-label="Chat message"
                data-testid="chat-dock-input"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="btn-primary !rounded-xl !p-2.5"
                aria-label="Send message"
                data-testid="chat-dock-send"
              >
                <ArrowUp size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Launcher */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close research chat" : "Open research chat"}
        data-testid="chat-dock-launcher"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-accent via-accent-2 to-[#a78bfa] text-[#04101f] shadow-lg shadow-accent/30 transition"
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
              <X size={22} />
            </motion.span>
          ) : (
            <motion.span key="chat" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
              <MessageSquare size={22} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
