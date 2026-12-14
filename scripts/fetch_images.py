#!/usr/bin/env python3
"""Fetch and cache representative product photos locally into public/images/."""

from __future__ import annotations

import json
import re
import sys
import threading
import unicodedata
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from catalog_metadata import ENRICHMENT  # noqa: E402

ROOT_DIR = Path(__file__).resolve().parent.parent
IMAGES_DIR = ROOT_DIR / "public" / "images"
MANIFEST_PATH = Path(__file__).resolve().parent / "image_manifest.json"
USER_AGENT = "CameraArchiveCatalog/1.0 (https://localhost; research-catalog)"

GEAR_WORDS = {
    "camera", "kamera", "lens", "objektiv", "tlr", "slr", "rangefinder", "body",
    "tripod", "stativ", "flash", "blitz", "finder", "viewfinder", "sucher",
    "prism", "magazine", "back", "bellows", "balgen", "grip", "charger",
    "converter", "teleconverter", "hood", "filter", "case", "koffer", "box",
    "ovp", "meter", "visoflex", "manual", "anleitung", "ikonta", "makina",
    "contarex", "contina", "retina", "isolette", "solida", "selectronic",
    "hexar", "dynax", "rolleiflex", "mamiya", "hasselblad", "fujifilm",
    "fujinon", "minolta", "leica", "leitz", "zeiss", "linhof", "gitzo",
    "berlebach", "bronica", "plaubel", "novoflex", "kodak", "agfa", "konica",
    "nikon", "canon", "olympus", "pentax", "planar", "sonnar", "distagon",
    "elmar", "summicron", "elmarit", "telyt", "tessar", "sekor", "ef", "xf",
}

NON_GEAR_WORDS = {
    "sunset", "sunrise", "church", "cathedral", "mountain", "beach", "lake",
    "river", "forest", "flower", "portrait", "wedding", "festival", "concert",
    "bridge", "skyline", "street", "bird", "duck", "cat", "dog", "horse",
    "selfie", "autumn", "winter", "snow", "waterfall", "train", "station",
    "museum", "castle", "palace", "garden", "park", "graffiti", "boat", "ship",
    "birthday", "dinner", "paris", "genova", "evening", "morning", "night",
    "girl", "boy", "man", "woman", "baby", "food", "coffee", "tree", "trees",
    "cloud", "clouds", "sky", "sea", "ocean", "city", "house", "building",
    "car", "motorcycle", "bike", "road", "bridge", "moon", "sun", "test",
}

