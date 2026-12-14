#!/usr/bin/env python3
"""Build src/data/products.json from raw_items.json, catalog_metadata.py, and image_manifest.json."""

from __future__ import annotations

import json
import sys
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from catalog_metadata import ENRICHMENT  # noqa: E402

ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_PATH = Path(__file__).resolve().parent / "raw_items.json"
MANIFEST_PATH = Path(__file__).resolve().parent / "image_manifest.json"
OUT_PATH = ROOT_DIR / "src" / "data" / "products.json"
PLACEHOLDERS_DIR = ROOT_DIR / "public" / "images" / "placeholders"

CATEGORY_PLACEHOLDERS = {
    "Camera": ("camera.svg", "Camera", "#1c1917", "#f59e0b"),
    "Camera Kit": ("camera-kit.svg", "Camera Kit", "#1c1917", "#10b981"),
    "Lens": ("lens.svg", "Lens / Optic", "#292524", "#38bdf8"),
    "Viewfinder & Metering": ("finder.svg", "Finder / Meter", "#292524", "#a78bfa"),
    "Flash & Lighting": ("flash.svg", "Flash Unit", "#292524", "#facc15"),
    "Accessory & Bag": ("accessory.svg", "Accessory / Case", "#292524", "#fb923c"),
    "Tripod": ("tripod.svg", "Tripod / Support", "#292524", "#2dd4bf"),
    "Parts & Bulk": ("parts.svg", "Parts & Bulk Lot", "#44403c", "#f59e0b"),
    "Documents & Manuals": ("documents.svg", "Manuals & Docs", "#3f3f46", "#cbd5e1"),
}


def ensure_placeholders() -> dict[str, str]:
    PLACEHOLDERS_DIR.mkdir(parents=True, exist_ok=True)
    mapping: dict[str, str] = {}
    for category, (filename, label, bg, accent) in CATEGORY_PLACEHOLDERS.items():
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" role="img" aria-label="{label}">
  <rect width="640" height="480" fill="{bg}"/>
  <rect x="32" y="32" width="576" height="416" rx="20" fill="none" stroke="{accent}" stroke-opacity="0.35" stroke-width="3"/>
  <circle cx="320" cy="210" r="68" fill="none" stroke="{accent}" stroke-width="6"/>
  <circle cx="320" cy="210" r="32" fill="{accent}" fill-opacity="0.22"/>
  <text x="320" y="334" text-anchor="middle" fill="#fafaf9" font-family="system-ui, sans-serif" font-size="26" font-weight="600">{label}</text>
  <text x="320" y="368" text-anchor="middle" fill="#a8a29e" font-family="system-ui, sans-serif" font-size="16">Archive Reference Placeholder</text>
</svg>
"""
        (PLACEHOLDERS_DIR / filename).write_text(svg, encoding="utf-8")
        mapping[category] = f"/images/placeholders/{filename}"
    return mapping


def format_price(min_eur: int | None, max_eur: int | None) -> tuple[int | None, str]:
    if min_eur is None or max_eur is None:
        return None, "Estimate N/A"
    mid = round((min_eur + max_eur) / 2)
    return mid, f"~€{min_eur:,} – €{max_eur:,}"


def build_google_query(title: str, manufacturer: str, category: str) -> str:
    if category in ("Documents & Manuals", "Parts & Bulk"):
        return f"{manufacturer} {title}".replace("Mixed / Various ", "").strip()
    cleaned = title.replace("(OVP)", "").replace("OVP", "").strip()
    return " ".join(cleaned.split())


def main() -> None:
    raw_items = json.loads(RAW_PATH.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")) if MANIFEST_PATH.exists() else {}
    placeholders = ensure_placeholders()

    products = []
    for raw in raw_items:
        item_id = raw["id"]
        title, manufacturer, category, p_min, p_max, p_note, cond_note, img_query = ENRICHMENT[item_id]
        mid_eur, price_display = format_price(p_min, p_max)

        has_ovp = "ovp" in raw["originalName"].lower() or "ovp" in title.lower()
        search_q = build_google_query(title, manufacturer, category)
        encoded_q = urllib.parse.quote_plus(search_q)

        img_entry = manifest.get(img_query)
        image_path = placeholders[category]
        image_title = f"{category} Placeholder"
        image_source = "placeholder"

        if img_entry:
            local_file = ROOT_DIR / "public" / img_entry["publicPath"].lstrip("/")
            if local_file.exists() and local_file.stat().st_size > 2000:
                image_path = img_entry["publicPath"]
                image_title = img_entry.get("title", "")
                image_source = img_entry.get("source", "web")

        products.append(
            {
                "id": item_id,
                "order": raw["order"],
                "sheetIndex": raw["sheetIndex"],
                "sheet": raw["sheet"],
                "rowNumber": raw["rowNumber"],
                "positionNr": raw["positionNr"],
                "title": title,
                "originalName": raw["originalName"],
                "manufacturer": manufacturer,
                "category": category,
                "quantity": raw["quantity"],
                "containerNote": raw["containerNote"],
                "hasOvp": has_ovp,
                "conditionNote": cond_note,
                "priceMinEur": p_min,
                "priceMaxEur": p_max,
                "priceMidEur": mid_eur,
                "priceDisplay": price_display,
                "priceNote": p_note,
                "googleSearchQuery": search_q,
                "googleSearchUrl": f"https://www.google.com/search?q={encoded_q}",
                "googleImagesUrl": f"https://www.google.com/search?tbm=isch&q={encoded_q}",
                "imagePath": image_path,
                "imageTitle": image_title,
                "imageSource": image_source,
            }
        )

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(products, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    real_imgs = sum(1 for p in products if p["imageSource"] != "placeholder")
    print(f"Wrote {len(products)} products to {OUT_PATH} ({real_imgs} with downloaded photos, {len(products) - real_imgs} placeholders)")


if __name__ == "__main__":
    main()
