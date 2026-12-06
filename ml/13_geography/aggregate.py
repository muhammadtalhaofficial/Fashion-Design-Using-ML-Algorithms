"""Customer geography from the UCI Online Retail II dataset.

Windows Application Control blocks compiled wheels (pandas / openpyxl), so this
reads the .xlsx from scratch: an .xlsx is a zip of XML parts. We stream the two
worksheet parts with a pull parser (constant memory) and resolve shared strings,
then aggregate customers / invoices / units / revenue per Country.

Run:
    python -I ml/13_geography/aggregate.py
    python -I ml/13_geography/aggregate.py "path/to/online_retail_II.xlsx"

Output: ml/13_geography/artifacts/geography.json
"""

from __future__ import annotations

import json
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
ML = HERE.parent
ART = HERE / "artifacts"

# Where the user dropped the file (a few likely spots), newest layout first.
CANDIDATES = [
    ML / "dataset" / "online+retail+ii" / "online_retail_II.xlsx",
    ML / "dataset" / "online_retail_II.xlsx",
    ML / "datasets" / "raw" / "online_retail_II.xlsx",
    ML / "datasets" / "raw" / "online_retail_II.csv",
]

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def col_letters(ref: str) -> str:
    """'H23' -> 'H' (strip the trailing row number)."""
    i = 0
    for ch in ref:
        if ch.isdigit():
            break
        i += 1
    return ref[:i]


def load_shared_strings(zf: zipfile.ZipFile) -> list[str]:
    try:
        data = zf.read("xl/sharedStrings.xml")
    except KeyError:
        return []
    strings: list[str] = []
    # Each <si> is one shared string; its text may be split across <t> runs.
    for _, el in ET.iterparse(_bytes_reader(data), events=("end",)):
        if el.tag == f"{NS}si":
            parts = [t.text or "" for t in el.iter(f"{NS}t")]
            strings.append("".join(parts))
            el.clear()
    return strings


def _bytes_reader(data: bytes):
    import io

    return io.BytesIO(data)


def worksheet_names(zf: zipfile.ZipFile) -> list[str]:
    """Internal part paths for each worksheet, in workbook order."""
    names = []
    for n in zf.namelist():
        if n.startswith("xl/worksheets/sheet") and n.endswith(".xml"):
            names.append(n)
    # sheet1, sheet2, ... — sort numerically
    names.sort(key=lambda s: int("".join(c for c in s if c.isdigit()) or 0))
    return names


def iter_rows(zf: zipfile.ZipFile, part: str, shared: list[str]):
    """Yield {col_letter: value} dicts, one per spreadsheet row, streaming."""
    with zf.open(part) as fh:
        row: dict[str, str] = {}
        cur_ref = None
        cur_t = None
        for event, el in ET.iterparse(fh, events=("start", "end")):
            tag = el.tag
            if event == "start":
                if tag == f"{NS}c":
                    cur_ref = el.get("r") or ""
                    cur_t = el.get("t")
            else:  # end
                if tag == f"{NS}v" and cur_ref is not None:
                    val = el.text or ""
                    if cur_t == "s":
                        try:
                            val = shared[int(val)]
                        except (ValueError, IndexError):
                            val = ""
                    row[col_letters(cur_ref)] = val
                elif tag == f"{NS}t" and cur_t == "inlineStr" and cur_ref is not None:
                    row[col_letters(cur_ref)] = el.text or ""
                elif tag == f"{NS}c":
                    cur_ref = None
                    cur_t = None
                    el.clear()
                elif tag == f"{NS}row":
                    yield row
                    row = {}
                    el.clear()


def to_float(x: str) -> float:
    try:
        return float(x)
    except (TypeError, ValueError):
        return 0.0


