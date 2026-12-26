import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import BasketPage from "@/app/basket/page";
import type { Basket, Order, Product } from "@/lib/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/basket",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u1", full_name: "Test User", email: "t@example.com" },
    loading: false,
    error: null,
    refresh: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

// Navbar pulls in theme/connection hooks; irrelevant to this page's logic.
vi.mock("@/components/Navbar", () => ({ default: () => null }));

// vi.mock factories are hoisted above imports — declare the spies in vi.hoisted.
const { basketGet, basketSetQuantity, basketRemove, ordersList, ordersPlace, ordersCancel } =
  vi.hoisted(() => ({
    basketGet: vi.fn(),
    basketSetQuantity: vi.fn(),
    basketRemove: vi.fn(),
    ordersList: vi.fn(),
    ordersPlace: vi.fn(),
    ordersCancel: vi.fn(),
  }));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    basket: {
      get: basketGet,
      add: vi.fn(),
      setQuantity: basketSetQuantity,
      remove: basketRemove,
      clear: vi.fn(),
    },
    orders: { place: ordersPlace, list: ordersList, get: vi.fn(), cancel: ordersCancel },
  };
});

const product: Product = {
  id: "db-1",
  provider_product_id: "SMP-LAP-001",
  title: "Velocity Pro 15",
  brand: "Velocity",
  category: "laptop",
  description: "Demo laptop",
  price: 59990,
  currency: "INR",
  merchant: "SampleStore",
  product_url: "https://example.com/laptop",
  image_url: null,
  specifications: {},
  rating: 4.4,
  review_count: 128,
  availability: "in_stock",
  source_type: "sample",
  source_name: "Sample dataset (demo)",
  is_sample_data: true,
  last_verified_at: null,
};

const fullBasket: Basket = {
  items: [
    {
      id: "bi-1",
      product,
      quantity: 2,
      line_total: 119980,
      added_at: "2026-12-26T10:00:00Z",
    },
  ],
  total_items: 2,
  subtotal: 119980,
  currency: "INR",
};

const emptyBasket: Basket = { items: [], total_items: 0, subtotal: 0, currency: "INR" };

const placedOrder: Order = {
  id: "o-1",
  receipt_no: "SM-20261226-ABC123",
  status: "placed",
  subtotal: 119980,
  shipping: 0,
  total: 119980,
  currency: "INR",
  payment_method: "cod",
  shipping_address: null,
  is_sample_order: true,
  cancel_reason: null,
  cancelled_at: null,
  created_at: "2026-12-26T10:05:00Z",
  items: [
    {
      id: "oi-1",
      product_id: "db-1",
      title: "Velocity Pro 15",
      merchant: "SampleStore",
      image_url: null,
      unit_price: 59990,
      quantity: 2,
      line_total: 119980,
      currency: "INR",
    },
  ],
};

