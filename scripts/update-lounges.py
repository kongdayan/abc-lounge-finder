#!/usr/bin/env python3
"""Fetch, validate, diff, and atomically publish ABC's overseas lounge list from DragonPass."""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import re
import sys
import tempfile
import time
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

API_BASE = "https://h5-quanyi.dragonpass.com.cn/api/business/coupon/network"
STATIONS_URL = f"{API_BASE}/findAllCateStation"
NETWORKS_URL = f"{API_BASE}/findNetworksByPage"
DETAIL_URL = f"{API_BASE}/detail"

DEFAULT_CATEGORY_TYPE = "SL"
DEFAULT_PRO_CODE = "SL1184003001"
DEFAULT_TENANT_CODE = "1184"
DEFAULT_SOURCE_PAGE = (
    "https://h5-quanyi.dragonpass.com.cn/#/verification/station"
    f"?categoryType={DEFAULT_CATEGORY_TYPE}&proCode={DEFAULT_PRO_CODE}&tenantCode={DEFAULT_TENANT_CODE}"
)

FIELDS = [
    "continent",
    "country",
    "city",
    "airport",
    "code",
    "name",
    "terminal",
    "departureType",
    "securityType",
    "directions",
]

MIN_RECORDS = 100
DEFAULT_MAX_DROP_RATIO = 0.15
USER_AGENT = "Mozilla/5.0 (compatible; abc-lounge-maintainer/2.0)"

# 常见机场更名或港澳台归属兜底，避免龙腾返回 country="中国" 时丢失细分口径
SPECIAL_CITY_COUNTRY = {
    "香港": ("亚洲", "中国-香港"),
    "澳门": ("亚洲", "中国-澳门"),
    "台北": ("亚洲", "中国-台湾"),
    "桃园市": ("亚洲", "中国-台湾"),
    "高雄": ("亚洲", "中国-台湾"),
    "台中": ("亚洲", "中国-台湾"),
}

FALLBACK_CONTINENT_BY_COUNTRY = {
    "中国": "亚洲",
    "中国-香港": "亚洲",
    "中国-澳门": "亚洲",
    "中国-台湾": "亚洲",
    "美国": "北美洲",
    "加拿大": "北美洲",
    "墨西哥": "北美洲",
    "英国": "欧洲",
    "法国": "欧洲",
    "德国": "欧洲",
    "意大利": "欧洲",
    "西班牙": "欧洲",
    "日本": "亚洲",
    "韩国": "亚洲",
    "新加坡": "亚洲",
    "泰国": "亚洲",
    "马来西亚": "亚洲",
    "澳大利亚": "大洋洲",
    "新西兰": "大洋洲",
    "阿联酋": "亚洲",
    "沙特阿拉伯": "亚洲",
    "巴西": "南美洲",
    "阿根廷": "南美洲",
    "南非": "非洲",
    "埃及": "非洲",
}


def clean(value: str | None) -> str:
    return " ".join((value or "").replace("\xa0", " ").strip().split())


def norm(value: str | None) -> str:
    return clean(value).lower()


def norm_dep(value: str | None) -> str:
    parts = [p.strip() for p in re.split(r"[,，、/]", clean(value)) if p.strip()]
    return ",".join(sorted(parts))


def post_json(url: str, body: dict[str, object], retries: int = 4, timeout: int = 25) -> dict:
    payload = json.dumps(body).encode("utf-8")
    last_error: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url,
                data=payload,
                headers={"Content-Type": "application/json", "User-Agent": USER_AGENT},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            if data.get("code") == 0 and data.get("data") is not None:
                return data["data"]
            last_error = RuntimeError(f"API error code={data.get('code')} msg={data.get('msg')}")
        except Exception as exc:
            last_error = exc
        time.sleep(0.5 * (attempt + 1))
    raise RuntimeError(f"Request failed for {url}: {last_error}")


