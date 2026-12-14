import { ExternalLink, Image as ImageIcon } from "lucide-react";
import type { Product } from "../types/product";
import { resolveAssetUrl } from "../utils/assetUrl";

interface ProductTableProps {
  products: Product[];
  onSelect: (product: Product) => void;
}

export function ProductTable({ products, onSelect }: ProductTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
          <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wider text-stone-500">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-3 py-3">Manufacturer</th>
              <th className="px-3 py-3">Category</th>
              <th className="px-3 py-3">Box / Pos</th>
              <th className="px-3 py-3 text-center">Qty</th>
              <th className="px-3 py-3">Est. EUR</th>
              <th className="px-4 py-3 text-right">Research</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {products.map((p) => (
              <tr
                key={p.id}
                className="transition hover:bg-amber-50/40"
              >
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onSelect(p)}
                    className="flex items-center gap-3 text-left"
                  >
                    <img
                      src={resolveAssetUrl(p.imagePath)}
                      alt={p.title}
                      loading="lazy"
                      className="h-12 w-16 shrink-0 rounded-md border border-stone-200 bg-stone-100 object-cover"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-stone-900 hover:text-amber-800">
                        {p.title}
                      </div>
                      <div className="truncate text-xs text-stone-500 max-w-md">
                        {p.originalName}
                        {p.containerNote ? ` · ${p.containerNote}` : ""}
                      </div>
                    </div>
                  </button>
                </td>
                <td className="whitespace-nowrap px-3 py-3 font-medium text-stone-700">
                  {p.manufacturer}
                </td>
                <td className="whitespace-nowrap px-3 py-3">
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs text-stone-700">
                    {p.category}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-stone-600">
                  <div>{p.sheet}</div>
                  <div className="font-mono text-stone-400">Pos. {p.positionNr}</div>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-center font-medium text-stone-700">
                  {p.quantity ?? "—"}
                </td>
                <td className="whitespace-nowrap px-3 py-3 font-semibold text-stone-900">
                  {p.priceDisplay}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <a
                      href={p.googleSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2 py-1 text-xs font-medium text-stone-700 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Google
                    </a>
                    <a
                      href={p.googleImagesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2 py-1 text-xs font-medium text-stone-700 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900"
                    >
                      <ImageIcon className="h-3 w-3" />
                      Images
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
