"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bookmark, Check, ExternalLink, ShoppingCart, Star } from "lucide-react";
import { formatPrice } from "@/lib/format";
import type { Product, ProductCard as Card } from "@/lib/types";

/** Union of the two product shapes returned by the API. */
export type AnyProduct = Product | Card;

interface ProductCardProps {
  product: AnyProduct;
  onSave?: (product: AnyProduct) => void;
  onCompare?: (product: AnyProduct) => void;
  onAddToBasket?: (product: AnyProduct) => void;
  saved?: boolean;
  compareSelected?: boolean;
  /** True when this product is already in the basket. */
  inBasket?: boolean;
  actionLabel?: string;
}

export default function ProductCard({
  product,
  onSave,
  onCompare,
  onAddToBasket,
  saved = false,
  compareSelected = false,
  inBasket = false,
  actionLabel,
}: ProductCardProps) {
  const rating = product.rating;
  const count = product.review_count ?? 0;
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="card card-hover shine group flex h-full flex-col gap-3 p-4"
      data-testid="product-card"
    >
      {/* Media — lazy, self-healing (falls back to a tinted glass plate). */}
      <div className="relative h-32 overflow-hidden rounded-xl border border-border bg-surface-2/60">
        {product.image_url && !imgFailed ? (
          /* eslint-disable-next-line @next/next/no-img-element -- sample art and
             retailer CDNs are arbitrary hosts, so a plain lazy <img> is correct. */
          <img
            src={product.image_url}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{
              background:
                "radial-gradient(circle at 30% 25%, color-mix(in srgb, var(--accent) 30%, transparent), transparent 65%), var(--surface-2)",
            }}
            aria-hidden
          >
            <span className="display text-2xl font-black text-foreground/25">
              {product.title.slice(0, 1).toUpperCase()}
            </span>
          </div>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          {product.is_sample_data && (
            <span className="badge-sample" title="Demo dataset — not live listings">
              Sample data
            </span>
          )}
        </div>
      </div>

      <div className="flex items-start justify-between gap-2">
        <span className="badge">{product.merchant}</span>
        {onSave && (
          <button
            type="button"
            aria-label={saved ? "Remove from saved" : "Save product"}
            onClick={() => onSave(product)}
            className="btn-icon !p-1.5"
          >
            <Bookmark
              size={15}
              className={saved ? "fill-accent text-accent" : "text-muted"}
            />
          </button>
        )}
      </div>

      <div>
        <h3 className="font-semibold leading-snug">{product.title}</h3>
        {"brand" in product && product.brand && (
          <p className="mt-0.5 text-sm text-muted">{product.brand}</p>
        )}
      </div>

      <div className="flex items-center justify-between">
        <span className="display text-lg font-bold text-gradient">
          {formatPrice(product.price, product.currency)}
        </span>
        <div className="flex items-center gap-1 text-sm text-muted">
          <Star size={14} className="fill-warning text-warning" />
          {rating != null ? rating.toFixed(1) : "—"}
          <span className="text-xs">({count})</span>
        </div>
      </div>

      <div className="mt-auto flex items-center gap-2">
        {onAddToBasket && (
          <button
            type="button"
            onClick={() => onAddToBasket(product)}
            aria-label={inBasket ? "Added to basket" : "Add to basket"}
            data-testid="add-to-basket"
            className={`btn-ghost flex flex-1 items-center justify-center gap-1.5 text-sm ${
              inBasket ? "border-accent text-accent" : ""
            }`}
          >
            {inBasket ? <Check size={14} /> : <ShoppingCart size={14} />}
            {inBasket ? "In basket" : "Add"}
          </button>
        )}
        {onCompare && (
          <button
            type="button"
            onClick={() => onCompare(product)}
            className={`btn-ghost flex-1 text-sm ${compareSelected ? "border-accent text-accent" : ""}`}
          >
            {compareSelected ? "Selected" : "Compare"}
          </button>
        )}
        {actionLabel && onSave && (
          <button
            type="button"
            onClick={() => onSave(product)}
            className="btn-ghost flex-1 text-sm"
          >
            {actionLabel}
          </button>
        )}
        {product.product_url && (
          <a
            href={product.product_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost flex items-center gap-1 text-sm"
          >
            View <ExternalLink size={13} />
          </a>
        )}
      </div>
    </motion.article>
  );
}