FALLBACK_QUERIES: dict[str, list[str]] = {
    "Carena SX300 camera": ["Minolta X-300 camera", "35mm SLR camera"],
    "Fujifilm EF-20 flash": ["Fujifilm EF-20", "camera shoe flash"],
    "Fujifilm GA645W": ["Fujifilm GA645", "Fuji GA645 camera"],
    "Fujifilm GS645S": ["Fuji GS645S", "Fujifilm GS645"],
    "Fujifilm X100T battery charger": ["Fujifilm BC-W126 charger", "camera battery charger"],
    "Fujifilm XF 1.4X TC WR": ["Fujifilm teleconverter", "Fujinon XF teleconverter"],
    "Fujinon XF 14mm f2.8": ["Fujinon XF 14mm", "Fujifilm XF lens"],
    "Hasselblad 2X teleconverter": ["Hasselblad Mutar 2X", "Hasselblad teleconverter"],
    "Hasselblad Tele-Tessar 500mm": ["Hasselblad 500mm", "Carl Zeiss Tele-Tessar"],
    "Isco Isconar 45mm": ["Isco Isconar", "vintage camera lens"],
    "Konica Hexar black": ["Konica Hexar AF", "Konica Hexar camera"],
    "Leica Elmar 50mm f2.8": ["Leica Elmar 50mm", "Leitz Elmar lens"],
    "Leica Elmarit-M 135mm f2.8": ["Leica Elmarit 135mm", "Leica 135mm lens"],
    "Leica Tele-Elmar 135mm f4": ["Leica Tele-Elmar", "Leica 135mm f4"],
    "Leica M3 leather case": ["Leica M3 case", "Leica leather case"],
    "Leica Summicron 90mm f2": ["Leica Summicron 90mm", "Leica 90mm lens"],
    "Leica Telyt 250mm": ["Leitz Telyt", "Leica telephoto lens"],
    "Leica lens adapter converter": ["Leica M adapter", "Leica lens converter"],
    "Leica lens hood": ["Leica lens hood", "Leitz lens hood"],
    "Leica teleconverter": ["Leica extender", "Leitz teleconverter"],
    "Leitz Elmar 65mm f3.5": ["Leica Visoflex Elmar 65mm", "Leitz Elmar 65mm"],
    "Leitz Telyt 200mm f4": ["Leitz Telyt 200mm", "Leica Telyt"],
    "Linhof tripod ball head": ["Linhof tripod", "Linhof Kugelkopf"],
    "Linhof tripod pan head": ["Linhof tripod", "Linhof Profi"],
    "Mamiya 645 camera": ["Mamiya 645", "Mamiya M645"],
    "Mamiya C330 135mm lens": ["Mamiya Sekor 135mm", "Mamiya C330 lens"],
    "Mamiya C330 180mm lens": ["Mamiya Sekor 180mm", "Mamiya C330"],
    "Mamiya C330 250mm lens": ["Mamiya Sekor 250mm", "Mamiya C330"],
    "Mamiya C330 55mm lens": ["Mamiya Sekor 55mm", "Mamiya C330"],
    "Mamiya C330 80mm lens": ["Mamiya Sekor 80mm", "Mamiya C330"],
    "Mamiya C330 box": ["Mamiya C330", "vintage camera box"],
    "Mamiya C330 grip holder": ["Mamiya C330 grip", "Mamiya grip"],
    "Minolta AF 200mm f2.8 APO": ["Minolta 200mm f2.8", "Minolta AF lens"],
    "Minolta AF 20mm f2.8": ["Minolta 20mm", "Minolta AF lens"],
    "Minolta AF extension tube": ["extension tube camera", "macro extension ring"],
    "Minolta Dynax 600si": ["Minolta 600si", "Minolta Maxxum 600si"],
    "Minolta Dynax 600si 100mm macro": ["Minolta Dynax 600si", "Minolta 100mm macro"],
    "Minolta VC-600 grip": ["Minolta VC-700", "Minolta Dynax grip"],
    "Minolta VC-7 grip": ["Minolta VC-7", "Minolta Dynax 7"],
    "Minolta VC-9": ["Minolta VC-9", "Minolta Dynax 9"],
    "Novoflex 500mm f5.6": ["Novoflex Noflexar", "Novoflex lens"],
    "Petri camera lens": ["Petri camera", "vintage prime lens"],
    "Plaubel 69W Proshift": ["Plaubel Proshift", "Plaubel Makina"],
    "Rollei E27C flash": ["Rollei flash", "vintage camera flash"],
    "Rollei SL66 Distagon 50mm": ["Distagon 50mm Rollei", "Carl Zeiss Distagon 50mm"],
    "Rollei SL66 Planar 80mm": ["Planar 80mm Rollei", "Carl Zeiss Planar 80mm"],
    "Rollei SL66 Sonnar 150mm": ["Sonnar 150mm", "Carl Zeiss Sonnar 150mm"],
    "Rollei SL66 Sonnar 250mm": ["Sonnar 250mm", "Carl Zeiss Sonnar 250mm"],
    "Rollei SL66 bellows": ["Rollei SL66", "macro bellows camera"],
    "Rollei SL66 box": ["Rollei SL66", "Rollei box"],
    "Rollei SL66 film back magazine": ["Rollei SL66 magazine", "Rollei SL66"],
    "Rollei SL66 film magazine": ["Rollei SL66 magazine", "Rollei SL66"],
    "Rollei SL66 leather case": ["Rollei SL66 case", "Rollei leather case"],
    "Rollei SL66 lens hood filter": ["Rollei filter bay", "camera lens hood filter"],
    "Rollei SL66 metered finder": ["Rollei SL66 prism", "Rolleiflex SL66"],
    "Rollei SL66 prism finder": ["Rollei SL66 prism", "Rolleiflex SL66"],
    "Rollei SL66 teleconverter": ["Rollei SL66", "medium format teleconverter"],
    "Rollei aluminum camera case": ["aluminum camera case", "Rollei case"],
    "Rolleiflex SL66 SE": ["Rolleiflex SL66", "Rollei SL66"],
    "Rolleiwide Rolleiflex 55mm": ["Rolleiflex Wide", "Rolleiflex TLR"],
    "Tele-Rolleiflex 135mm": ["Tele-Rolleiflex", "Rolleiflex TLR"],
    "Zeiss Ikon 532/16": ["Super Ikonta 532/16", "Zeiss Ikon Ikonta"],
    "Zeiss Ikon Contarex": ["Zeiss Ikon Contarex", "Contarex"],
    "Zeiss Ikon Ikonta 521": ["Zeiss Ikon Ikonta", "Ikonta 521"],
    "Zeiss Ikon Super Ikonta 532/16": ["Super Ikonta 532/16", "Zeiss Ikon Super Ikonta"],
    "Zeiss Ikon Super Ikonta 534/16": ["Super Ikonta IV", "Zeiss Ikon Super Ikonta"],
    "camera lens filters": ["camera filters", "photographic filter"],
    "vintage binder documents": ["vintage camera manual", "archival folder"],
    "vintage camera documents": ["vintage camera manual", "camera brochure"],
    "vintage camera flash accessories": ["vintage camera flash", "camera accessories"],
    "vintage camera manual": ["camera instruction manual", "vintage camera manual"],
    "vintage camera repair parts": ["camera repair parts", "vintage camera disassembled"],
}


