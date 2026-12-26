"use client";

/**
 * Research chat — runs the LangGraph workflow with SSE progress streaming.
 *
 * Product cards, ranked recommendations, agent trace and follow-ups are all
 * rendered from the real backend payload; nothing is fabricated client-side.
 *
 * The progress rail is driven by the `stage` SSE events the API emits while
 * each graph node actually starts and completes, and the reply is revealed
 * progressively by <TypewriterText> (real text, no invented tokens).
 */

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Scale,
  Send,
  Sparkles,
  Star,
  User,
  X,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import AuthGuard from "@/components/AuthGuard";
import ProductCard from "@/components/ProductCard";
import AgentStages from "@/components/AgentStages";
import TypewriterText from "@/components/TypewriterText";
import {
  ApiRequestError,
  conversations as conversationsApi,
  products as productsApi,
  streamChat,
} from "@/lib/api";
import { useBasket } from "@/context/BasketContext";
import type { ChatResponse, ComparisonResult, RankedProduct } from "@/lib/types";
import { factorLabel, formatPrice, scorePercent } from "@/lib/format";

interface Entry {
  id: string;
  role: "user" | "assistant";
  text: string;
  response?: ChatResponse;
  error?: string;
  /** Reveal this reply progressively (set only for fresh turns). */
  animate?: boolean;
}

interface ActiveStage {
  key: string;
  label: string;
}

let seq = 0;

