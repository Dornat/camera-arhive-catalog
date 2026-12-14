import { useEffect } from "react";
import { Box, ExternalLink, Image as ImageIcon, Package, Tag, X } from "lucide-react";
import type { Product } from "../types/product";
import { resolveAssetUrl } from "../utils/assetUrl";

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const totalMin =
    product.priceMinEur !== null && product.quantity && product.quantity > 1
      ? product.priceMinEur * product.quantity
      : null;
  const totalMax =
    product.priceMaxEur !== null && product.quantity && product.quantity > 1
      ? product.priceMaxEur * product.quantity
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-stone-600 shadow-sm backdrop-blur-xs transition hover:bg-stone-100 hover:text-stone-900"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid md:grid-cols-2">
          {/* Image Column */}
          <div className="flex flex-col justify-between bg-stone-100 p-4">
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <img
                src={resolveAssetUrl(product.imagePath)}
                alt={product.title}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="mt-3 text-xs text-stone-500">
              <span className="font-medium text-stone-700">Local Reference Image:</span>{" "}
              {product.imageTitle || product.imagePath}
            </div>
          </div>

          {/* Info Column */}
          <div className="flex flex-col p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-stone-900 px-2.5 py-1 font-semibold text-white">
                {product.manufacturer}
              </span>
              <span className="rounded-full bg-stone-100 px-2.5 py-1 font-medium text-stone-700">
                {product.category}
              </span>
              {product.hasOvp && (
                <span className="rounded-md bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-800">
                  OVP (Original Box)
                </span>
              )}
            </div>

            <h2 className="mt-3 text-xl font-bold leading-snug text-stone-900">
              {product.title}
            </h2>

            <div className="mt-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Original Excel Entry (Bezeichnung)
              </div>
              <div className="mt-0.5 text-sm font-medium text-stone-800">
                {product.originalName}
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-stone-100 bg-stone-50/60 p-2.5">
                <dt className="flex items-center gap-1 text-xs text-stone-500">
                  <Box className="h-3.5 w-3.5 text-amber-700" />
                  Excel Sheet
                </dt>
                <dd className="mt-0.5 font-semibold text-stone-900">{product.sheet}</dd>
              </div>
              <div className="rounded-lg border border-stone-100 bg-stone-50/60 p-2.5">
                <dt className="flex items-center gap-1 text-xs text-stone-500">
                  <Tag className="h-3.5 w-3.5 text-amber-700" />
                  Position / Row
                </dt>
                <dd className="mt-0.5 font-semibold text-stone-900">
                  Pos. {product.positionNr} (Row {product.rowNumber})
                </dd>
              </div>
              <div className="rounded-lg border border-stone-100 bg-stone-50/60 p-2.5">
                <dt className="flex items-center gap-1 text-xs text-stone-500">
                  <Package className="h-3.5 w-3.5 text-amber-700" />
                  Quantity (Stück)
                </dt>
                <dd className="mt-0.5 font-semibold text-stone-900">
                  {product.quantity !== null ? `${product.quantity} unit(s)` : "Not specified"}
                </dd>
              </div>
              <div className="rounded-lg border border-stone-100 bg-stone-50/60 p-2.5">
                <dt className="text-xs text-stone-500">Condition / Packaging</dt>
                <dd className="mt-0.5 font-medium text-stone-900">{product.conditionNote}</dd>
              </div>
            </dl>

            {product.containerNote && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <span className="font-semibold">Container Note (Col H):</span>{" "}
                {product.containerNote}
              </div>
            )}

            <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Approx. Market Value (per unit)
                </span>
                <span className="text-lg font-bold text-stone-900">{product.priceDisplay}</span>
              </div>
              {totalMin !== null && totalMax !== null && (
                <div className="mt-1 flex items-baseline justify-between text-xs text-stone-600">
                  <span>Combined for {product.quantity} units:</span>
                  <span className="font-semibold text-stone-900">
                    ~€{totalMin.toLocaleString("en-US")} – €{totalMax.toLocaleString("en-US")}
                  </span>
                </div>
              )}
              <p className="mt-1.5 text-xs text-stone-500">{product.priceNote}</p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <a
                href={product.googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
              >
                <ExternalLink className="h-4 w-4" />
                Google Search
              </a>
              <a
                href={product.googleImagesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:border-amber-500 hover:bg-amber-50"
              >
                <ImageIcon className="h-4 w-4" />
                Google Images
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
