#!/usr/bin/env python3
"""Fetch, validate, and atomically publish ABC's overseas-lounge workbook."""
from __future__ import annotations

import argparse, hashlib, io, json, re, sys, tempfile, urllib.parse, urllib.request, xml.etree.ElementTree as ET, zipfile
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_SOURCE_PAGE = "https://www.abchina.com/cn/CreditCard/Special0ffers/All/jwgb20260702.htm?merId=1786694800008785633&typeName=%E7%94%9F%E6%B4%BB%E5%A8%B1%E4%B9%90"
HEADERS = ["州份", "国家", "城市", "机场名称", "机场代码", "贵宾厅名称", "航站楼", "出发类型", "安检类型", "位置指引"]
FIELDS = ["continent", "country", "city", "airport", "code", "name", "terminal", "departureType", "securityType", "directions"]
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL_NS = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
PACKAGE_REL_NS = "{http://schemas.openxmlformats.org/package/2006/relationships}"

def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "abc-lounge-maintainer/1.0"})
    with urllib.request.urlopen(request, timeout=45) as response: return response.read()

def clean(value: str) -> str: return " ".join(value.replace("\xa0", " ").strip().split())

def cell_index(reference: str) -> int:
    match = re.match(r"([A-Z]+)", reference)
    if not match: raise ValueError(f"Invalid spreadsheet cell reference: {reference}")
    result = 0
    for char in match.group(1): result = result * 26 + ord(char) - ord("A") + 1
    return result - 1

def element_text(element: ET.Element) -> str: return "".join(node.text or "" for node in element.iter(NS + "t"))

def workbook_rows(workbook: bytes) -> tuple[str, list[list[str]]]:
    with zipfile.ZipFile(io.BytesIO(workbook)) as archive:
        try: shared = [element_text(item) for item in ET.fromstring(archive.read("xl/sharedStrings.xml")).findall(NS + "si")]
        except KeyError: shared = []
        book = ET.fromstring(archive.read("xl/workbook.xml")); rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets = {item.attrib["Id"]: item.attrib["Target"] for item in rels.findall(PACKAGE_REL_NS + "Relationship")}
        sheets = book.find(NS + "sheets")
        if sheets is None: raise ValueError("Workbook has no worksheets")
        for sheet in sheets.findall(NS + "sheet"):
            target = targets.get(sheet.attrib.get(REL_NS + "id", ""))
            if not target: continue
            try: xml = ET.fromstring(archive.read("xl/" + target.lstrip("/")))
            except KeyError: continue
            rows = []
            for row in xml.findall(".//" + NS + "row"):
                cells = {}
                for cell in row.findall(NS + "c"):
                    raw = cell.findtext(NS + "v", default="")
                    if cell.attrib.get("t") == "s" and raw: value = shared[int(raw)]
                    elif cell.attrib.get("t") == "inlineStr":
                        inline = cell.find(NS + "is"); value = element_text(inline) if inline is not None else ""
                    else: value = raw
                    cells[cell_index(cell.attrib.get("r", ""))] = clean(value)
                if cells: rows.append([cells.get(i, "") for i in range(max(cells) + 1)])
            for index, row in enumerate(rows):
                if row[:len(HEADERS)] == HEADERS: return sheet.attrib.get("name", ""), rows[index + 1:]
    raise ValueError("Could not find the expected lounge-list header row")

def records_from(rows: list[list[str]]) -> list[dict[str, object]]:
    records = []; fingerprints = set()
    for source_row, row in enumerate(rows, start=3):
        values = (row + [""] * len(HEADERS))[:len(HEADERS)]
        if not any(values): continue
        if any(not value for value in values[:9]): raise ValueError(f"Row {source_row} is missing a required value")
        if not re.fullmatch(r"[A-Za-z0-9]{3}", values[4]): raise ValueError(f"Row {source_row} has an invalid airport code: {values[4]!r}")
        fingerprint = tuple(values)
        if fingerprint in fingerprints: raise ValueError(f"Row {source_row} duplicates a previous lounge exactly")
        fingerprints.add(fingerprint)
        digest = hashlib.sha256("\x1f".join(values).encode("utf-8")).hexdigest()
        record = dict(zip(FIELDS, values)); record["id"] = digest[:12]; record["searchText"] = " ".join(values).lower(); records.append(record)
    if len(records) < 100: raise ValueError(f"Only {len(records)} lounge records were found; refusing to publish")
    return records

def atomic_write(path: Path, payload: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as file:
        file.write(payload); temporary = Path(file.name)
    temporary.replace(path)

def main() -> int:
    parser = argparse.ArgumentParser(description="Update public lounge data from ABC's published workbook.")
    parser.add_argument("--source-page", default=DEFAULT_SOURCE_PAGE); parser.add_argument("--check", action="store_true")
    args = parser.parse_args(); root = Path(__file__).resolve().parents[1]
    page = fetch(args.source_page).decode("utf-8", errors="replace")
    attachment = re.search(r'''href=["']([^"']+\.xlsx(?:\?[^"']*)?)["']''', page, re.I)
    if not attachment: raise ValueError("No .xlsx attachment was found on the source page")
    workbook_url = urllib.parse.urljoin(args.source_page, attachment.group(1)); sheet, rows = workbook_rows(fetch(workbook_url)); records = records_from(rows)
    payload = json.dumps(records, ensure_ascii=False, separators=(",", ":")) + "\n"; digest = hashlib.sha256(payload.encode()).hexdigest(); data_path = root / "public/lounges.json"; metadata_path = root / "public/lounges.meta.json"
    if data_path.exists() and data_path.read_text(encoding="utf-8") == payload:
        print(f"No data change: {len(records)} lounges; sha256={digest}"); return 0
    if args.check:
        print(f"Update available: {len(records)} lounges; sha256={digest}; attachment={workbook_url}"); return 2
    metadata = {"sourcePage": args.source_page, "sourceWorkbook": workbook_url, "worksheet": sheet, "records": len(records), "sha256": digest, "updatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")}
    atomic_write(data_path, payload); atomic_write(metadata_path, json.dumps(metadata, ensure_ascii=False, indent=2) + "\n")
    print(f"Updated {data_path.relative_to(root)} with {len(records)} lounges; sha256={digest}"); return 0

if __name__ == "__main__":
    try: raise SystemExit(main())
    except Exception as error: print(f"Update aborted: {error}", file=sys.stderr); raise SystemExit(1)