describe("BasketPage", () => {
  beforeEach(() => {
    basketGet.mockReset();
    ordersList.mockReset();
    ordersPlace.mockReset();
    ordersCancel.mockReset();
    basketSetQuantity.mockReset();
    basketRemove.mockReset();
    basketGet.mockResolvedValue(fullBasket);
    ordersList.mockResolvedValue([]);
  });

  it("renders basket items with quantity and line total", async () => {
    render(<BasketPage />);
    expect(await screen.findByTestId("basket-item")).toBeInTheDocument();
    expect(screen.getByText("Velocity Pro 15")).toBeInTheDocument();
    expect(screen.getByTestId("item-quantity")).toHaveTextContent("2");
    expect(screen.getByTestId("basket-total-items")).toHaveTextContent("2 items");
    expect(screen.getByTestId("basket-subtotal")).toHaveTextContent("₹1,19,980");
  });

  it("shows an empty state when there is nothing in the basket", async () => {
    basketGet.mockResolvedValue(emptyBasket);
    render(<BasketPage />);
    expect(await screen.findByText("Your basket is empty")).toBeInTheDocument();
    expect(screen.queryByTestId("place-order")).not.toBeInTheDocument();
  });

  it("places an order and shows the labelled sample receipt", async () => {
    ordersPlace.mockResolvedValue(placedOrder);
    // After checkout the basket is empty (server clears it).
    basketGet.mockResolvedValueOnce(fullBasket).mockResolvedValue(emptyBasket);
    ordersList.mockResolvedValueOnce([]).mockResolvedValue([placedOrder]);

    render(<BasketPage />);
    fireEvent.click(await screen.findByTestId("place-order"));

    const receipt = await screen.findByTestId("order-receipt");
    expect(receipt).toHaveTextContent("SM-20261226-ABC123");
    expect(receipt).toHaveTextContent("Velocity Pro 15");
    expect(receipt).toHaveTextContent("₹1,19,980");
    expect(receipt).toHaveTextContent(/sample order/i);
    expect(ordersPlace).toHaveBeenCalledWith({
      shipping_address: undefined,
      payment_method: "cod",
    });
    // Receipt is shown instead of the item list.
    expect(screen.queryByTestId("place-order")).not.toBeInTheDocument();
  });

  it("surfaces place-order failures without showing a receipt", async () => {
    const { ApiRequestError } = await import("@/lib/api");
    ordersPlace.mockRejectedValue(
      new ApiRequestError(409, "empty_basket", "Basket is empty."),
    );

    render(<BasketPage />);
    fireEvent.click(await screen.findByTestId("place-order"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Basket is empty.");
    expect(screen.queryByTestId("order-receipt")).not.toBeInTheDocument();
  });

  it("increments quantity through the API", async () => {
    basketSetQuantity.mockResolvedValue({
      ...fullBasket,
      items: [{ ...fullBasket.items[0], quantity: 3, line_total: 179970 }],
      total_items: 3,
      subtotal: 179970,
    });
    render(<BasketPage />);
    fireEvent.click(await screen.findByLabelText("Increase quantity"));
    await waitFor(() =>
      expect(basketSetQuantity).toHaveBeenCalledWith("SMP-LAP-001", 3),
    );
  });

  it("cancels an order from the history list, requiring a reason", async () => {
    ordersList.mockResolvedValue([placedOrder]);
    const cancelled: Order = {
      ...placedOrder,
      status: "cancelled",
      cancel_reason: "Changed my mind",
      cancelled_at: "2026-12-26T11:00:00Z",
    };
    ordersCancel.mockResolvedValue(cancelled);

    render(<BasketPage />);
    fireEvent.click(await screen.findByTestId("cancel-order"));
    expect(await screen.findByTestId("cancel-form")).toBeInTheDocument();

    // Empty reason → local validation, no API call.
    fireEvent.click(screen.getByTestId("cancel-submit"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /why you are cancelling/i,
    );
    expect(ordersCancel).not.toHaveBeenCalled();

    // Quick-pick chip fills the reason, then submit.
    fireEvent.click(screen.getByRole("button", { name: "Changed my mind" }));
    fireEvent.click(screen.getByTestId("cancel-submit"));

    await waitFor(() =>
      expect(ordersCancel).toHaveBeenCalledWith("o-1", "Changed my mind"),
    );
    const info = await screen.findByTestId("cancel-info");
    expect(info).toHaveTextContent("Cancelled: Changed my mind");
    expect(screen.getByTestId("order-status")).toHaveTextContent("cancelled");
    expect(screen.queryByTestId("cancel-form")).not.toBeInTheDocument();
  });

  it("cancels from the open receipt and shows the issue on it", async () => {
    ordersPlace.mockResolvedValue(placedOrder);
    basketGet.mockResolvedValueOnce(fullBasket).mockResolvedValue(emptyBasket);
    ordersList.mockResolvedValueOnce([]).mockResolvedValue([placedOrder]);
    ordersCancel.mockResolvedValue({
      ...placedOrder,
      status: "cancelled",
      cancel_reason: "Ordered by mistake",
      cancelled_at: "2026-12-26T11:05:00Z",
    });

    render(<BasketPage />);
    fireEvent.click(await screen.findByTestId("place-order"));
    const receipt = await screen.findByTestId("order-receipt");

    fireEvent.click(within(receipt).getByTestId("cancel-order"));
    fireEvent.change(within(receipt).getByTestId("cancel-reason-input"), {
      target: { value: "Ordered by mistake" },
    });
    fireEvent.click(within(receipt).getByTestId("cancel-submit"));

    await waitFor(() =>
      expect(ordersCancel).toHaveBeenCalledWith("o-1", "Ordered by mistake"),
    );
    const info = await screen.findByTestId("cancel-info");
    expect(info).toHaveTextContent("Ordered by mistake");
    expect(info).toHaveTextContent(/nothing to refund/i);
    expect(screen.getByTestId("order-status")).toHaveTextContent("Cancelled");
    expect(screen.getByRole("heading", { name: "Order cancelled" })).toBeInTheDocument();
    expect(screen.queryByTestId("cancel-form")).not.toBeInTheDocument();
  });
});
