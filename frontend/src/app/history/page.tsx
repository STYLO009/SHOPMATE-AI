"use client";

/**
 * Research history — every conversation on the account. Clicking a row
 * reopens it at `/chat?c=<id>`, where the messages (and their stored
 * metadata: ranked results, trace, follow-ups) are rehydrated from the API.
 */

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { History as HistoryIcon, MessageSquare, Trash2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import AuthGuard from "@/components/AuthGuard";
import PageHeader from "@/components/PageHeader";
import { conversations as conversationsApi, ApiRequestError } from "@/lib/api";
import type { Conversation } from "@/lib/types";

const HUES = ["#60a5fa", "#22d3ee", "#a78bfa", "#34d399", "#fbbf24", "#f472b6"];

function HistoryInner() {
  const [items, setItems] = useState<Conversation[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      conversationsApi
        .list()
        .then(setItems)
        .catch((e: unknown) =>
          setError(
            e instanceof ApiRequestError ? e.message : "Could not load history.",
          ),
        ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string) => {
    try {
      await conversationsApi.remove(id);
      setItems((all) => all.filter((item) => item.id !== id));
    } catch (e) {
      setError(
        e instanceof ApiRequestError
          ? e.message
          : "Could not delete conversation.",
      );
    }
  };

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <PageHeader
          icon={HistoryIcon}
          hue="#60a5fa"
          title={
            <>
              Research <span className="text-gradient">history</span>
            </>
          }
          subtitle="Return to a past conversation or remove it from your account."
          actions={<span className="badge">{items.length} conversations</span>}
        />

        {error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        )}

        <ul className="mt-5 flex flex-col gap-3">
          {items.map((item, i) => (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.3), duration: 0.3 }}
              className="card card-hover flex items-center gap-4 overflow-hidden p-4"
              style={{
                borderLeft: `3px solid ${HUES[i % HUES.length]}`,
              }}
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: `color-mix(in srgb, ${HUES[i % HUES.length]} 20%, transparent)`,
                  color: HUES[i % HUES.length],
                }}
                aria-hidden
              >
                <MessageSquare size={17} />
              </span>
              <Link
                href={`/chat?c=${encodeURIComponent(item.id)}`}
                className="min-w-0 flex-1"
              >
                <span className="block truncate font-medium">{item.title}</span>
                <span className="mt-1 block text-xs text-muted">
                  {item.message_count} messages ·{" "}
                  {new Date(item.updated_at).toLocaleString()}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => void remove(item.id)}
                className="btn-icon !p-2"
                aria-label={`Delete ${item.title}`}
              >
                <Trash2 size={15} />
              </button>
            </motion.li>
          ))}
        </ul>

        {items.length === 0 && (
          <div className="glass mt-6 rounded-[1.5rem] p-10 text-center">
            <HistoryIcon className="mx-auto text-muted" size={26} />
            <p className="display mt-3 font-semibold">No research conversations yet</p>
            <p className="mt-1 text-sm text-muted">
              Ask the agent anything and the full thread will be kept here.
            </p>
            <Link href="/chat" className="btn-primary mt-5 inline-block">
              Start a research thread
            </Link>
          </div>
        )}
      </main>
    </>
  );
}

export default function HistoryPage() {
  return (
    <AuthGuard>
      <HistoryInner />
    </AuthGuard>
  );
}
