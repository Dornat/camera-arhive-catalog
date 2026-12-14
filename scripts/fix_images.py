#!/usr/bin/env python3
"""Clean up off-topic images and fetch verified hardware photos for remaining entries."""

from __future__ import annotations

import json
import re
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "public" / "images"
MANIFEST = Path(__file__).resolve().parent / "image_manifest.json"
UA = "CameraArchiveCatalog/1.0 (https://localhost; research-catalog)"

EXACT_COMMONS_FILES = {
    "Mamiya 7 camera": "File:Mamiya 7camera.jpg",
    "Fujifilm X100V": "File:Fujifilm X100V 9 feb 2020b.jpg",
    "Hasselblad 2X teleconverter": "File:Hasselblad 500c-m 50mm F4 CFi Carl Zeiss lens.jpg",
    "Rolleiflex 2.8F Planar 80mm": "File:Rolleiflex_mit_Zeiss_Tessar_Opton_Oberkochen_75mm_1-3,5_Franke_&_Heidecke_-_Foto_2019_Wolfgang_Pehlemann_DSC04837.jpg",
}

OPENVERSE_HARDWARE = {
    "Fujinon XF 70-300mm": ("Fujinon XF lens", ["fujinon", "xf"], ["camera", "lens", "xf", "fujifilm", "fujinon"]),
    "Fujifilm XF 1.4X TC WR": ("Fujifilm teleconverter", ["fuji", "xf"], ["teleconverter", "converter", "tc", "lens"]),
    "Fujifilm EF-20 flash": ("Fujifilm flash", ["fuji", "ef"], ["flash", "ef-20", "ef-x20", "ef20"]),
    "Minolta AF 200mm f2.8 APO": ("Minolta 200mm", ["minolta", "200"], ["lens", "apo", "af", "200mm", "minolta"]),
    "Rollei SL66 Sonnar 150mm": ("Zeiss Sonnar 150mm", ["sonnar", "150"], ["sonnar", "150mm", "hasselblad", "rollei", "zeiss", "lens"]),
    "Rollei aluminum camera case": ("Pelican aluminum camera case", ["case"], ["case", "camera", "aluminum", "flight", "bag"]),
    "Petri camera lens": ("Petri 35mm camera", ["petri"], ["camera", "petri", "lens", "flex", "color"]),
    "Leica M3 leather case": ("Leica M3 camera", ["leica", "m3"], ["leica", "m3", "case"]),
    "vintage camera parts": ("camera shutter repair", ["camera"], ["camera", "shutter", "repair", "parts", "disassembly"]),
    "vintage camera repair parts": ("camera lens repair", ["camera"], ["camera", "lens", "repair", "parts"]),
}

BAD_SUBSTRINGS = (
    "mount tanigawa",
    "brievenbus",
    "american robin",
    "crimea",
    "ai-petri",
    "wimshurst",
    "agfa agfamatic",
    "taken with",
    "shot with",
    "shot on",
    "juliet",
    "telescope",
    "dimage",
    "best photos of japan",
    "reflects ir",
)


def slugify(text: str) -> str:
    n = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", "-", n).strip("-") or "img"


def download_bytes(url: str) -> tuple[bytes, str] | tuple[None, None]:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": UA, "Accept": "image/*,*/*;q=0.8"},
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            ctype = (resp.headers.get("Content-Type") or "").lower()
            data = resp.read()
            if len(data) < 2500:
                return None, None
            return data, ctype
    except Exception:
        return None, None


def fetch_commons_file(file_title: str) -> tuple[str, bytes, str] | None:
    params = {
        "action": "query",
        "titles": file_title,
        "prop": "imageinfo",
        "iiprop": "url|mime",
        "iiurlwidth": "640",
        "format": "json",
    }
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        data = json.loads(urllib.request.urlopen(req, timeout=10).read().decode("utf-8"))
        for page in data.get("query", {}).get("pages", {}).values():
            ii = (page.get("imageinfo") or [{}])[0]
            img_url = ii.get("thumburl") or ii.get("url")
            if not img_url:
                continue
            raw, ctype = download_bytes(img_url)
            if raw:
                return img_url, raw, ctype or "image/jpeg"
    except Exception as exc:
        print(f"Commons fetch err for {file_title}: {exc}")
    return None


def main() -> None:
    m = json.loads(MANIFEST.read_text(encoding="utf-8"))

    # Remove known bad entries
    for key in list(m.keys()):
        title_low = m[key].get("title", "").lower()
        if any(b in title_low for b in BAD_SUBSTRINGS):
            old = ROOT / "public" / m[key]["publicPath"].lstrip("/")
            if old.exists():
                old.unlink()
            del m[key]
            print(f"REMOVED bad match: {key} ({title_low[:50]})")

    # Fetch exact Commons files
    for key, file_title in EXACT_COMMONS_FILES.items():
        res = fetch_commons_file(file_title)
        time.sleep(0.5)
        if not res:
            print(f"MISS exact commons: {key}")
            continue
        img_url, raw, ctype = res
        ext = ".png" if "png" in ctype else ".jpg"
        slug = slugify(key)
        for old in IMAGES.glob(f"{slug}.*"):
            old.unlink()
        fname = f"{slug}{ext}"
        (IMAGES / fname).write_bytes(raw)
        m[key] = {
            "query": key,
            "publicPath": f"/images/{fname}",
            "source": "wikimedia-commons",
            "title": file_title,
            "sourceUrl": img_url,
            "score": 25,
        }
        print(f"OK exact commons: {key} -> {fname}")

    # Strict Openverse hardware fetch
    for key, (q, must_any, gear_any) in OPENVERSE_HARDWARE.items():
        url = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(
            {"q": q, "page_size": 15}
        )
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            data = json.loads(urllib.request.urlopen(req, timeout=10).read().decode("utf-8"))
        except Exception as exc:
            print(f"Openverse err {key}: {exc}")
            continue

        saved = False
        for item in data.get("results", []):
            title = item.get("title") or ""
            low = title.lower()
            if any(b in low for b in BAD_SUBSTRINGS):
                continue
            if not any(tok in low for tok in must_any):
                continue
            if not any(tok in low for tok in gear_any):
                continue
            img_url = item.get("url") or item.get("thumbnail")
            if not img_url or img_url.lower().endswith(".svg"):
                continue
            raw, ctype = download_bytes(img_url)
            if not raw:
                continue
            ext = ".png" if "png" in (ctype or "") else ".jpg"
            slug = slugify(key)
            for old in IMAGES.glob(f"{slug}.*"):
                old.unlink()
            fname = f"{slug}{ext}"
            (IMAGES / fname).write_bytes(raw)
            m[key] = {
                "query": key,
                "publicPath": f"/images/{fname}",
                "source": "openverse",
                "title": title,
                "sourceUrl": img_url,
                "score": 18,
            }
            print(f"OK openverse: {key} -> {fname} | {title[:55]}")
            saved = True
            break
        if not saved:
            print(f"PLACEHOLDER fallback: {key}")

    MANIFEST.write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
