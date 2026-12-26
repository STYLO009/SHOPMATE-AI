"use client";

/**
 * Compare: search the catalogue, pick 2–4 products and get a real
 * `/api/products/compare` result — difference detection, cheapest/best-value
 * flags, missing specs and price freshness. Nothing is synthesised locally.
 *
 * Searches MERGE into the grid (deduped) so products picked earlier stay
 * available for comparison — a new search never wipes the selection.
 */

import { FormEvent, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Scale, Search, Star, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import AuthGuard from "@/components/AuthGuard";
import PageHeader from "@/components/PageHeader";
import ProductCard from "@/components/ProductCard";
import { products as productApi, ApiRequestError } from "@/lib/api";
import { useBasket } from "@/context/BasketContext";
import { formatPrice } from "@/lib/format";
import type { ComparisonResult, Product } from "@/lib/types";

/** Upper bound for the merged grid so repeat searches can't grow it forever. */
const MAX_GRID = 48;

function CompareInner() {
  const { add: addToBasket, ids: basketIds } = useBasket();
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  // Bring the result into view the moment it arrives (it sits above the grid).
  useEffect(() => {
    if (comparison) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [comparison]);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setComparison(null);
    try {
      const res = await productApi.search({ query, limit: 24 });
      // Merge — never wipe what the user already picked for comparison.
      setProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const merged = [...prev];
        for (const p of res.products) {
          if (!seen.has(p.id)) {
            seen.add(p.id);
            merged.push(p);
          }
        }
        return merged.slice(0, MAX_GRID);
      });
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : "Product search failed.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = (product: Product) =>
    setSelected((ids) =>
      ids.includes(product.id)
        ? ids.filter((id) => id !== product.id)
        : ids.length < 4
          ? [...ids, product.id]
          : ids,
    );

  const compare = async () => {
    setBusy(true);
    setError("");
    try {
      setComparison(await productApi.compare(selected));
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : "Comparison failed.");
    } finally {
      setBusy(false);
    }
  };

  const onAddToBasket = async (p: Product) => {
    setError("");
    try {
      await addToBasket(p.provider_product_id);
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : "Could not update the basket.");
    }
  };

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <PageHeader
          icon={Scale}
          hue="#f472b6"
          title={
            <>
              Product <span className="text-gradient">comparison</span>
            </>
          }
          subtitle="Search the catalogue, choose two to four products, and compare known specifications side by side."
          actions={
            selected.length > 0 ? (
              <span className="badge border-accent text-accent">
                {selected.length} selected
              </span>
            ) : undefined
          }
        />

        <form
          onSubmit={search}
          className="glass mt-4 flex gap-3 rounded-2xl p-3"
        >
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-3.5 text-muted" />
            <input
              className="input !border-0 !bg-transparent !shadow-none pl-10"
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search laptops, phones, headphones…"
              aria-label="Search products"
            />
          </div>
          <button className="btn-primary flex items-center gap-2" disabled={busy}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            Search
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        )}

        {products.length > 0 && (
          <div className="glass mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <p className="text-sm text-muted">
              Select 2–4 products ({selected.length} selected)
            </p>
            <button
              className="btn-primary flex items-center gap-2"
              type="button"
              disabled={busy || selected.length < 2}
              onClick={() => void compare()}
              data-testid="compare-run"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Scale size={15} />}
              {busy ? "Comparing…" : "Compare selected"}
            </button>
          </div>
        )}

        {/* --------------------------------------------- comparison result */}
        {/* Rendered above the grid so it is on screen right after Compare. */}
        <div ref={resultRef}>
          {comparison && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass mt-6 overflow-hidden rounded-[1.5rem]"
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                <h2 className="display flex items-center gap-2 font-semibold">
                  <Scale size={16} className="text-accent-2" /> Comparison results
                </h2>
                <button
                  type="button"
                  className="btn-icon !p-1.5"
                  aria-label="Clear comparison"
                  onClick={() => setComparison(null)}
                >
                  <X size={14} />
                </button>
              </div>
              <div className="overflow-x-auto p-5">
                {comparison.verdict && (
                  <p
                    className="mb-3 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-sm"
                    data-testid="compare-verdict"
                  >
                    {comparison.verdict}
                  </p>
                )}
                <p className="text-sm text-muted">
                  Price difference:{" "}
                  {comparison.price_difference == null
                    ? "—"
                    : `₹${comparison.price_difference.toLocaleString("en-IN")}`}
                </p>
                <table className="mt-4 w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr>
                      <th className="p-2 text-xs uppercase tracking-wide text-muted">
                        Specification
                      </th>
                      {comparison.products.map((p) => (
                        <th key={p.id} className="p-2 align-bottom">
                          <span className="block max-w-[14rem] truncate font-semibold">
                            {p.title}
                          </span>
                          <span className="mt-1 flex flex-wrap gap-1">
                            {p.id === comparison.cheapest_product_id && (
                              <span className="badge-sample">Cheapest</span>
                            )}
                            {p.id === comparison.best_value_id && (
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
                    {/* Price + rating always shown so every column has values. */}
                    <tr className="border-t border-border">
                      <th className="p-2 text-xs font-medium text-muted">price</th>
                      {comparison.products.map((p) => (
                        <td key={p.id} className="p-2 font-semibold">
                          {formatPrice(p.price, p.currency)}
                          {p.id === comparison.cheapest_product_id && (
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
                      {comparison.products.map((p) => (
                        <td key={p.id} className="p-2">
                          <Star size={12} className="mr-1 inline fill-warning text-warning" />
                          {p.rating != null ? p.rating.toFixed(1) : "—"}
                          <span className="text-xs text-muted">
                            {" "}({p.review_count ?? 0})
                          </span>
                        </td>
                      ))}
                    </tr>
                    {comparison.spec_differences.map((diff) => (
                      <tr key={diff.spec} className="border-t border-border">
                        <th className="p-2 text-xs font-medium text-muted">
                          {diff.spec.replaceAll("_", " ")}
                        </th>
                        {comparison.products.map((p) => (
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
                {comparison.missing_specs.length > 0 && (
                  <p className="mt-3 text-xs text-muted">
                    Missing specifications: {comparison.missing_specs.join(", ")}
                  </p>
                )}
                {comparison.stale_products.length > 0 && (
                  <p className="mt-2 text-xs text-warning">
                    Price data older than 24h for {comparison.stale_products.length}{" "}
                    product(s) — refresh with a new search.
                  </p>
                )}
              </div>
            </motion.section>
          )}
        </div>

        {/* --------------------------------------------------- product grid */}
        {products.length > 0 && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onCompare={() => toggle(p)}
                compareSelected={selected.includes(p.id)}
                onAddToBasket={() => void onAddToBasket(p)}
                inBasket={basketIds.has(p.id) || basketIds.has(p.provider_product_id)}
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}

export default function ComparePage() {
  return (
    <AuthGuard>
      <CompareInner />
    </AuthGuard>
  );
}
