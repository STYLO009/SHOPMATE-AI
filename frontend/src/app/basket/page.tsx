"use client";

/**
 * Basket → place order → receipt.
 *
 * Items are added from Explore / Research / Compare ("Add" on a product
 * card). This page manages quantities, places a demo order against
 * POST /api/orders and renders the returned receipt. Placed orders can be
 * cancelled with a reason (the issue), which is stored on the receipt.
 * Nothing is charged: the receipt is clearly labelled as a sample order.
 */

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Receipt,
  ShoppingCart,
  Store,
  Trash2,
  X,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import AuthGuard from "@/components/AuthGuard";
import PageHeader from "@/components/PageHeader";
import { ApiRequestError, basket as basketApi, orders as ordersApi } from "@/lib/api";
import { useBasket } from "@/context/BasketContext";
import { formatPrice } from "@/lib/format";
import type { Basket, Order } from "@/lib/types";

const PAYMENT_METHODS = [
  { value: "cod", label: "Cash on delivery" },
  { value: "upi", label: "UPI (demo)" },
  { value: "card", label: "Card (demo)" },
];

/** Quick-pick reasons for cancelling — the free-text box always stays open. */
const CANCEL_REASONS = [
  "Ordered by mistake",
  "Changed my mind",
  "Found a better price",
  "Delivery too slow",
];

/** Inline "why are you cancelling?" form — used in receipts + history rows. */
function CancelForm({
  reason,
  onReason,
  error,
  busy,
  onSubmit,
  onClose,
}: {
  reason: string;
  onReason: (value: string) => void;
  error: string;
  busy: boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="w-full rounded-xl border border-danger/30 bg-danger/5 p-3"
      data-testid="cancel-form"
    >
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        Reason for cancelling (the issue)
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {CANCEL_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => onReason(r)}
            className={`badge transition ${
              reason === r
                ? "border-danger text-danger"
                : "hover:border-accent hover:text-accent"
            }`}
          >
            {r}
          </button>
        ))}
      </div>
      <textarea
        className="input mt-2 w-full resize-y"
        rows={2}
        value={reason}
        onChange={(e) => onReason(e.target.value)}
        placeholder="Describe the issue — e.g. ordered by mistake…"
        maxLength={500}
        aria-label="Reason for cancelling"
        data-testid="cancel-reason-input"
      />
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onSubmit}
          disabled={busy}
          className="btn-ghost border-danger/50 text-danger"
          data-testid="cancel-submit"
        >
          {busy ? "Cancelling…" : "Cancel order"}
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={onClose}
          disabled={busy}
        >
          Keep order
        </button>
      </div>
    </div>
  );
}