def slugify(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", "-", norm).strip("-") or "img"


def tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def score_candidate(query: str, title: str, url: str) -> int:
    q_tokens = tokenize(query) - {"camera", "lens", "vintage", "old"}
    t_tokens = tokenize(title + " " + url.rsplit("/", 1)[-1])
    score = 0
    matched_q = 0
    for qt in q_tokens:
        if qt in t_tokens:
            score += 4
            matched_q += 1
        elif any(qt in tt for tt in t_tokens):
            score += 2
            matched_q += 1
    if matched_q == 0:
        return -10
    if t_tokens & GEAR_WORDS:
        score += 4
    if t_tokens & NON_GEAR_WORDS:
        score -= 12
    low_title = title.lower()
    if any(bad in low_title for bad in ("taken with", "shot on", "shot with", "via mamiya", "on film", "self with")):
        score -= 10
    if url.lower().endswith(".svg"):
        score -= 20
    return score


def http_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=8) as resp:
        return json.loads(resp.read().decode("utf-8"))


def search_commons(query: str) -> list[dict]:
    params = {
        "action": "query",
        "generator": "search",
        "gsrsearch": f"{query} filetype:bitmap",
        "gsrnamespace": "6",
        "gsrlimit": "6",
        "prop": "imageinfo",
        "iiprop": "url|mime|size",
        "iiurlwidth": "640",
        "format": "json",
    }
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    try:
        data = http_json(url)
    except Exception:
        return []
    pages = data.get("query", {}).get("pages", {})
    out = []
    for page in pages.values():
        title = page.get("title", "")
        infos = page.get("imageinfo", [])
        if not infos:
            continue
        ii = infos[0]
        mime = ii.get("mime", "")
        if not mime.startswith("image/") or "svg" in mime or "tiff" in mime:
            continue
        img_url = ii.get("thumburl") or ii.get("url")
        if img_url:
            out.append(
                {
                    "source": "wikimedia-commons",
                    "title": title,
                    "url": img_url,
                    "score": score_candidate(query, title, img_url) + 3,
                }
            )
    return out


