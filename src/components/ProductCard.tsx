import { Box, ExternalLink, Eye, Image as ImageIcon, Package } from "lucide-react";
import type { Product } from "../types/product";
import { resolveAssetUrl } from "../utils/assetUrl";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md">
      {/* Image */}
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 text-left focus:outline-none"
      >
        <img
          src={resolveAssetUrl(product.imagePath)}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          <span className="rounded-md bg-stone-900/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
            {product.manufacturer}
          </span>
          {product.hasOvp && (
            <span className="rounded-md bg-emerald-700/90 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
              OVP
            </span>
          )}
        </div>
        {product.quantity !== null && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-stone-800 shadow-xs backdrop-blur-xs">
            <Package className="h-3 w-3 text-amber-700" />
            {product.quantity}×
          </span>
        )}
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-stone-500">
          <span className="inline-flex items-center gap-1 truncate font-medium text-amber-800">
            <Box className="h-3 w-3 shrink-0" />
            <span className="truncate">{product.sheet}</span>
          </span>
          <span className="shrink-0 font-mono text-stone-400">#{product.positionNr}</span>
        </div>

        <h3
          onClick={() => onSelect(product)}
          className="cursor-pointer text-sm font-semibold leading-snug text-stone-900 group-hover:text-amber-800"
        >
          {product.title}
        </h3>

        <p className="mt-1 line-clamp-2 text-xs text-stone-500" title={product.originalName}>
          <span className="font-medium text-stone-400">DE:</span> {product.originalName}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
            {product.category}
          </span>
          {product.containerNote && (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] text-amber-800">
              {product.containerNote}
            </span>
          )}
        </div>

        <div className="mt-auto pt-3.5">
          <div className="mb-3 flex items-baseline justify-between border-t border-stone-100 pt-2.5">
            <span className="text-[11px] font-medium uppercase tracking-wide text-stone-400">
              Est. Market
            </span>
            <span className="text-sm font-bold text-stone-900">{product.priceDisplay}</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onSelect(product)}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
            >
              <Eye className="h-3.5 w-3.5" />
              Details
            </button>
            <a
              href={product.googleSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs font-medium text-stone-700 transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900"
              title={`Google Search: ${product.googleSearchQuery}`}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Google
            </a>
            <a
              href={product.googleImagesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs font-medium text-stone-700 transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900"
              title={`Google Images: ${product.googleSearchQuery}`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Images
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
