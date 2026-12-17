"use client";

/**
 * Saved products — everything the user bookmarked from Explore or a
 * research reply. Removing an item calls the real unsave endpoint and
 * only drops it from local state after the server confirms.
 */

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bookmark, ExternalLink } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import AuthGuard from "@/components/AuthGuard";
import PageHeader from "@/components/PageHeader";
import ProductCard from "@/components/ProductCard";
import { watchlist as savedApi, ApiRequestError } from "@/lib/api";
import type { SavedProduct } from "@/lib/types";

function SavedInner() {
  const [items, setItems] = useState<SavedProduct[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      savedApi
        .savedList()
        .then(setItems)
        .catch((e: unknown) =>
          setError(
            e instanceof ApiRequestError
              ? e.message
              : "Could not load saved products.",
          ),
        ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string) => {
    try {
      await savedApi.unsave(id);
      setItems((all) => all.filter((x) => x.product.product_id !== id));
    } catch (e) {
      setError(
        e instanceof ApiRequestError ? e.message : "Could not remove product.",
      );
    }
  };

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <PageHeader
          icon={Bookmark}
          hue="#a78bfa"
          title={
            <>
              Saved <span className="text-gradient">products</span>
            </>
          }
          subtitle="Products you've bookmarked for later — one click to reopen them in a comparison."
          actions={
            <span className="badge">{items.length} saved</span>
          }
        />

        {error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        )}

        {items.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((entry, i) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.3), duration: 0.3 }}
              >
                <ProductCard
                  product={entry.product}
                  onSave={() => void remove(entry.product.product_id)}
                  saved
                />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="glass mt-6 rounded-[1.5rem] p-10 text-center">
            <Bookmark className="mx-auto text-muted" size={26} />
            <p className="display mt-3 font-semibold">No saved products yet</p>
            <p className="mt-1 text-sm text-muted">
              Save one from Explore and it will appear here.
            </p>
            <Link href="/explore" className="btn-primary mt-5 inline-flex items-center gap-2">
              Browse the catalogue <ExternalLink size={14} />
            </Link>
          </div>
        )}
      </main>
    </>
  );
}

export default function SavedPage() {
  return (
    <AuthGuard>
      <SavedInner />
    </AuthGuard>
  );
}
