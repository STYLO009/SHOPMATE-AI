"use client";

/**
 * Client-side basket state.
 *
 * The basket itself lives server-side (per-user rows in the API); this
 * context only mirrors the running item count so the nav badge and product
 * cards stay in sync across pages. Every mutation re-reads the server
 * response — nothing is optimistically invented.
 *
 * Signed-out state is derived (`user ? serverCount : 0`) rather than
 * written, so logging out drops the badge to 0 without touching state.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { basket as basketApi, ApiRequestError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface BasketContextValue {
  /** Total quantity of items in the basket (0 when signed out). */
  count: number;
  /**
   * Ids of products currently in the basket — both the internal id and the
   * provider id (e.g. "SMP-LAP-001") so any card shape can be matched.
   */
  ids: Set<string>;
  /** Re-read the basket from the API. */
  refresh: () => Promise<void>;
  /** Add a product (internal or provider id) and update the count. */
  add: (productId: string, quantity?: number) => Promise<void>;
}

const BasketContext = createContext<BasketContextValue | null>(null);

/** Safe no-op used when a component renders outside <BasketProvider>
 *  (e.g. isolated component tests) — the badge simply reads 0. */
const EMPTY_IDS = new Set<string>();
const FALLBACK: BasketContextValue = {
  count: 0,
  ids: EMPTY_IDS,
  refresh: async () => {},
  add: async () => {},
};

function idsOf(b: { items: { product: { id: string; provider_product_id: string } }[] }) {
  return new Set(b.items.flatMap((i) => [i.product.id, i.product.provider_product_id]));
}

export function BasketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [serverCount, setServerCount] = useState(0);
  const [serverIds, setServerIds] = useState<Set<string>>(EMPTY_IDS);

  const refresh = useCallback(async () => {
    if (!user) return; // derived below — no state write needed
    try {
      const b = await basketApi.get();
      setServerCount(b.total_items);
      setServerIds(idsOf(b));
    } catch (err) {
      // Signed-out mid-flight: drop the badge rather than guessing.
      if (err instanceof ApiRequestError && err.status === 401) {
        setServerCount(0);
        setServerIds(EMPTY_IDS);
      }
    }
  }, [user]);

  // Initial / per-user load. Inlined as a promise chain (like AuthContext)
  // so no setState runs synchronously inside the effect body.
  useEffect(() => {
    if (!user) return; // signed-out badge is derived (0) — nothing to fetch
    let active = true;
    basketApi
      .get()
      .then((b) => {
        if (!active) return;
        setServerCount(b.total_items);
        setServerIds(idsOf(b));
      })
      .catch((err: unknown) => {
        if (!active) return;
        // Signed-out mid-flight: drop the badge rather than guessing.
        if (err instanceof ApiRequestError && err.status === 401) {
          setServerCount(0);
          setServerIds(EMPTY_IDS);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  const add = useCallback(async (productId: string, quantity = 1) => {
    const b = await basketApi.add(productId, quantity);
    setServerCount(b.total_items);
    setServerIds(idsOf(b));
  }, []);

  const value: BasketContextValue = {
    count: user ? serverCount : 0,
    ids: user ? serverIds : EMPTY_IDS,
    refresh,
    add,
  };

  return (
    <BasketContext.Provider value={value}>{children}</BasketContext.Provider>
  );
}

export function useBasket(): BasketContextValue {
  const ctx = useContext(BasketContext);
  return ctx ?? FALLBACK;
}
