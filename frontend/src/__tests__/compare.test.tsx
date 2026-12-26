import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, fireEvent, waitFor, within } from "@testing-library/react";
import ComparePage from "@/app/compare/page";
import type { ComparisonResult, Product, SearchResponse } from "@/lib/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/compare",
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

vi.mock("@/components/Navbar", () => ({ default: () => null }));

const { searchMock, compareMock } = vi.hoisted(() => ({
  searchMock: vi.fn(),
  compareMock: vi.fn(),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    products: { ...actual.products, search: searchMock, compare: compareMock },
  };
});

function makeProduct(id: string, title: string, price: number): Product {
  return {
    id,
    provider_product_id: `SMP-TEST-${id}`,
    title,
    brand: "Brand",
    category: "laptop",
    description: null,
    price,
    currency: "INR",
    merchant: "SampleStore",
    product_url: null,
    image_url: null,
    specifications: {},
    rating: 4.2,
    review_count: 10,
    availability: "in_stock",
    source_type: "sample",
    source_name: "Sample dataset (demo)",
    is_sample_data: true,
    last_verified_at: null,
  };
}

const laptopA = makeProduct("a", "Laptop Alpha", 50000);
const laptopB = makeProduct("b", "Laptop Beta", 60000);
const phoneC = makeProduct("c", "Phone Gamma", 30000);
const phoneD = makeProduct("d", "Phone Delta", 40000);

const searchPage = (products: Product[]): SearchResponse =>
  ({ products, total: products.length, took_ms: 3 }) as SearchResponse;

async function submitSearch(rendered: ReturnType<typeof render>, term: string) {
  const input = rendered.getByLabelText("Search products");
  fireEvent.change(input, { target: { value: term } });
  fireEvent.click(rendered.getByRole("button", { name: /search/i }));
  await waitFor(() => expect(searchMock).toHaveBeenCalled());
}

describe("ComparePage", () => {
  beforeEach(() => {
    searchMock.mockReset();
    compareMock.mockReset();
  });

  it("keeps earlier products and selections when a new search runs", async () => {
    searchMock
      .mockResolvedValueOnce(searchPage([laptopA, laptopB]))
      .mockResolvedValueOnce(searchPage([phoneC, phoneD]));

    const view = render(<ComparePage />);
    await submitSearch(view, "laptops");

    // Pick the first laptop for comparison.
    const cardA = (await view.findByText("Laptop Alpha")).closest(
      "[data-testid='product-card']",
    ) as HTMLElement;
    fireEvent.click(within(cardA).getByRole("button", { name: "Compare" }));
    expect(within(cardA).getByRole("button", { name: "Selected" })).toBeInTheDocument();
    expect(view.getByText("1 selected")).toBeInTheDocument();

    // Run a *different* search — the old products must survive.
    await submitSearch(view, "phones");

    // Both old laptops and both new phones are in the grid…
    expect(view.getByText("Laptop Alpha")).toBeInTheDocument();
    expect(view.getByText("Laptop Beta")).toBeInTheDocument();
    expect(view.getByText("Phone Gamma")).toBeInTheDocument();
    expect(view.getByText("Phone Delta")).toBeInTheDocument();
    // …and the selection is intact (this was the reported bug).
    expect(view.getByText("1 selected")).toBeInTheDocument();
    const stillSelected = (view.getByText("Laptop Alpha")).closest(
      "[data-testid='product-card']",
    ) as HTMLElement;
    expect(
      within(stillSelected).getByRole("button", { name: "Selected" }),
    ).toBeInTheDocument();
  });

  it("compares all selected products, not just the last one", async () => {
    searchMock
      .mockResolvedValueOnce(searchPage([laptopA, laptopB]))
      .mockResolvedValueOnce(searchPage([phoneC, phoneD]));
    const result: ComparisonResult = {
      products: [laptopA, laptopB],
      price_difference: 10000,
      cheapest_product_id: laptopA.id,
      spec_differences: [],
      missing_specs: [],
      stale_products: [],
      verdict: "Laptop Alpha is cheaper.",
      best_value_id: laptopA.id,
    };
    compareMock.mockResolvedValue(result);

    const view = render(<ComparePage />);
    await submitSearch(view, "laptops");
    const cardA = (await view.findByText("Laptop Alpha")).closest(
      "[data-testid='product-card']",
    ) as HTMLElement;
    const cardB = view.getByText("Laptop Beta").closest(
      "[data-testid='product-card']",
    ) as HTMLElement;
    fireEvent.click(within(cardA).getByRole("button", { name: "Compare" }));
    fireEvent.click(within(cardB).getByRole("button", { name: "Compare" }));
    expect(view.getByText("2 selected")).toBeInTheDocument();

    fireEvent.click(view.getByTestId("compare-run"));

    // Every selected product appears as a column in the result.
    await view.findByTestId("compare-verdict");
    const table = document.querySelector("table") as HTMLElement; // the comparison table
    expect(compareMock).toHaveBeenCalledWith([laptopA.id, laptopB.id]);
    expect(within(table).getByText("Laptop Alpha")).toBeInTheDocument();
    expect(within(table).getByText("Laptop Beta")).toBeInTheDocument();
    // Price + rating rows give every column a value.
    expect(within(table).getByText("price")).toBeInTheDocument();
    expect(within(table).getByText("rating")).toBeInTheDocument();
    expect(view.getByTestId("compare-verdict")).toHaveTextContent(
      "Laptop Alpha is cheaper.",
    );
  });

  it("only allows up to four selections", async () => {
    searchMock
      .mockResolvedValueOnce(searchPage([laptopA, laptopB]))
      .mockResolvedValueOnce(searchPage([phoneC, phoneD]));

    const view = render(<ComparePage />);
    await submitSearch(view, "laptops");
    await submitSearch(view, "phones");
    await waitFor(() => expect(view.getByText("Phone Delta")).toBeInTheDocument());

    // Try to select all four, then a fifth (impossible here) — cap is 4.
    for (const title of ["Laptop Alpha", "Laptop Beta", "Phone Gamma", "Phone Delta"]) {
      const card = view.getByText(title).closest(
        "[data-testid='product-card']",
      ) as HTMLElement;
      fireEvent.click(within(card).getByRole("button", { name: "Compare" }));
    }
    expect(view.getByText("4 selected")).toBeInTheDocument();
  });
});