def fetch_stations(category_type: str, pro_code: str, tenant_code: str) -> list[dict]:
    data = post_json(
        STATIONS_URL,
        {
            "tenantCode": tenant_code,
            "proCode": pro_code,
            "categoryType": category_type,
            "searchKey": "",
        },
    )
    stations = list(data.get("domesticList") or []) + list(data.get("abroadList") or [])
    if not stations:
        raise ValueError("DragonPass findAllCateStation returned 0 stations")
    return stations


def fetch_station_networks(
    station: dict,
    category_type: str,
    pro_code: str,
    tenant_code: str,
) -> list[dict]:
    data = post_json(
        NETWORKS_URL,
        {
            "stationCode": station["stationCode"],
            "size": 999,
            "current": 1,
            "categoryType": category_type,
            "tenantCode": tenant_code,
            "proCode": pro_code,
        },
    )
    records = list(data.get("records") or [])
    total = data.get("total")
    if isinstance(total, int) and total > len(records):
        raise ValueError(
            f"Station {station['stationCode']} truncated: total={total} > returned={len(records)}"
        )
    out = []
    for item in records:
        out.append(
            {
                "iataCode": clean(station.get("iataCode") or item.get("iataCode")).upper(),
                "country": clean(station.get("country") or item.get("country")),
                "city": clean(station.get("city") or item.get("cityName")),
                "stationCode": clean(station.get("stationCode")),
                "stationName": clean(station.get("stationName") or item.get("stationName")),
                "networkCode": clean(item.get("networkCode")),
                "networkName": clean(item.get("networkName")),
                "terminalName": clean(item.get("terminalName")),
                "departureTypeDesc": clean(item.get("departureTypeDesc")),
                "securityTypeName": clean(item.get("securityTypeName")),
            }
        )
    return out


def clean_multiline(value: str | None) -> str:
    if not value:
        return ""
    text = re.sub(r"<br\s*/?>", "\n", value, flags=re.I)
    text = re.sub(r"<[^>]+>", "", text)
    lines = [" ".join(line.replace("\xa0", " ").strip().split()) for line in text.splitlines()]
    return "\n".join(line for line in lines if line)


def fetch_detail_info(
    network_code: str,
    category_type: str,
    pro_code: str,
    tenant_code: str,
) -> tuple[str, dict[str, object]]:
    try:
        data = post_json(
            DETAIL_URL,
            {
                "categoryType": category_type,
                "serviceCode": network_code,
                "tenantCode": tenant_code,
                "proCode": pro_code,
            },
        )
    except Exception as exc:
        print(
            f"Warning: detail fetch failed for {network_code} ({exc}); using partial data",
            file=sys.stderr,
        )
        return network_code, {}
    ln = data.get("loungeNetwork") or {}
    lounge = ln.get("lounge") or {}
    service_items = ln.get("serviceItems") or []
    facilities: list[str] = []
    seen_fac: set[str] = set()
    for item in service_items:
        name = clean(item.get("name")) if isinstance(item, dict) else ""
        if name and name not in seen_fac:
            seen_fac.add(name)
            facilities.append(name)
    return network_code, {
        "directions": clean(lounge.get("locationGuide")),
        "businessHours": clean(lounge.get("businessHours") or ln.get("serviceTime")),
        "boardingGate": clean(lounge.get("boardingGateTips")),
        "childrenPolicy": clean(lounge.get("children")),
        "serviceNote": clean_multiline(ln.get("serviceNote")),
        "facilities": facilities,
    }


