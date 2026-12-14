import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type { FilterState, Product, ProductCategory } from "../types/product";

interface FilterSidebarProps {
  products: Product[];
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const CATEGORY_ORDER: ProductCategory[] = [
  "Camera",
  "Camera Kit",
  "Lens",
  "Viewfinder & Metering",
  "Flash & Lighting",
  "Accessory & Bag",
  "Tripod",
  "Parts & Bulk",
  "Documents & Manuals",
];

function countBy<T extends string>(items: Product[], getter: (p: Product) => T): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const key = getter(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function FilterSidebar({
  products,
  filters,
  onChange,
  onReset,
  mobileOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  const categoryCounts = countBy(products, (p) => p.category);
  const manufacturerCounts = countBy(products, (p) => p.manufacturer);
  const sheetCounts = countBy(products, (p) => p.sheet);

  const manufacturers = Object.keys(manufacturerCounts).sort((a, b) => {
    if (a === "Mixed / Various") return 1;
    if (b === "Mixed / Various") return -1;
    return manufacturerCounts[b] - manufacturerCounts[a] || a.localeCompare(b);
  });

  const sheets = Array.from(
    new Map(products.map((p) => [p.sheet, p.sheetIndex])).entries()
  )
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);

  const toggleItem = <T extends string>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const activeCount =
    (filters.search.trim() ? 1 : 0) +
    filters.categories.length +
    filters.manufacturers.length +
    filters.sheets.length +
    (filters.ovpOnly ? 1 : 0) +
    (filters.hideDocsAndParts ? 1 : 0) +
    (filters.minPrice ? 1 : 0) +
    (filters.maxPrice ? 1 : 0);

  const content = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3.5">
        <div className="flex items-center gap-2 font-semibold text-stone-900">
          <SlidersHorizontal className="h-4 w-4 text-amber-700" />
          <span>Filters</span>
          {activeCount > 0 && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              {activeCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-stone-500 hover:bg-stone-100 lg:hidden"
            aria-label="Close filters"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {/* Search */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
            Search Gear
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Model, German text, Karton..."
              className="w-full rounded-lg border border-stone-300 bg-stone-50 py-2 pl-8 pr-8 text-sm text-stone-900 placeholder-stone-400 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onChange({ ...filters, search: "" })}
                className="absolute right-2 top-2 rounded p-0.5 text-stone-400 hover:text-stone-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Quick toggles */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
            Quick Filters
          </span>
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-sm hover:bg-stone-50">
            <span className="text-stone-700">Original Box (OVP) only</span>
            <input
              type="checkbox"
              checked={filters.ovpOnly}
              onChange={(e) => onChange({ ...filters, ovpOnly: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 accent-amber-700"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-sm hover:bg-stone-50">
            <span className="text-stone-700">Hide Docs &amp; Bulk Parts</span>
            <input
              type="checkbox"
              checked={filters.hideDocsAndParts}
              onChange={(e) => onChange({ ...filters, hideDocsAndParts: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 accent-amber-700"
            />
          </label>
        </div>

        {/* Price range */}
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
            Est. Price Range (EUR €)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              step={50}
              placeholder="Min €"
              value={filters.minPrice}
              onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
              className="w-full rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-sm text-stone-900 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
            <input
              type="number"
              min={0}
              step={50}
              placeholder="Max €"
              value={filters.maxPrice}
              onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
              className="w-full rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-sm text-stone-900 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Manufacturer */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Manufacturer
            </span>
            {filters.manufacturers.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...filters, manufacturers: [] })}
                className="text-xs text-amber-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
            {manufacturers.map((m) => {
              const checked = filters.manufacturers.includes(m);
              return (
                <label
                  key={m}
                  className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-sm transition ${
                    checked ? "bg-amber-50 font-medium text-amber-900" : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange({
                          ...filters,
                          manufacturers: toggleItem(filters.manufacturers, m),
                        })
                      }
                      className="h-3.5 w-3.5 rounded border-stone-300 accent-amber-700"
                    />
                    <span className="truncate">{m}</span>
                  </span>
                  <span className="ml-2 text-xs text-stone-400">{manufacturerCounts[m]}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Category */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Category
            </span>
            {filters.categories.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...filters, categories: [] })}
                className="text-xs text-amber-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-1">
            {CATEGORY_ORDER.filter((c) => categoryCounts[c]).map((cat) => {
              const checked = filters.categories.includes(cat);
              return (
                <label
                  key={cat}
                  className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-sm transition ${
                    checked ? "bg-amber-50 font-medium text-amber-900" : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange({
                          ...filters,
                          categories: toggleItem(filters.categories, cat),
                        })
                      }
                      className="h-3.5 w-3.5 rounded border-stone-300 accent-amber-700"
                    />
                    <span className="truncate">{cat}</span>
                  </span>
                  <span className="ml-2 text-xs text-stone-400">{categoryCounts[cat]}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Excel Sheet / Karton */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Excel Box / Tab (Karton)
            </span>
            {filters.sheets.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...filters, sheets: [] })}
                className="text-xs text-amber-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
            {sheets.map((sheet) => {
              const checked = filters.sheets.includes(sheet);
              return (
                <label
                  key={sheet}
                  className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-sm transition ${
                    checked ? "bg-amber-50 font-medium text-amber-900" : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange({
                          ...filters,
                          sheets: toggleItem(filters.sheets, sheet),
                        })
                      }
                      className="h-3.5 w-3.5 rounded border-stone-300 accent-amber-700"
                    />
                    <span className="truncate">{sheet}</span>
                  </span>
                  <span className="ml-2 text-xs text-stone-400">{sheetCounts[sheet]}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-72 shrink-0 border-r border-stone-200 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-hidden">{content}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 h-full w-80 max-w-[85vw] shadow-xl">{content}</div>
        </div>
      )}
    </>
  );
}