function ChatInner() {
  const params = useSearchParams();
  const { add: addToBasket, ids: basketIds } = useBasket();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [stageLabel, setStageLabel] = useState<string | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const [active, setActive] = useState<ActiveStage | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(
    params.get("c"),
  );
  const [openTrace, setOpenTrace] = useState(false);

  // Interactive comparison of ranked results (real /api/products/compare).
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [compareBusy, setCompareBusy] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [basketError, setBasketError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  /** One research turn over SSE, including live agent stage events. */
  const send = useCallback(
    async (text?: string) => {
      const message = (text ?? input).trim();
      if (!message || busy) return;
      setInput("");
      setBusy(true);
      setStageLabel("Connecting to the research graph…");
      setCompleted([]);
      setActive(null);
      setComparison(null);
      setCompareError(null);

      const userId = `u${++seq}`;
      setEntries((e) => [...e, { id: userId, role: "user", text: message }]);

      const assistantId = `a${++seq}`;
      const seen: string[] = [];
      let response: ChatResponse | null = null;
      let streamError: string | null = null;

      try {
        await streamChat(
          { message, conversation_id: conversationId },
          (event, payload) => {
            if (event === "stage") {
              const key = String(payload.stage ?? "");
              const label = String(payload.message ?? key);
              if (!key) return;
              if (payload.phase === "start") {
                setActive({ key, label });
                setStageLabel(label);
              } else {
                if (!seen.includes(key)) seen.push(key);
                setCompleted((c) => (c.includes(key) ? c : [...c, key]));
                setActive((a) => (a?.key === key ? null : a));
              }
            } else if (event === "status") {
              setStageLabel(String(payload.message ?? "Researching…"));
            } else if (event === "progress") {
              setStageLabel("Building your answer…");
            } else if (event === "message") {
              response = payload as unknown as ChatResponse;
            } else if (event === "error") {
              streamError =
                (payload as { message?: string }).message ?? "Research failed.";
            }
          },
        );
      } catch (err) {
        streamError =
          err instanceof ApiRequestError
            ? err.message
            : "Could not reach the server.";
      }

      setStageLabel(null);
      setBusy(false);
      setActive(null);
      setCompleted((c) => Array.from(new Set([...c, ...seen])));

      if (response) {
        const r = response as unknown as ChatResponse;
        setConversationId(r.conversation_id);
        setEntries((e) => [
          ...e,
          {
            id: assistantId,
            role: "assistant",
            text: r.reply,
            response: r,
            animate: true,
          },
        ]);
      } else {
        setEntries((e) => [
          ...e,
          {
            id: assistantId,
            role: "assistant",
            text: "Something went wrong running the research workflow.",
            error: streamError ?? "Unknown error",
          },
        ]);
      }
    },
    [busy, conversationId, input],
  );

  /* ------------------------------------------------- deep links / reload */
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const existingId = params.get("c");
    if (existingId) {
      void conversationsApi
        .get(existingId)
        .then((conversation) => {
          setConversationId(conversation.id);
          setEntries(
            conversation.messages.map((message) => {
              const meta = message.meta ?? {};
              const response =
                message.role === "assistant"
                  ? ({
                      conversation_id: conversation.id,
                      message_id: message.id,
                      reply: message.content,
                      intent: (meta.intent as string | null) ?? null,
                      products:
                        (meta.products as ChatResponse["products"]) ?? [],
                      ranked: (meta.ranked as ChatResponse["ranked"]) ?? [],
                      suggested_followups:
                        (meta.suggested_followups as string[]) ?? [],
                      trace: (meta.trace as ChatResponse["trace"]) ?? [],
                      errors: (meta.errors as string[]) ?? [],
                      llm_mode: (meta.llm_mode as string) ?? "unknown",
                      created_at: message.created_at,
                    } satisfies ChatResponse)
                  : undefined;
              return {
                id: message.id,
                role:
                  message.role === "user"
                    ? ("user" as const)
                    : ("assistant" as const),
                text: message.content,
                response,
              };
            }),
          );
        })
        .catch((err: unknown) => {
          setEntries([
            {
              id: `load-${Date.now()}`,
              role: "assistant",
              text: "Could not load this conversation.",
              error:
                err instanceof ApiRequestError
                  ? err.message
                  : "Please try again.",
            },
          ]);
        });
      return;
    }
    const q = params.get("q");
    if (q) window.setTimeout(() => void send(q), 0);
  }, [params, send]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries, busy, completed, active]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send();
  };

  const toggleCompare = (id: string) => {
    setCompareError(null);
    setCompareIds((ids) =>
      ids.includes(id)
        ? ids.filter((x) => x !== id)
        : ids.length < 4
          ? [...ids, id]
          : ids,
    );
  };

  const runCompare = async () => {
    if (compareIds.length < 2) return;
    setCompareBusy(true);
    setCompareError(null);
    try {
      setComparison(await productsApi.compare(compareIds));
    } catch (err) {
      setCompareError(
        err instanceof ApiRequestError
          ? err.message
          : "Comparison failed — please retry.",
      );
      setComparison(null);
    } finally {
      setCompareBusy(false);
    }
  };

  const addProductToBasket = async (productId: string) => {
    setBasketError(null);
    try {
      await addToBasket(productId);
    } catch (err) {
      setBasketError(
        err instanceof ApiRequestError
          ? err.message
          : "Could not add the product to your basket.",
      );
    }
  };

  const latest = [...entries]
    .reverse()
    .find((e) => e.role === "assistant")?.response;

  return (
    <>
      <Navbar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h1 className="display text-2xl font-bold">
              Research <span className="text-gradient">assistant</span>
            </h1>
            <p className="text-sm text-muted">
              Multi-agent graph · explainable ranking · persistent memory
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/history" className="btn-ghost text-sm">
              History
            </Link>
            <Link href="/compare" className="btn-ghost text-sm">
              Compare
            </Link>
          </div>
        </header>

        {/* Messages */}
        <section
          ref={listRef}
          className="scroll-thin mt-6 flex-1 overflow-y-auto pr-1"
          style={{ maxHeight: "58vh" }}
          data-testid="chat-messages"
        >
          {entries.length === 0 && !busy && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass mt-6 rounded-3xl p-7 text-center"
            >
              <Sparkles className="mx-auto text-accent-2" />
              <p className="display mt-3 font-semibold">
                Ask anything about buying
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                e.g. “Find a laptop under ₹60000 for gaming” or “Compare iPhone
                15 with Galaxy S24”.
              </p>
            </motion.div>
          )}

          <div className="flex flex-col gap-4">
            {entries.map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: "easeOut" }}
                className={`flex gap-3 ${
                  entry.role === "user" ? "justify-end" : ""
                }`}
              >
                {entry.role === "assistant" && (
                  <span className="glass mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-accent">
                    <Bot size={16} />
                  </span>
                )}
                <div
                  className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed ${
                    entry.role === "user"
                      ? "rounded-2xl rounded-br-md bg-gradient-to-br from-accent to-accent-2 text-[#04101f] shadow-[0_14px_30px_-16px_var(--accent)]"
                      : "glass rounded-2xl rounded-bl-md"
                  }`}
                >
                  {entry.role === "assistant" ? (
                    <TypewriterText
                      text={entry.text}
                      animate={Boolean(entry.animate)}
                      className="whitespace-pre-wrap"
                    />
                  ) : (
                    <p className="whitespace-pre-wrap">{entry.text}</p>
                  )}
                  {entry.error && (
                    <p className="mt-2 text-danger">{entry.error}</p>
                  )}
                </div>
                {entry.role === "user" && (
                  <span className="glass mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted">
                    <User size={16} />
                  </span>
                )}
              </motion.div>
            ))}
          </div>

          {/* Live agent execution rail — direct AnimatePresence child so the
              exit animation actually runs when the turn finishes. */}
          <AnimatePresence>
            {busy && (
              <AgentStages
                completed={completed}
                active={active?.key ?? null}
                activeLabel={active?.label ?? stageLabel}
              />
            )}
          </AnimatePresence>

          {/* Products from the latest turn */}
          {latest && latest.products.length > 0 && (
            <section className="mt-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                Products found
              </h2>
              {basketError && (
                <p role="alert" className="mt-2 text-xs text-danger">
                  {basketError}
                </p>
              )}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {latest.products.map((p) => (
                  <ProductCard
                    key={p.product_id}
                    product={p}
                    onCompare={() => toggleCompare(p.product_id)}
                    compareSelected={compareIds.includes(p.product_id)}
                    onAddToBasket={() => void addProductToBasket(p.product_id)}
                    inBasket={
                      basketIds.has(p.product_id)
                    }
                  />
                ))}
              </div>
            </section>
          )}

          {/* Ranked recommendations with factor breakdown */}
          {latest && latest.ranked.length > 0 && (
            <section className="mt-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                Ranked for you — with reasons
              </h2>
              <div className="mt-3 flex flex-col gap-3">
                {latest.ranked.slice(0, 5).map((r: RankedProduct, i: number) => (
                  <RankedRow
                    key={r.product.product_id}
                    rank={i + 1}
                    item={r}
                    selected={compareIds.includes(r.product.product_id)}
                    onToggle={() => toggleCompare(r.product.product_id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Comparison result (real /api/products/compare payload) */}
          <AnimatePresence>
            {(comparison || compareError) && (
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="glass mt-5 overflow-hidden rounded-3xl"
                data-testid="chat-comparison"
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
                    <Scale size={14} className="text-accent-2" /> Side-by-side
                  </h2>
                  <button
                    type="button"
                    className="btn-icon !p-1.5"
                    aria-label="Close comparison"
                    onClick={() => {
                      setComparison(null);
                      setCompareError(null);
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
                {compareError ? (
                  <p className="px-4 py-4 text-sm text-danger" role="alert">
                    {compareError}
                  </p>
                ) : comparison ? (
                  <ComparisonTable result={comparison} />
                ) : null}
              </motion.section>
            )}
          </AnimatePresence>

          {/* Agent trace */}
          {latest && latest.trace.length > 0 && (
            <section className="mt-5">
              <button
                type="button"
                onClick={() => setOpenTrace((v) => !v)}
                className="btn-ghost flex w-full items-center justify-between text-sm"
                data-testid="trace-toggle"
              >
                <span>
                  Agent trace ({latest.trace.length} steps · {latest.llm_mode})
                </span>
                <ChevronDown
                  size={15}
                  className={`transition-transform ${openTrace ? "rotate-180" : ""}`}
                />
              </button>
              {openTrace && (
                <ol className="glass-soft mt-2 flex flex-col gap-2 rounded-2xl p-3 text-xs text-muted">
                  {latest.trace.map((t, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-accent-2">▸</span>
                      <span>
                        <strong className="text-foreground">
                          {String(t.node ?? t.stage ?? t.agent ?? "step")}
                        </strong>
                        {t.detail
                          ? ` — ${t.detail}`
                          : t.message
                            ? ` — ${t.message}`
                            : ""}
                        {typeof t.status === "string" && (
                          <span
                            className={`ml-1.5 ${t.status === "ok" ? "text-success" : t.status === "error" ? "text-danger" : "text-warning"}`}
                          >
                            [{t.status}]
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          {/* Follow-ups */}
          {latest && latest.suggested_followups.length > 0 && (
            <section className="mt-5 flex flex-wrap gap-2">
              {latest.suggested_followups.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => void send(f)}
                  className="badge transition hover:border-accent hover:text-accent"
                >
                  {f}
                </button>
              ))}
            </section>
          )}

          {/* Sample-data honesty note */}
          {latest && latest.errors.length > 0 && (
            <p className="mt-4 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
              {latest.errors.join(" · ")}
            </p>
          )}

          <div ref={bottomRef} className="h-2" />
        </section>

        {/* Floating composer + comparison tray */}
        <div className="sticky bottom-4 z-10 mt-4 flex flex-col gap-2">
          <AnimatePresence>
            {compareIds.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="glass flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5"
                data-testid="compare-tray"
              >
                <span className="text-xs text-muted">
                  {compareIds.length} of 4 selected for comparison
                </span>
                <span className="flex gap-2">
                  <button
                    type="button"
                    className="btn-ghost !py-1.5 text-xs"
                    onClick={() => {
                      setCompareIds([]);
                      setComparison(null);
                    }}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="btn-primary !py-1.5 text-xs"
                    disabled={compareBusy || compareIds.length < 2}
                    onClick={() => void runCompare()}
                    data-testid="run-compare"
                  >
                    {compareBusy ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Scale size={13} />
                    )}
                    Compare
                  </button>
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <form
            onSubmit={onSubmit}
            className="glass-strong flex items-center gap-2 rounded-full py-2 pl-5 pr-2"
            data-testid="chat-form"
          >
            <Sparkles size={16} className="shrink-0 text-accent-2" aria-hidden />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about products, comparisons, reviews…"
              aria-label="Message"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="btn-primary flex shrink-0 items-center gap-2 !rounded-full !px-4 !py-2.5"
              data-testid="chat-send"
            >
              {busy ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
          <p className="text-center text-xs text-muted">
            Responses are computed by the research graph from real data —
            sample listings are labelled “Sample data”.
          </p>
        </div>
      </main>
    </>
  );
}

/* ------------------------------------------------------------------ row -- */

function RankedRow({
  rank,
  item,
  selected,
  onToggle,
}: {
  rank: number;
  item: RankedProduct;
  selected: boolean;
  onToggle: () => void;
}) {
  const [open, setOpen] = useState(false);
  const pct = scorePercent(item.final_score);
  const factors = Object.entries(item.factor_scores);

  return (
    <motion.div
      layout
      className="card overflow-hidden"
      data-testid="ranked-row"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 p-4 text-left"
        aria-expanded={open}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">
          {rank}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">
            {item.product.title}
          </span>
          <span className="block truncate text-xs text-muted">
            {formatPrice(item.product.price, item.product.currency)} ·{" "}
            {item.product.merchant}
          </span>
        </span>
        <span className="hidden w-28 shrink-0 sm:block">
          <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
            <span
              className="block h-full rounded-full"
              style={{
                width: `${pct}%`,
                background: "linear-gradient(90deg, var(--accent), var(--accent-2))",
              }}
            />
          </span>
          <span className="mt-1 block text-right text-[10px] uppercase text-muted">
            {pct}% match
          </span>
        </span>
        <span className="text-right">
          <span className="display block text-sm font-bold text-gradient">
            {pct}%
          </span>
          <span className="text-[10px] uppercase text-muted">match</span>
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            Why this ranked here
          </p>
          <div className="flex flex-col gap-1.5">
            {factors.map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 text-xs">
                <span className="w-36 shrink-0 truncate text-muted">
                  {factorLabel(k)}
                </span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${scorePercent(v)}%`,
                      background:
                        "linear-gradient(90deg, var(--accent-2), var(--accent))",
                    }}
                  />
                </span>
                <span className="w-8 shrink-0 text-right font-semibold">
                  {scorePercent(v)}%
                </span>
              </div>
            ))}
          </div>
          <ul className="mt-3 flex flex-col gap-1.5 text-xs text-muted">
            {item.reasons.map((r, i) => (
              <li key={i} className="flex gap-2">
                <CheckCircle2
                  size={13}
                  className="mt-0.5 shrink-0 text-success"
                />
                {r}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={selected}
            className={`btn-ghost mt-3 w-full text-sm ${selected ? "border-accent text-accent" : ""}`}
          >
            {selected ? "Selected for comparison" : "Add to comparison"}
          </button>
        </div>
      )}
    </motion.div>
  );
}

