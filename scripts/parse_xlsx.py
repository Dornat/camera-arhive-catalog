#!/usr/bin/env python3
"""Parse the Norbert Fischer camera inventory .xlsx file into a structured raw JSON list."""

from __future__ import annotations

import json
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
XLSX_NAME = "Norbert Fischer Kameraausru\u0308stungen Aufstellung.xlsx"
RAW_OUTPUT = Path(__file__).resolve().parent / "raw_items.json"

NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def find_xlsx() -> Path:
    exact = ROOT_DIR / XLSX_NAME
    if exact.exists():
        return exact
    candidates = sorted(ROOT_DIR.glob("*.xlsx"))
    if not candidates:
        raise FileNotFoundError("No .xlsx file found in project root.")
    return candidates[0]


def slugify(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    return slug or "item"


def parse_workbook(xlsx_path: Path) -> list[dict]:
    items: list[dict] = []
    with zipfile.ZipFile(xlsx_path) as zf:
        strings: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            ss_root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in ss_root.findall("s:si", NS):
                strings.append(
                    "".join(
                        t.text or ""
                        for t in si.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")
                    )
                )

        wb_root = ET.fromstring(zf.read("xl/workbook.xml"))
        rels_root = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
        rel_map = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels_root}

        global_index = 0
        for sheet_idx, sheet in enumerate(wb_root.findall(".//s:sheet", NS), start=1):
            sheet_name = sheet.attrib["name"].strip()
            rid = sheet.attrib[
                "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
            ]
            target = "xl/" + rel_map[rid].lstrip("/")
            if target.startswith("xl/xl/"):
                target = target[3:]

            sheet_root = ET.fromstring(zf.read(target))
            for row in sheet_root.findall(".//s:row", NS):
                row_num = int(row.attrib.get("r", 0))
                if row_num <= 1:
                    continue

                cells: dict[str, str] = {}
                for cell in row.findall("s:c", NS):
                    ref = cell.attrib.get("r", "")
                    col = "".join(ch for ch in ref if ch.isalpha())
                    cell_type = cell.attrib.get("t")
                    val_el = cell.find("s:v", NS)
                    is_el = cell.find("s:is", NS)
                    if val_el is not None and val_el.text is not None:
                        val = strings[int(val_el.text)] if cell_type == "s" else val_el.text
                    elif is_el is not None:
                        val = "".join(
                            t.text or ""
                            for t in is_el.iter(
                                "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t"
                            )
                        )
                    else:
                        val = ""

                    cleaned = " ".join(val.split())
                    if cleaned:
                        cells[col] = cleaned

                original_name = cells.get("B", "")
                if not original_name and len(cells) <= 1:
                    continue

                global_index += 1
                pos_raw = cells.get("A", str(row_num - 1))
                qty_raw = cells.get("C")
                quantity = int(float(qty_raw)) if qty_raw and qty_raw.replace(".", "", 1).isdigit() else None
                container_note = cells.get("H")

                item_id = f"{slugify(sheet_name)}-pos-{slugify(pos_raw)}"
                items.append(
                    {
                        "order": global_index,
                        "sheetIndex": sheet_idx,
                        "sheet": sheet_name,
                        "rowNumber": row_num,
                        "positionNr": pos_raw,
                        "id": item_id,
                        "originalName": original_name,
                        "quantity": quantity,
                        "containerNote": container_note,
                    }
                )
    return items


def main() -> None:
    xlsx_path = find_xlsx()
    items = parse_workbook(xlsx_path)
    RAW_OUTPUT.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Parsed {len(items)} items from {xlsx_path.name} -> {RAW_OUTPUT}")


if __name__ == "__main__":
    main()