def search_openverse(query: str) -> list[dict]:
    url = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(
        {"q": query, "page_size": 8}
    )
    try:
        data = http_json(url)
    except Exception:
        return []
    out = []
    for item in data.get("results", []):
        img_url = item.get("url") or item.get("thumbnail")
        title = item.get("title") or ""
        if not img_url or img_url.lower().endswith(".svg"):
            continue
        out.append(
            {
                "source": "openverse",
                "title": title,
                "url": img_url,
                "score": score_candidate(query, title, img_url),
            }
        )
    return out


def download_image(url: str, dest_stem: Path) -> Path | None:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            ctype = (resp.headers.get("Content-Type") or "").lower()
            data = resp.read()
    except Exception:
        return None

    if len(data) < 2500:
        return None

    ext = ".jpg"
    if "png" in ctype or url.lower().split("?")[0].endswith(".png"):
        ext = ".png"
    elif "webp" in ctype or url.lower().split("?")[0].endswith(".webp"):
        ext = ".webp"

    out_path = dest_stem.with_suffix(ext)
    out_path.write_bytes(data)
    return out_path


def find_best_image(query: str) -> tuple[str, dict | None, Path | None]:
    slug = slugify(query)
    search_list = [query] + FALLBACK_QUERIES.get(query, [])
    for idx, q in enumerate(search_list):
        min_score = 7 if idx == 0 else 6
        candidates = search_commons(q)
        best_c = max((c["score"] for c in candidates), default=-99)
        if best_c < 9:
            candidates.extend(search_openverse(q))
        candidates.sort(key=lambda c: c["score"], reverse=True)
        for cand in candidates[:4]:
            if cand["score"] < min_score:
                continue
            saved = download_image(cand["url"], IMAGES_DIR / slug)
            if saved is not None:
                return query, cand, saved
    return query, None, None


def main() -> None:
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    queries = sorted({v[7] for v in ENRICHMENT.values()})
    manifest: dict[str, dict] = {}
    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    # Purge weak non-hardware matches from earlier run
    purged = 0
    for q in list(manifest.keys()):
        entry = manifest[q]
        title = entry.get("title", "")
        score = entry.get("score", 0)
        t_tokens = tokenize(title)
        if score < 7 or (t_tokens & NON_GEAR_WORDS):
            old_file = ROOT_DIR / "public" / entry["publicPath"].lstrip("/")
            if old_file.exists():
                old_file.unlink()
            del manifest[q]
            purged += 1
    if purged:
        print(f"Purged {purged} low-confidence/non-gear image entries.")

    pending = [
        q
        for q in queries
        if q not in manifest
        or not (ROOT_DIR / "public" / manifest[q]["publicPath"].lstrip("/")).exists()
    ]
    print(f"Cached: {len(queries) - len(pending)} | Fetching: {len(pending)}")

    lock = threading.Lock()
    done_count = 0
    misses: list[str] = []

    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(find_best_image, q): q for q in pending}
        for fut in as_completed(futures):
            q, cand, saved = fut.result()
            with lock:
                done_count += 1
                if cand and saved:
                    manifest[q] = {
                        "query": q,
                        "publicPath": f"/images/{saved.name}",
                        "source": cand["source"],
                        "title": cand["title"],
                        "sourceUrl": cand.get("url", ""),
                        "score": cand["score"],
                    }
                    print(f"[{done_count}/{len(pending)}] OK ({cand['score']:2d}) {q} -> {saved.name} ({cand['title'][:45]})")
                else:
                    misses.append(q)
                    print(f"[{done_count}/{len(pending)}] MISS {q}")

    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\nFinished: {len(manifest)}/{len(queries)} fetched. Misses ({len(misses)}): {misses}")


if __name__ == "__main__":
    main()