/* ---------------------------------------------------------- comparison -- */

function ComparisonTable({ result }: { result: ComparisonResult }) {
  return (
    <div className="overflow-x-auto p-4">
      {result.verdict && (
        <p
          className="mb-3 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-sm"
          data-testid="compare-verdict"
        >
          {result.verdict}
        </p>
      )}
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr>
            <th className="p-2 text-xs uppercase tracking-wide text-muted">
              Specification
            </th>
            {result.products.map((p) => (
              <th key={p.id} className="p-2 align-bottom">
                <span className="block max-w-[14rem] truncate font-semibold">
                  {p.title}
                </span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {p.id === result.cheapest_product_id && (
                    <span className="badge-sample">Cheapest</span>
                  )}
                  {p.id === result.best_value_id && (
                    <span className="badge border-accent text-accent">
                      Best value
                    </span>
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* Price + rating always shown so every column has real values. */}
          <tr className="border-t border-border">
            <th className="p-2 text-xs font-medium text-muted">price</th>
            {result.products.map((p) => (
              <td key={p.id} className="p-2 font-semibold">
                {formatPrice(p.price, p.currency)}
                {p.id === result.cheapest_product_id && (
                  <CheckCircle2
                    size={12}
                    className="ml-1 inline text-success"
                    aria-label="Cheapest"
                  />
                )}
              </td>
            ))}
          </tr>
          <tr className="border-t border-border">
            <th className="p-2 text-xs font-medium text-muted">rating</th>
            {result.products.map((p) => (
              <td key={p.id} className="p-2">
                <Star size={12} className="mr-1 inline fill-warning text-warning" />
                {p.rating != null ? p.rating.toFixed(1) : "—"}
                <span className="text-xs text-muted"> ({p.review_count ?? 0})</span>
              </td>
            ))}
          </tr>
          {result.spec_differences.map((diff) => (
            <tr key={diff.spec} className="border-t border-border">
              <th className="p-2 text-xs font-medium text-muted">
                {diff.spec.replaceAll("_", " ")}
              </th>
              {result.products.map((p) => (
                <td key={p.id} className="p-2">
                  {diff.values[p.id] ?? "—"}
                  {diff.better === p.id && (
                    <CheckCircle2
                      size={12}
                      className="ml-1 inline text-success"
                      aria-label="Better"
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {result.missing_specs.length > 0 && (
        <p className="mt-3 text-xs text-muted">
          Missing specifications: {result.missing_specs.join(", ")}
        </p>
      )}
      {result.stale_products.length > 0 && (
        <p className="mt-2 text-xs text-warning">
          Price data older than 24h for {result.stale_products.length} product(s)
          — refresh with a new search.
        </p>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <AuthGuard>
      <Suspense
        fallback={
          <div className="p-10 text-center text-muted">Loading…</div>
        }
      >
        <ChatInner />
      </Suspense>
    </AuthGuard>
  );
}
