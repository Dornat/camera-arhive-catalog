import { useMemo, useState } from "react";
import {
  Camera,
  Download,
  LayoutGrid,
  SlidersHorizontal,
  Table2,
  X,
} from "lucide-react";
import rawProducts from "./data/products.json";
import { FilterSidebar } from "./components/FilterSidebar";
import { ProductCard } from "./components/ProductCard";
import { ProductModal } from "./components/ProductModal";
import { ProductTable } from "./components/ProductTable";
import type { FilterState, Product, SortOption } from "./types/product";

const PRODUCTS = rawProducts as Product[];

const INITIAL_FILTERS: FilterState = {
  search: "",
  categories: [],
  manufacturers: [],
  sheets: [],
  ovpOnly: false,
  hideDocsAndParts: false,
  minPrice: "",
  maxPrice: "",
  sort: "order-asc",
};

function escapeCsv(value: string | number | boolean | null): string {
  const str = value === null ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function App() {
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const minP = filters.minPrice ? Number(filters.minPrice) : null;
    const maxP = filters.maxPrice ? Number(filters.maxPrice) : null;

    const list = PRODUCTS.filter((p) => {
      if (filters.ovpOnly && !p.hasOvp) return false;
      if (
        filters.hideDocsAndParts &&
        (p.category === "Documents & Manuals" || p.category === "Parts & Bulk")
      ) {
        return false;
      }
      if (filters.categories.length > 0 && !filters.categories.includes(p.category)) {
        return false;
      }
      if (
        filters.manufacturers.length > 0 &&
        !filters.manufacturers.includes(p.manufacturer)
      ) {
        return false;
      }
      if (filters.sheets.length > 0 && !filters.sheets.includes(p.sheet)) {
        return false;
      }
      if (minP !== null && !Number.isNaN(minP)) {
        if (p.priceMaxEur === null || p.priceMaxEur < minP) return false;
      }
      if (maxP !== null && !Number.isNaN(maxP)) {
        if (p.priceMinEur === null || p.priceMinEur > maxP) return false;
      }
      if (query) {
        const haystack = [
          p.title,
          p.originalName,
          p.manufacturer,
          p.category,
          p.sheet,
          p.containerNote ?? "",
          p.conditionNote,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (filters.sort) {
        case "price-desc":
          return (b.priceMidEur ?? -1) - (a.priceMidEur ?? -1) || a.order - b.order;
        case "price-asc":
          return (
            (a.priceMidEur ?? Number.MAX_SAFE_INTEGER) -
              (b.priceMidEur ?? Number.MAX_SAFE_INTEGER) || a.order - b.order
          );
        case "manufacturer-asc":
          return a.manufacturer.localeCompare(b.manufacturer) || a.order - b.order;
        case "title-asc":
          return a.title.localeCompare(b.title);
        case "qty-desc":
          return (b.quantity ?? 0) - (a.quantity ?? 0) || a.order - b.order;
        case "order-asc":
        default:
          return a.order - b.order;
      }
    });

    return sorted;
  }, [filters]);

  const stats = useMemo(() => {
    let totalUnits = 0;
    let minSum = 0;
    let maxSum = 0;
    let pricedCount = 0;

    for (const p of filteredProducts) {
      const units = p.quantity ?? 1;
      totalUnits += units;
      if (p.priceMinEur !== null && p.priceMaxEur !== null) {
        minSum += p.priceMinEur * units;
        maxSum += p.priceMaxEur * units;
        pricedCount += 1;
      }
    }

    return { totalUnits, minSum, maxSum, pricedCount };
  }, [filteredProducts]);

  const handleExportCsv = () => {
    const headers = [
      "Order",
      "Sheet",
      "Position Nr.",
      "Manufacturer",
      "Category",
      "Title (EN)",
      "Original Name (DE)",
      "Quantity",
      "OVP",
      "Container Note",
      "Est. Min EUR",
      "Est. Max EUR",
      "Price Display",
      "Google Search URL",
    ];
    const rows = filteredProducts.map((p) =>
      [
        p.order,
        p.sheet,
        p.positionNr,
        p.manufacturer,
        p.category,
        p.title,
        p.originalName,
        p.quantity,
        p.hasOvp ? "Yes" : "No",
        p.containerNote,
        p.priceMinEur,
        p.priceMaxEur,
        p.priceDisplay,
        p.googleSearchUrl,
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "camera-archive-filtered.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeChips: { label: string; onRemove: () => void }[] = [
    ...(filters.search.trim()
      ? [{ label: `Search: "${filters.search.trim()}"`, onRemove: () => setFilters({ ...filters, search: "" }) }]
      : []),
    ...filters.manufacturers.map((m) => ({
      label: `Manufacturer: ${m}`,
      onRemove: () =>
        setFilters({ ...filters, manufacturers: filters.manufacturers.filter((x) => x !== m) }),
    })),
    ...filters.categories.map((c) => ({
      label: `Category: ${c}`,
      onRemove: () =>
        setFilters({ ...filters, categories: filters.categories.filter((x) => x !== c) }),
    })),
    ...filters.sheets.map((s) => ({
      label: `Box: ${s}`,
      onRemove: () => setFilters({ ...filters, sheets: filters.sheets.filter((x) => x !== s) }),
    })),
    ...(filters.ovpOnly
      ? [{ label: "OVP only", onRemove: () => setFilters({ ...filters, ovpOnly: false }) }]
      : []),
    ...(filters.hideDocsAndParts
      ? [
          {
            label: "Hide Docs & Bulk Parts",
            onRemove: () => setFilters({ ...filters, hideDocsAndParts: false }),
          },
        ]
      : []),
    ...(filters.minPrice
      ? [{ label: `Min €${filters.minPrice}`, onRemove: () => setFilters({ ...filters, minPrice: "" }) }]
      : []),
    ...(filters.maxPrice
      ? [{ label: `Max €${filters.maxPrice}`, onRemove: () => setFilters({ ...filters, maxPrice: "" }) }]
      : []),
  ];

  return (
    <div className="flex min-h-screen bg-stone-50 text-stone-900">
      <FilterSidebar
        products={PRODUCTS}
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
        mobileOpen={mobileFiltersOpen}
        onCloseMobile={() => setMobileFiltersOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="border-b border-stone-200 bg-white px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-amber-400 shadow-xs">
                <Camera className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
                  Norbert Fischer Camera Archive
                </h1>
                <p className="text-sm text-stone-500">
                  Catalog, visual reference, and approximate EUR market research across all{" "}
                  <span className="font-medium text-stone-700">{PRODUCTS.length}</span> inventory rows
                </p>
              </div>
            </div>

            {/* Summary Stats */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Showing
                </div>
                <div className="text-sm font-bold text-stone-900">
                  {filteredProducts.length} rows{" "}
                  <span className="font-normal text-stone-500">({stats.totalUnits} units)</span>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-800/80">
                  Est. Total Value (incl. qty)
                </div>
                <div className="text-sm font-bold text-amber-950">
                  ~€{stats.minSum.toLocaleString("en-US")} – €{stats.maxSum.toLocaleString("en-US")}
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 shadow-xs transition hover:bg-stone-50"
              >
                <Download className="h-4 w-4 text-amber-700" />
                Export CSV
              </button>
            </div>
          </div>
        </header>

        {/* Controls Bar */}
        <div className="sticky top-0 z-30 border-b border-stone-200 bg-stone-50/90 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 shadow-xs lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4 text-amber-700" />
                Filters
              </button>

              <span className="text-xs text-stone-500">
                Tip: Click any card for full Excel box notes, pricing context &amp; Google links.
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <select
                value={filters.sort}
                onChange={(e) =>
                  setFilters({ ...filters, sort: e.target.value as SortOption })
                }
                aria-label="Sort items"
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 focus:border-amber-600 focus:outline-none"
              >
                <option value="order-asc">Sort: Excel Sheet Order</option>
                <option value="price-desc">Sort: Est. Price (High → Low)</option>
                <option value="price-asc">Sort: Est. Price (Low → High)</option>
                <option value="manufacturer-asc">Sort: Manufacturer (A → Z)</option>
                <option value="title-asc">Sort: Name (A → Z)</option>
                <option value="qty-desc">Sort: Quantity (High → Low)</option>
              </select>

              <div className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    viewMode === "grid"
                      ? "bg-stone-900 text-white"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    viewMode === "table"
                      ? "bg-stone-900 text-white"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Table
                </button>
              </div>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="ml-1 text-xs font-medium text-stone-500 hover:text-stone-900 hover:underline"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
              <Camera className="h-10 w-10 text-stone-300" />
              <h2 className="mt-3 text-base font-semibold text-stone-900">
                No matching items found
              </h2>
              <p className="mt-1 max-w-md text-sm text-stone-500">
                Try clearing some manufacturer, category, or price filters to view more items from
                the Excel inventory.
              </p>
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
              >
                Reset all filters
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={setSelectedProduct}
                />
              ))}
            </div>
          ) : (
            <ProductTable
              products={filteredProducts}
              onSelect={setSelectedProduct}
            />
          )}
        </main>
      </div>

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}

export default App;