def build_records(
    live: list[dict],
    existing: list[dict],
    category_type: str,
    pro_code: str,
    tenant_code: str,
    workers: int,
    refresh_details: bool = False,
) -> list[dict[str, object]]:
    geo_by_code: dict[str, tuple[str, str]] = {}
    continent_by_country: dict[str, str] = dict(FALLBACK_CONTINENT_BY_COUNTRY)
    local_detail_map: dict[tuple[str, str, str, str, str], list[dict[str, object]]] = defaultdict(
        list
    )

    for row in existing:
        code = clean(row.get("code")).upper()
        continent = clean(row.get("continent"))
        country = clean(row.get("country"))
        if code and continent and country:
            geo_by_code[code] = (continent, country)
        if country and continent:
            continent_by_country[country] = continent
        key = (
            code,
            norm(row.get("name")),
            norm(row.get("terminal")),
            norm_dep(row.get("departureType")),
            norm(row.get("securityType")),
        )
        local_detail_map[key].append(
            {
                "directions": clean(row.get("directions")),
                "businessHours": clean(row.get("businessHours")),
                "boardingGate": clean(row.get("boardingGate")),
                "childrenPolicy": clean(row.get("childrenPolicy")),
                "serviceNote": clean_multiline(row.get("serviceNote")),
                "facilities": list(row.get("facilities") or []),
                "_hasDetail": "businessHours" in row,
            }
        )

    live_key_counts = Counter(
        (
            item["iataCode"],
            norm(item["networkName"]),
            norm(item["terminalName"]),
            norm_dep(item["departureTypeDesc"]),
            norm(item["securityTypeName"]),
        )
        for item in live
    )

    cached_details: dict[str, dict[str, object]] = {}
    need_detail: list[str] = []
    for item in live:
        key = (
            item["iataCode"],
            norm(item["networkName"]),
            norm(item["terminalName"]),
            norm_dep(item["departureTypeDesc"]),
            norm(item["securityTypeName"]),
        )
        matches = local_detail_map.get(key, [])
        if (
            not refresh_details
            and live_key_counts[key] == 1
            and len(matches) == 1
            and matches[0].get("_hasDetail")
        ):
            cached_details[item["networkCode"]] = matches[0]
        else:
            need_detail.append(item["networkCode"])

    fetched_details: dict[str, dict[str, object]] = {}
    if need_detail:
        print(f"Fetching detail info for {len(need_detail)} lounges...", flush=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as executor:
            futures = [
                executor.submit(fetch_detail_info, code, category_type, pro_code, tenant_code)
                for code in need_detail
            ]
            for done_count, future in enumerate(concurrent.futures.as_completed(futures), 1):
                net_code, detail = future.result()
                fetched_details[net_code] = detail
                if done_count % 200 == 0 or done_count == len(need_detail):
                    print(f"Detail progress: {done_count}/{len(need_detail)}", flush=True)

    records: list[dict[str, object]] = []
    seen_ids: set[str] = set()
    for idx, item in enumerate(live, start=1):
        code = item["iataCode"]
        if not re.fullmatch(r"[A-Za-z0-9]{3}", code):
            raise ValueError(f"Record #{idx} has invalid IATA airport code: {code!r}")

        city = item["city"]
        if code in geo_by_code:
            continent, country = geo_by_code[code]
        elif city in SPECIAL_CITY_COUNTRY:
            continent, country = SPECIAL_CITY_COUNTRY[city]
        else:
            country = item["country"]
            continent = continent_by_country.get(country, "")
            if not continent:
                raise ValueError(
                    f"Unknown continent for new airport {code} ({country} / {city}); "
                    "add country mapping to FALLBACK_CONTINENT_BY_COUNTRY"
                )

        detail = cached_details.get(item["networkCode"]) or fetched_details.get(
            item["networkCode"], {}
        )
        directions = str(detail.get("directions") or "")
        business_hours = str(detail.get("businessHours") or "")
        boarding_gate = str(detail.get("boardingGate") or "")
        children_policy = str(detail.get("childrenPolicy") or "")
        service_note = str(detail.get("serviceNote") or "")
        facilities = [str(f) for f in (detail.get("facilities") or []) if str(f)]

        values = [
            continent,
            country,
            city,
            item["stationName"],
            code,
            item["networkName"],
            item["terminalName"],
            item["departureTypeDesc"],
            item["securityTypeName"],
            directions,
        ]
        if any(not v for v in values[:9]):
            missing = [FIELDS[i] for i in range(9) if not values[i]]
            raise ValueError(f"Record {code}/{item['networkCode']} missing fields: {missing}")

        # 保持 id 仅由核心 10 字段计算，确保扩展营业时间等字段时不破坏用户的本地收藏
        digest = hashlib.sha256("\x1f".join(values).encode("utf-8")).hexdigest()
        rec_id = digest[:12]
        if rec_id in seen_ids:
            digest = hashlib.sha256(
                ("\x1f".join(values) + "\x1f" + item["networkCode"]).encode("utf-8")
            ).hexdigest()
            rec_id = digest[:12]
        seen_ids.add(rec_id)

        record: dict[str, object] = dict(zip(FIELDS, values))
        record["businessHours"] = business_hours
        record["boardingGate"] = boarding_gate
        record["childrenPolicy"] = children_policy
        record["serviceNote"] = service_note
        record["facilities"] = facilities
        record["id"] = rec_id
        extra_search = " ".join(
            part for part in [business_hours, boarding_gate, " ".join(facilities)] if part
        )
        record["searchText"] = " ".join(values + ([extra_search] if extra_search else [])).lower()
        records.append(record)

    if len(records) < MIN_RECORDS:
        raise ValueError(f"Only {len(records)} records found (< {MIN_RECORDS}); refusing to publish")

    records.sort(
        key=lambda r: (
            r["continent"],
            r["country"],
            r["city"],
            r["code"],
            r["terminal"],
            r["name"],
            r["id"],
        )
    )
    return records


def format_diff_markdown(
    old_records: list[dict],
    new_records: list[dict],
    source_page: str,
) -> str:
    old_by_code: dict[str, list[dict]] = defaultdict(list)
    new_by_code: dict[str, list[dict]] = defaultdict(list)
    for r in old_records:
        old_by_code[r["code"].upper()].append(r)
    for r in new_records:
        new_by_code[r["code"].upper()].append(r)

    added_codes = sorted(set(new_by_code) - set(old_by_code))
    removed_codes = sorted(set(old_by_code) - set(new_by_code))

    added_lounges: list[dict] = []
    removed_lounges: list[dict] = []
    modified_lounges: list[tuple[dict, dict, dict[str, tuple[str, str]]]] = []

    for code in sorted(set(old_by_code) | set(new_by_code)):
        o_list = old_by_code.get(code, [])
        n_list = new_by_code.get(code, [])
        o_used = [False] * len(o_list)
        n_used = [False] * len(n_list)

        # Pass 1: exact (name, terminal) match
        for i, o in enumerate(o_list):
            for j, n in enumerate(n_list):
                if n_used[j]:
                    continue
                if norm(o["name"]) == norm(n["name"]) and norm(o["terminal"]) == norm(n["terminal"]):
                    o_used[i] = n_used[j] = True
                    diffs: dict[str, tuple[str, str]] = {}
                    if norm_dep(o["departureType"]) != norm_dep(n["departureType"]):
                        diffs["出发类型"] = (o["departureType"], n["departureType"])
                    if norm(o["securityType"]) != norm(n["securityType"]):
                        diffs["安检类型"] = (o["securityType"], n["securityType"])
                    if diffs:
                        modified_lounges.append((o, n, diffs))
                    break

        # Pass 2: same name, terminal changed
        for i, o in enumerate(o_list):
            if o_used[i]:
                continue
            for j, n in enumerate(n_list):
                if n_used[j]:
                    continue
                if norm(o["name"]) == norm(n["name"]):
                    o_used[i] = n_used[j] = True
                    diffs = {"航站楼": (o["terminal"], n["terminal"])}
                    if norm_dep(o["departureType"]) != norm_dep(n["departureType"]):
                        diffs["出发类型"] = (o["departureType"], n["departureType"])
                    if norm(o["securityType"]) != norm(n["securityType"]):
                        diffs["安检类型"] = (o["securityType"], n["securityType"])
                    modified_lounges.append((o, n, diffs))
                    break

        for i, o in enumerate(o_list):
            if not o_used[i]:
                removed_lounges.append(o)
        for j, n in enumerate(n_list):
            if not n_used[j]:
                added_lounges.append(n)

    # Identify same-airport added+removed pairs (likely renames or "暂时关闭" tags)
    added_by_code: dict[str, list[dict]] = defaultdict(list)
    removed_by_code: dict[str, list[dict]] = defaultdict(list)
    for item in added_lounges:
        added_by_code[item["code"]].append(item)
    for item in removed_lounges:
        removed_by_code[item["code"]].append(item)

    renamed_codes = sorted(set(added_by_code) & set(removed_by_code))
    pure_added = [x for x in added_lounges if x["code"] not in renamed_codes]
    pure_removed = [x for x in removed_lounges if x["code"] not in renamed_codes]

    def count_closed(rows: list[dict]) -> int:
        return sum(1 for r in rows if any(k in r["name"] for k in ("暂时关闭", "暂停", "关闭")))

    delta = len(new_records) - len(old_records)
    delta_str = f"+{delta}" if delta > 0 else str(delta)
    airport_delta = len(new_by_code) - len(old_by_code)
    airport_delta_str = f"+{airport_delta}" if airport_delta > 0 else str(airport_delta)

    lines = [
        "## 农行境外贵宾厅数据周度同步报告",
        "",
        f"- **数据源**：[龙腾权益网点页]({source_page})",
        f"- **同步时间（UTC）**：`{datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')}Z`",
        "",
        "### 总体变化",
        "",
        "| 指标 | 更新前 | 更新后 | 变化 |",
        "| --- | ---: | ---: | ---: |",
        f"| 贵宾厅总数 | {len(old_records)} | {len(new_records)} | {delta_str} |",
        f"| 覆盖机场数 | {len(old_by_code)} | {len(new_by_code)} | {airport_delta_str} |",
        f"| 标注“暂时关闭/暂停” | {count_closed(old_records)} | {count_closed(new_records)} | {count_closed(new_records) - count_closed(old_records):+d} |",
        "",
    ]

    if added_codes:
        lines.append(f"### 新增机场（{len(added_codes)}）")
        lines.append("")
        for c in added_codes:
            items = new_by_code[c]
            lines.append(
                f"- **`{c}`** {items[0]['country']} · {items[0]['city']} · {items[0]['airport']}（{len(items)} 厅）"
            )
        lines.append("")

    if removed_codes:
        lines.append(f"### 下线机场（{len(removed_codes)}）")
        lines.append("")
        for c in removed_codes:
            items = old_by_code[c]
            lines.append(
                f"- **`{c}`** {items[0]['country']} · {items[0]['city']} · {items[0]['airport']}（原 {len(items)} 厅）"
            )
        lines.append("")

    def append_lounge_list(title: str, items: list[dict], prefix: str, limit: int = 80) -> None:
        if not items:
            return
        lines.append(f"### {title}（{len(items)}）")
        lines.append("")
        for item in items[:limit]:
            lines.append(
                f"- {prefix} **`{item['code']}`** {item['country']} · {item['airport']} — "
                f"{item['name']}（{item['terminal']}）"
            )
        if len(items) > limit:
            lines.append(f"- *…其余 {len(items) - limit} 条已省略，请查看 git diff*")
        lines.append("")

    append_lounge_list("新增贵宾厅", pure_added, "+")
    append_lounge_list("下线贵宾厅", pure_removed, "-")

    if renamed_codes:
        lines.append(f"### 同机场更名 / 状态标注变化（涉及 {len(renamed_codes)} 座机场）")
        lines.append("")
        for c in renamed_codes[:40]:
            sample = new_by_code[c][0]
            lines.append(f"- **`{c}`** {sample['country']} · {sample['airport']}")
            for r in removed_by_code[c]:
                lines.append(f"  - 旧：`{r['name']}`（{r['terminal']}）")
            for a in added_by_code[c]:
                lines.append(f"  - 新：`{a['name']}`（{a['terminal']}）")
        if len(renamed_codes) > 40:
            lines.append(f"- *…其余 {len(renamed_codes) - 40} 座机场已省略*")
        lines.append("")

    if modified_lounges:
        lines.append(f"### 属性字段变更（{len(modified_lounges)}）")
        lines.append("")
        for o, _, diffs in modified_lounges[:50]:
            desc = "；".join(f"{k}：`{v[0]}` → `{v[1]}`" for k, v in diffs.items())
            lines.append(f"- **`{o['code']}`** {o['airport']} · {o['name']} — {desc}")
        if len(modified_lounges) > 50:
            lines.append(f"- *…其余 {len(modified_lounges) - 50} 条已省略*")
        lines.append("")

    if not (added_codes or removed_codes or pure_added or pure_removed or renamed_codes or modified_lounges):
        lines.append("本次更新仅涉及位置指引（`directions`）或顺序/格式微调，无贵宾厅增删或属性变更。")
        lines.append("")

    return "\n".join(lines).strip() + "\n"


def atomic_write(path: Path, payload: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as tmp:
        tmp.write(payload)
        temporary = Path(tmp.name)
    temporary.replace(path)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Update public/lounges.json from DragonPass H5 API."
    )
    parser.add_argument("--category-type", default=DEFAULT_CATEGORY_TYPE)
    parser.add_argument("--pro-code", default=DEFAULT_PRO_CODE)
    parser.add_argument("--tenant-code", default=DEFAULT_TENANT_CODE)
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--max-drop-ratio", type=float, default=DEFAULT_MAX_DROP_RATIO)
    parser.add_argument("--allow-large-drop", action="store_true")
    parser.add_argument(
        "--refresh-details",
        action="store_true",
        help="Re-fetch /network/detail for all lounges instead of reusing cached detail fields",
    )
    parser.add_argument("--check", action="store_true", help="Exit 2 if updates are available")
    parser.add_argument("--diff-out", type=Path, help="Write Markdown diff report to this path")
    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    data_path = root / "public/lounges.json"
    metadata_path = root / "public/lounges.meta.json"
    source_page = (
        "https://h5-quanyi.dragonpass.com.cn/#/verification/station"
        f"?categoryType={args.category_type}&proCode={args.pro_code}&tenantCode={args.tenant_code}"
    )

    existing: list[dict] = (
        json.loads(data_path.read_text(encoding="utf-8")) if data_path.exists() else []
    )

    stations = fetch_stations(args.category_type, args.pro_code, args.tenant_code)
    live_records: list[dict] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as executor:
        futures = [
            executor.submit(
                fetch_station_networks, st, args.category_type, args.pro_code, args.tenant_code
            )
            for st in stations
        ]
        for future in concurrent.futures.as_completed(futures):
            live_records.extend(future.result())

    records = build_records(
        live_records,
        existing,
        args.category_type,
        args.pro_code,
        args.tenant_code,
        args.workers,
        refresh_details=args.refresh_details,
    )

    if existing and not args.allow_large_drop:
        drop_ratio = (len(existing) - len(records)) / len(existing)
        if drop_ratio > args.max_drop_ratio:
            raise ValueError(
                f"Record count dropped by {drop_ratio:.1%} ({len(existing)} -> {len(records)}), "
                f"exceeding safety threshold {args.max_drop_ratio:.0%}. "
                "Re-run with --allow-large-drop if this drop is expected."
            )

    payload = json.dumps(records, ensure_ascii=False, separators=(",", ":")) + "\n"
    digest = hashlib.sha256(payload.encode("utf-8")).hexdigest()

    if data_path.exists() and data_path.read_text(encoding="utf-8") == payload:
        print(f"No data change: {len(records)} lounges across {len(stations)} airports; sha256={digest}")
        return 0

    diff_md = format_diff_markdown(existing, records, source_page)
    if args.diff_out:
        atomic_write(args.diff_out, diff_md)

    if args.check:
        print(
            f"Update available: {len(existing)} -> {len(records)} lounges "
            f"({len(stations)} airports); sha256={digest}"
        )
        return 2

    metadata = {
        "sourcePage": source_page,
        "sourceApi": STATIONS_URL,
        "records": len(records),
        "sha256": digest,
        "updatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
    }
    atomic_write(data_path, payload)
    atomic_write(metadata_path, json.dumps(metadata, ensure_ascii=False, indent=2) + "\n")
    print(
        f"Updated {data_path.relative_to(root)} with {len(records)} lounges "
        f"({len(stations)} airports); sha256={digest}"
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Update aborted: {error}", file=sys.stderr)
        raise SystemExit(1)
