"""同步器的离线回归测试：不访问上游、不修改实际快照。"""

import contextlib
import hashlib
import importlib.util
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "lounge_sync", Path(__file__).with_name("update-lounges.py")
)
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)


def live(code="PEK", country="中国", city="北京", network="n1"):
    return dict(
        iataCode=code,
        country=country,
        city=city,
        stationName=f"{city}机场",
        networkCode=network,
        networkName="测试贵宾厅",
        terminalName="T1",
        departureTypeDesc="国内出发",
        securityTypeName="安检后",
    )


DETAIL = dict(
    directions="安检后左转",
    businessHours="24小时营业",
    boardingGate="A1",
    childrenPolicy="儿童须知",
    serviceNote="服务须知",
    facilities=["WiFi"],
)


class SyncTests(unittest.TestCase):
    def build(self, items, existing=None, scope="domestic", refresh=False):
        with patch.object(sync, "MIN_RECORDS", 1):
            return sync.build_records(
                items, existing or [], "SL", "", "", 8, scope, refresh
            )

    def execute_main(self, existing, source_rows, configs=None):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "public").mkdir()
            data = root / "public/lounges.json"
            meta = root / "public/lounges.meta.json"
            before_data = json.dumps(existing)
            before_meta = '{"unchanged":true}\n'
            data.write_text(before_data)
            meta.write_text(before_meta)
            sources = [
                {**source, "minAirports": 1, "minRecords": 1}
                for source in (configs or sync.SOURCES)
            ]
            with (
                patch.object(sync, "__file__", str(root / "scripts/update-lounges.py")),
                patch.object(sync, "SOURCES", sources),
                patch.object(sync, "fetch_stations", return_value=[{}]),
                patch.object(sync, "fetch_station_networks", return_value=[]),
                patch.object(sync, "build_records", side_effect=source_rows),
                patch.object(sys, "argv", ["update-lounges.py"]),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                try:
                    result = sync.main()
                except Exception:
                    self.assertEqual(data.read_text(), before_data)
                    self.assertEqual(meta.read_text(), before_meta)
                    raise
            return result, json.loads(data.read_text()), json.loads(meta.read_text())

    def test_source_drop_is_not_hidden_by_growth_of_other_source(self):
        old = [
            {
                "id": str(i),
                "scope": "overseas",
                "channels": ["dragonpass"],
                "cards": ["abc-visa"],
            }
            for i in range(4)
        ]
        old.append(
            {
                "id": "domestic",
                "scope": "domestic",
                "channels": ["dragonpass"],
                "cards": [],
            }
        )
        with self.assertRaisesRegex(ValueError, "abc-visa: record count dropped"):
            self.execute_main(
                old, [[dict(old[0])], [dict(old[-1]) for _ in range(100)]]
            )

    def test_upgrade_refuses_losing_a_legacy_fingerprint(self):
        with patch.object(sync, "fetch_detail_info", return_value=("n1", DETAIL)):
            row = self.build([live("HKG", "中国", "香港")], scope="overseas")[0]
            domestic = self.build([live()])[0]
        replacement = {**row, "id": "different-fingerprint"}
        with self.assertRaisesRegex(ValueError, "lose 1 legacy fingerprints"):
            self.execute_main([row], [[replacement], [domestic]])

    def test_merge_entitlements_and_preserve_original_numeric_mapping(self):
        with patch.object(sync, "fetch_detail_info", return_value=("n1", DETAIL)):
            overseas = self.build([live("HKG", "中国", "香港")], scope="overseas")[0]
            domestic = self.build([live()])[0]
        extra = {
            **sync.SOURCES[0],
            "id": "another-card",
            "channel": "yuetu",
            "card": "another-card",
        }
        code, rows, meta = self.execute_main(
            [overseas],
            [[dict(overseas)], [domestic], [dict(overseas)]],
            [*sync.SOURCES, extra],
        )
        self.assertEqual(code, 0)
        self.assertEqual(len(rows), 2)
        result = next(row for row in rows if row["scope"] == "overseas")
        self.assertEqual(result["id"], overseas["id"])
        self.assertEqual(result["legacyId"], 1)
        self.assertEqual(result["channels"], ["dragonpass", "yuetu"])
        self.assertEqual(result["cards"], ["abc-visa", "another-card"])
        self.assertEqual(len(meta["sources"]), 3)
        self.assertEqual(meta["records"], 2)

    def test_mainland_geography_core_fingerprint_and_deduplication(self):
        with patch.object(sync, "fetch_detail_info", return_value=("n1", DETAIL)):
            rows = self.build([live(), live()])
        self.assertEqual(len(rows), 1)
        row = rows[0]
        self.assertEqual((row["continent"], row["country"]), ("亚洲", "中国"))
        digest = hashlib.sha256(
            "\x1f".join(row[k] for k in sync.FIELDS).encode()
        ).hexdigest()[:12]
        self.assertEqual(row["id"], digest)

    def test_cache_reused_but_missing_detail_refetched(self):
        with patch.object(
            sync, "fetch_detail_info", return_value=("n1", DETAIL)
        ) as fetch:
            rows = self.build([live()])
            self.assertEqual(fetch.call_count, 1)
            self.assertEqual(self.build([live()], rows), rows)
            self.assertEqual(fetch.call_count, 1)
            rows[0].pop("facilities")
            self.build([live()], rows)
            self.assertEqual(fetch.call_count, 2)

    def test_hong_kong_is_overseas(self):
        with patch.object(sync, "fetch_detail_info", return_value=("n1", DETAIL)):
            row = self.build([live("HKG", "中国", "香港")], scope="overseas")[0]
            self.assertEqual((row["continent"], row["country"]), ("亚洲", "中国-香港"))
            with self.assertRaisesRegex(ValueError, "Non-mainland"):
                self.build([live("HKG", "中国", "香港")])

    def test_failed_detail_aborts_instead_of_creating_partial_fingerprint(self):
        with patch.object(sync, "post_json", side_effect=RuntimeError("rate limited")):
            with self.assertRaisesRegex(RuntimeError, "rate limited"):
                self.build([live()])
        with patch.object(sync, "post_json", return_value={}):
            with self.assertRaisesRegex(ValueError, "missing lounge"):
                sync.fetch_detail_info("n1", "SL", "", "")

    def test_each_source_uses_its_own_station_list(self):
        with patch.object(
            sync,
            "post_json",
            return_value={"domesticList": [live()], "abroadList": [live("HKG")]},
        ) as post:
            self.assertEqual(
                sync.fetch_stations("SL", "", "", ["domesticList"])[0]["iataCode"],
                "PEK",
            )
            self.assertEqual(post.call_args.args[1]["tenantCode"], "")
            self.assertEqual(
                sync.fetch_stations("SL", "visa", "1184", ["abroadList"])[0][
                    "iataCode"
                ],
                "HKG",
            )

    def test_source_failure_does_not_overwrite_either_snapshot(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "public").mkdir()
            data = root / "public/lounges.json"
            meta = root / "public/lounges.meta.json"
            data.write_text("[]\n")
            meta.write_text('{"unchanged":true}\n')
            sources = [{**s, "minAirports": 1, "minRecords": 1} for s in sync.SOURCES]
            with (
                patch.object(sync, "__file__", str(root / "scripts/update-lounges.py")),
                patch.object(sync, "SOURCES", sources),
                patch.object(sync, "MIN_RECORDS", 1),
                patch.object(
                    sync,
                    "fetch_stations",
                    side_effect=[[{}], RuntimeError("domestic unavailable")],
                ),
                patch.object(
                    sync,
                    "fetch_station_networks",
                    return_value=[live("HKG", "中国", "香港")],
                ),
                patch.object(sync, "fetch_detail_info", return_value=("n1", DETAIL)),
                patch.object(sys, "argv", ["update-lounges.py"]),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                with self.assertRaisesRegex(RuntimeError, "domestic unavailable"):
                    sync.main()
            self.assertEqual(data.read_text(), "[]\n")
            self.assertEqual(json.loads(meta.read_text()), {"unchanged": True})

    def test_all_legacy_rows_rebuild_without_network_or_fingerprint_changes(self):
        old = json.loads(
            (Path(__file__).parents[1] / "public/lounges.json").read_text()
        )
        old = [row for row in old if row.get("scope", "overseas") == "overseas"]
        items = [
            dict(
                iataCode=r["code"],
                country=r["country"],
                city=r["city"],
                stationName=r["airport"],
                networkCode=r["id"],
                networkName=r["name"],
                terminalName=r["terminal"],
                departureTypeDesc=r["departureType"],
                securityTypeName=r["securityType"],
            )
            for r in old
        ]
        with patch.object(
            sync,
            "fetch_detail_info",
            side_effect=AssertionError("cache was not reused"),
        ):
            rebuilt = self.build(items, old, scope="overseas")
        self.assertEqual({r["id"] for r in rebuilt}, {r["id"] for r in old})


if __name__ == "__main__":
    unittest.main()