def aggregate_xlsx(path: Path) -> dict:
    per_country: dict[str, dict] = {}
    customers: dict[str, set] = {}
    invoices: dict[str, set] = {}
    total_rows = 0
    total_customers: set = set()

    with zipfile.ZipFile(path) as zf:
        shared = load_shared_strings(zf)
        sheets = worksheet_names(zf)
        for part in sheets:
            header = None
            idx = {}
            for row in iter_rows(zf, part, shared):
                if header is None:
                    # First non-empty row is the header; map names -> column letters.
                    header = row
                    for letter, name in row.items():
                        idx[name.strip().lower()] = letter
                    continue
                cl_country = idx.get("country")
                cl_cust = idx.get("customer id") or idx.get("customerid")
                cl_qty = idx.get("quantity")
                cl_price = idx.get("price") or idx.get("unitprice")
                cl_inv = idx.get("invoice") or idx.get("invoiceno")

                country = (row.get(cl_country) or "").strip() if cl_country else ""
                if not country:
                    continue
                total_rows += 1
                qty = to_float(row.get(cl_qty)) if cl_qty else 0.0
                price = to_float(row.get(cl_price)) if cl_price else 0.0
                cust = (row.get(cl_cust) or "").strip() if cl_cust else ""
                inv = (row.get(cl_inv) or "").strip() if cl_inv else ""

                agg = per_country.setdefault(
                    country, {"rows": 0, "units": 0.0, "revenue": 0.0}
                )
                agg["rows"] += 1
                if qty > 0:
                    agg["units"] += qty
                    agg["revenue"] += qty * price
                if cust:
                    customers.setdefault(country, set()).add(cust)
                    total_customers.add(cust)
                if inv:
                    invoices.setdefault(country, set()).add(inv)

    rows = []
    for country, agg in per_country.items():
        rows.append(
            {
                "country": country,
                "customers": len(customers.get(country, ())),
                "invoices": len(invoices.get(country, ())),
                "units": int(round(agg["units"])),
                "revenue": round(agg["revenue"], 2),
            }
        )

    total_rev = sum(r["revenue"] for r in rows) or 1.0
    total_cust = len(total_customers) or 1
    for r in rows:
        r["revenue_pct"] = round(100 * r["revenue"] / total_rev, 2)
        r["customer_pct"] = round(100 * r["customers"] / total_cust, 2)

    by_customers = sorted(rows, key=lambda r: r["customers"], reverse=True)
    by_revenue = sorted(rows, key=lambda r: r["revenue"], reverse=True)

    return {
        "task": "customer geography (customers / orders / revenue by country)",
        "dataset": "UCI Online Retail II (2009-2011, UK online retailer)",
        "method": "streamed .xlsx aggregation (zipfile + XML pull parser, no pandas)",
        "total_rows": total_rows,
        "total_customers": len(total_customers),
        "total_revenue": round(sum(r["revenue"] for r in rows), 2),
        "countries": len(rows),
        "top_by_customers": by_customers[:12],
        "top_by_revenue": by_revenue[:12],
    }


def main() -> None:
    arg = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    path = arg if arg and arg.exists() else next((p for p in CANDIDATES if p.exists()), None)
    if not path:
        print("Online Retail II file not found. Tried:")
        for p in CANDIDATES:
            print("  -", p)
        sys.exit(1)

    print(f"Reading {path.name} ...")
    if path.suffix.lower() == ".xlsx":
        result = aggregate_xlsx(path)
    else:
        raise SystemExit("CSV path not wired here; drop the .xlsx or extend aggregate.")

    ART.mkdir(parents=True, exist_ok=True)
    out = ART / "geography.json"
    out.write_text(json.dumps(result, indent=2), encoding="utf-8")

    print(f"\nCountries: {result['countries']}   Customers: {result['total_customers']:,}")
    print(f"Revenue:   £{result['total_revenue']:,.0f}   Rows: {result['total_rows']:,}")
    print("\nTop by customers:")
    for r in result["top_by_customers"][:8]:
        print(f"  {r['country']:<18} {r['customers']:>6,} customers  £{r['revenue']:>12,.0f}")
    print(f"\nWrote {out}")


if __name__ == "__main__":
    main()