function BasketInner() {
  const { refresh } = useBasket();
  const [basket, setBasket] = useState<Basket | null>(null);
  const [pastOrders, setPastOrders] = useState<Order[]>([]);
  const [receipt, setReceipt] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState("cod");
  // Cancel flow — one open form at a time, keyed by the order id.
  const [cancelFor, setCancelFor] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");

  // Initial load — every setState happens after the awaited fetches.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [b, o] = await Promise.all([basketApi.get(), ordersApi.list()]);
        if (cancelled) return;
        setBasket(b);
        setPastOrders(o);
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof ApiRequestError ? e.message : "Could not load your basket.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const run = async (fn: () => Promise<Basket>) => {
    setError("");
    try {
      const next = await fn();
      setBasket(next);
      await refresh(); // keep the nav badge in sync
    } catch (e) {
      setError(
        e instanceof ApiRequestError ? e.message : "Could not update the basket.",
      );
    }
  };

  const setQuantity = (productId: string, quantity: number) =>
    run(() => basketApi.setQuantity(productId, quantity));

  const removeItem = (productId: string) => run(() => basketApi.remove(productId));

  const placeOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!basket || basket.items.length === 0 || placing) return;
    setPlacing(true);
    setError("");
    try {
      const order = await ordersApi.place({
        shipping_address: address.trim() || undefined,
        payment_method: payment,
      });
      setReceipt(order);
      setBasket({ items: [], total_items: 0, subtotal: 0, currency: basket.currency });
      await refresh();
      const o = await ordersApi.list();
      setPastOrders(o);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Could not place the order.",
      );
    } finally {
      setPlacing(false);
    }
  };

  const openCancel = (orderId: string) => {
    setCancelFor(orderId);
    setCancelReason("");
    setCancelError("");
  };

  const closeCancel = () => {
    setCancelFor(null);
    setCancelReason("");
    setCancelError("");
  };

  const submitCancel = async (orderId: string) => {
    const reason = cancelReason.trim();
    if (!reason) {
      setCancelError("Please tell us why you are cancelling this order.");
      return;
    }
    setCancelBusy(true);
    setCancelError("");
    try {
      const updated = await ordersApi.cancel(orderId, reason);
      // Swap the updated receipt into both the history list and the open view.
      setPastOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)));
      setReceipt((r) => (r && r.id === updated.id ? updated : r));
      closeCancel();
    } catch (e) {
      setCancelError(
        e instanceof ApiRequestError ? e.message : "Could not cancel the order.",
      );
    } finally {
      setCancelBusy(false);
    }
  };

  /* ------------------------------------------------------- receipt view */

  if (receipt) {
    return (
      <>
        <Navbar />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass overflow-hidden rounded-[1.5rem]"
            data-testid="order-receipt"
          >
            <div className="flex flex-wrap items-center gap-3 border-b border-border px-6 py-5">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-full ${
                  receipt.status === "cancelled"
                    ? "bg-danger/15 text-danger"
                    : "bg-success/15 text-success"
                }`}
              >
                {receipt.status === "cancelled" ? (
                  <X size={22} />
                ) : (
                  <CheckCircle2 size={22} />
                )}
              </span>
              <div>
                <h1 className="display text-lg font-semibold">
                  {receipt.status === "cancelled" ? "Order cancelled" : "Order placed"}
                </h1>
                <p className="text-sm text-muted">
                  Receipt <strong className="text-foreground">{receipt.receipt_no}</strong>
                </p>
              </div>
              <span className="badge-sample ml-auto">Sample order</span>
              {receipt.status === "cancelled" ? (
                <span
                  className="badge border-danger text-danger"
                  data-testid="order-status"
                >
                  Cancelled
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-ghost border-danger/50 !py-1 text-xs text-danger"
                  onClick={() => openCancel(receipt.id)}
                  data-testid="cancel-order"
                >
                  Cancel order
                </button>
              )}
            </div>

            {/* Receipt body — dashed edges, like a printed slip. */}
            <div className="px-6 py-5">
              <div className="flex flex-wrap justify-between gap-3 text-sm text-muted">
                <span>
                  Placed:{" "}
                  {new Date(receipt.created_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                <span>
                  Payment:{" "}
                  {PAYMENT_METHODS.find((m) => m.value === receipt.payment_method)
                    ?.label ?? receipt.payment_method}
                </span>
              </div>
              {receipt.shipping_address && (
                <p className="mt-1 text-sm text-muted">
                  Ship to: {receipt.shipping_address}
                </p>
              )}

              {/* Cancellation trail — kept on the receipt as the issue record. */}
              {receipt.status === "cancelled" && (
                <div
                  className="mt-3 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
                  data-testid="cancel-info"
                >
                  <p>
                    Cancelled
                    {receipt.cancelled_at &&
                      ` on ${new Date(receipt.cancelled_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}`}
                    {receipt.cancel_reason && <> — {receipt.cancel_reason}</>}
                  </p>
                  <p className="mt-0.5 text-xs opacity-80">
                    No payment was taken, so there is nothing to refund.
                  </p>
                </div>
              )}

              {cancelFor === receipt.id && (
                <div className="mt-3">
                  <CancelForm
                    reason={cancelReason}
                    onReason={setCancelReason}
                    error={cancelError}
                    busy={cancelBusy}
                    onSubmit={() => void submitCancel(receipt.id)}
                    onClose={closeCancel}
                  />
                </div>
              )}

              <div className="mt-4 border-t border-dashed border-border pt-4">
                {receipt.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 border-b border-dashed border-border py-2.5 text-sm last:border-b-0"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.title}</span>
                      <span className="text-xs text-muted">
                        {item.merchant} · {item.quantity} × {formatPrice(item.unit_price, item.currency)}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold">
                      {formatPrice(item.line_total, item.currency)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-1.5 border-t border-dashed border-border pt-4 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span>{formatPrice(receipt.subtotal, receipt.currency)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Shipping</span>
                  <span>
                    {receipt.shipping > 0
                      ? formatPrice(receipt.shipping, receipt.currency)
                      : "Free"}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold">
                  <span>Total</span>
                  <span className="text-gradient">
                    {formatPrice(receipt.total, receipt.currency)}
                  </span>
                </div>
              </div>

              <p className="mt-4 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
                Demo receipt — this is a sample order from the sample catalogue.
                No payment was taken and nothing will be shipped.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/explore" className="btn-primary flex items-center gap-2">
                  <ShoppingCart size={15} /> Continue shopping
                </Link>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setReceipt(null)}
                >
                  View my orders
                </button>
              </div>
            </div>
          </motion.div>
        </main>
      </>
    );
  }

  /* -------------------------------------------------------- basket view */

  const items = basket?.items ?? [];
  const subtotal = basket?.subtotal ?? 0;
  const currency = basket?.currency ?? "INR";

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <PageHeader
          icon={ShoppingCart}
          hue="#2dd4bf"
          title={
            <>
              Your <span className="text-gradient">basket</span>
            </>
          }
          subtitle="Add products from Explore or Research, adjust quantities, then place a sample order."
          actions={
            <span className="badge" data-testid="basket-total-items">
              {basket ? `${basket.total_items} item${basket.total_items === 1 ? "" : "s"}` : "…"}
            </span>
          }
        />

        {error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        )}

        {basket === null && !error ? (
          <div className="card mt-6 flex items-center justify-center gap-2 p-10 text-muted">
            <Loader2 size={18} className="animate-spin" /> Loading basket…
          </div>
        ) : items.length === 0 ? (
          <div className="glass mt-6 rounded-[1.5rem] p-12 text-center">
            <ShoppingCart className="mx-auto text-muted" size={28} />
            <p className="display mt-3 text-lg font-semibold">Your basket is empty</p>
            <p className="mt-1 text-sm text-muted">
              Pick any sample product and press “Add” on its card — it will show up here.
            </p>
            <Link href="/explore" className="btn-primary mt-5 inline-block">
              Browse the catalogue
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* ------------------------------------------------- item list */}
            <section className="flex flex-col gap-3 lg:col-span-2">
              {items.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card flex items-center gap-4 p-4"
                  data-testid="basket-item"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2/60">
                    {item.product.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- sample art
                      <img
                        src={item.product.image_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-foreground/25">
                        <Store size={20} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.product.title}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      <Store size={12} />
                      {item.product.merchant}
                      {item.product.is_sample_data && (
                        <span className="badge-sample">Sample data</span>
                      )}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {formatPrice(item.product.price, item.product.currency)} each
                    </p>
                  </div>

                  {/* quantity controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      className="btn-icon !p-1.5"
                      aria-label="Decrease quantity"
                      onClick={() =>
                        void setQuantity(item.product.provider_product_id, item.quantity - 1)
                      }
                    >
                      <Minus size={14} />
                    </button>
                    <span
                      className="w-8 text-center text-sm font-semibold"
                      data-testid="item-quantity"
                    >
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      className="btn-icon !p-1.5"
                      aria-label="Increase quantity"
                      onClick={() =>
                        void setQuantity(item.product.provider_product_id, item.quantity + 1)
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <span className="w-24 shrink-0 text-right font-semibold">
                    {formatPrice(item.line_total, item.product.currency)}
                  </span>

                  <button
                    type="button"
                    className="btn-icon !p-1.5"
                    aria-label="Remove from basket"
                    onClick={() => void removeItem(item.product.provider_product_id)}
                  >
                    <Trash2 size={15} className="text-danger" />
                  </button>
                </motion.div>
              ))}
            </section>

            {/* --------------------------------------------------- summary */}
            <aside className="lg:sticky lg:top-6 lg:self-start">
              <form onSubmit={placeOrder} className="glass rounded-[1.5rem] p-5">
                <h2 className="display font-semibold">Order summary</h2>

                <label className="mt-4 block text-xs font-medium uppercase tracking-wide text-muted">
                  Delivery address (optional)
                  <input
                    className="input mt-1.5"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="221B Baker Street, Bengaluru"
                    maxLength={512}
                  />
                </label>

                <label className="mt-3 block text-xs font-medium uppercase tracking-wide text-muted">
                  Payment method (demo)
                  <select
                    className="input mt-1.5"
                    value={payment}
                    onChange={(e) => setPayment(e.target.value)}
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal</span>
                    <span data-testid="basket-subtotal">
                      {formatPrice(subtotal, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>Shipping</span>
                    <span>Free</span>
                  </div>
                  <div className="flex justify-between text-base font-bold">
                    <span>Total</span>
                    <span className="text-gradient">{formatPrice(subtotal, currency)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={placing}
                  className="btn-primary mt-4 flex w-full items-center justify-center gap-2"
                  data-testid="place-order"
                >
                  {placing ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Receipt size={16} />
                  )}
                  {placing ? "Placing order…" : "Place order"}
                </button>
                <p className="mt-2 text-center text-[11px] text-muted">
                  Sample checkout — no real payment is processed.
                </p>
              </form>
            </aside>
          </div>
        )}

        {/* ------------------------------------------------- order history */}
        {pastOrders.length > 0 && !receipt && (
          <section className="mt-10">
            <h2 className="display flex items-center gap-2 text-lg font-semibold">
              <Receipt size={16} className="text-accent-2" /> Your orders
            </h2>
            <div className="mt-3 flex flex-col gap-2">
              {pastOrders.map((order) => (
                <div
                  key={order.id}
                  className="card flex flex-wrap items-center gap-x-5 gap-y-1.5 p-4 text-sm"
                  data-testid="past-order"
                >
                  <span className="font-semibold">{order.receipt_no}</span>
                  <span className="text-muted">
                    {new Date(order.created_at).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </span>
                  <span
                    className={`badge ${
                      order.status === "cancelled"
                        ? "border-danger text-danger"
                        : ""
                    }`}
                    data-testid="order-status"
                  >
                    {order.status}
                  </span>
                  <span className="text-muted">
                    {order.items.length} item{order.items.length === 1 ? "" : "s"}
                  </span>
                  <span className="ml-auto font-semibold">
                    {formatPrice(order.total, order.currency)}
                  </span>
                  <button
                    type="button"
                    className="btn-ghost !py-1 text-xs"
                    onClick={() => setReceipt(order)}
                  >
                    View receipt
                  </button>
                  {order.status === "placed" &&
                    (cancelFor === order.id ? (
                      <div className="w-full">
                        <CancelForm
                          reason={cancelReason}
                          onReason={setCancelReason}
                          error={cancelError}
                          busy={cancelBusy}
                          onSubmit={() => void submitCancel(order.id)}
                          onClose={closeCancel}
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn-ghost border-danger/50 !py-1 text-xs text-danger"
                        onClick={() => openCancel(order.id)}
                        data-testid="cancel-order"
                      >
                        Cancel
                      </button>
                    ))}
                  {order.status === "cancelled" && order.cancel_reason && (
                    <span
                      className="w-full text-xs text-muted"
                      data-testid="cancel-info"
                    >
                      Cancelled: {order.cancel_reason}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {pastOrders.length > 0 && (
          <p className="mt-6 text-center text-xs text-muted">
            <Link href="/explore" className="inline-flex items-center gap-1 text-accent hover:underline">
              <ArrowLeft size={12} /> Back to the catalogue
            </Link>
          </p>
        )}
      </main>
    </>
  );
}

export default function BasketPage() {
  return (
    <AuthGuard>
      <BasketInner />
    </AuthGuard>
  );
}
