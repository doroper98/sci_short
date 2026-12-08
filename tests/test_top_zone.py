"""위쪽 화면 영역 시험(2026-12-08 사용자, 인스타 화면 갈무리와 함께: "인스타에 조금전에 올린 별자리 영상을 보면 너무 위로 올라가있어").
렌더가 쓰는 layout.json → validate.py 의 검사 행, 그리고 stage.text() 의 추적기(node 시험을 그대로 돌린다 — node 나
@napi-rs/canvas 가 없으면 건너뛴다). 실행: python -m unittest tests.test_top_zone -v"""

from __future__ import annotations

import re
import shutil
import subprocess
import unittest
from pathlib import Path

from pipeline import validate as va

ROOT = Path(__file__).resolve().parents[1]
RENDER = ROOT / "pipeline" / "render"
HAS_NODE = bool(shutil.which("node")) and (RENDER / "node_modules" / "@napi-rs" / "canvas").is_dir()

CLEAN = {"safe_top": 280, "top_zone_text": []}
HIGH = {"safe_top": 280, "top_zone_text": [
    {"text": "10만 년 뒤에도", "top": 150, "size": 64, "alpha": 1, "frames": 126, "seconds": 4.2, "first_t": 0.0},
    {"text": "실제 별의 자리와 움직임으로 계산", "top": 83, "size": 28, "alpha": 1, "frames": 120, "seconds": 4.0, "first_t": 0.4},
    {"text": "스치는 글", "top": 270, "size": 30, "alpha": 0.4, "frames": 6, "seconds": 0.2, "first_t": 5.0}]}


class TopZoneRowTest(unittest.TestCase):
    def test_clean_layout_passes(self) -> None:
        row, summary = va.top_zone_row(CLEAN, None)
        self.assertEqual((row[0], row[1]), (va.TOP_CHECK, "PASS"))
        self.assertEqual(summary, {"safe_top": 280, "min_sec": va.TOP_TEXT_MIN_SEC, "text": []})

    def test_text_in_zone_fails_and_names_the_highest(self) -> None:
        row, summary = va.top_zone_row(HIGH, None)
        self.assertEqual(row[1], "FAIL")
        self.assertIn("y 83", row[2])
        self.assertIn("--allow-top-text", row[2])
        self.assertEqual([h["text"] for h in summary["text"]], ["10만 년 뒤에도", "실제 별의 자리와 움직임으로 계산"])   # 0.2 s 는 세지 않음

    def test_brief_text_only_passes(self) -> None:
        self.assertEqual(va.top_zone_row({"safe_top": 280, "top_zone_text": HIGH["top_zone_text"][2:]}, None)[0][1], "PASS")

    def test_waiver_turns_fail_into_warn(self) -> None:
        row, _ = va.top_zone_row(HIGH, "별자리 이름표가 하늘 꼭대기의 별에 붙어야 함")
        self.assertEqual(row[1], "WARN")
        self.assertIn("예외: 별자리 이름표", row[2])

    def test_missing_layout_is_warn_not_fail(self) -> None:
        for layout in (None, {}, {"frames": 10}):
            row, summary = va.top_zone_row(layout, None)
            self.assertEqual(row[1], "WARN")
            self.assertIsNone(summary)


class SafeTopConstantTest(unittest.TestCase):
    def test_stage_and_docs_agree(self) -> None:
        src = (RENDER / "stage.mjs").read_text(encoding="utf-8")
        m = re.search(r"SAFE_ZONES = Object\.freeze\(\{top: (\d+),", src)
        self.assertIsNotNone(m)
        self.assertEqual(int(m.group(1)), 280)
        self.assertIn("| `safe.top` | 280 |", (RENDER / "README.md").read_text(encoding="utf-8"))

    def test_template_header_starts_below_the_zone(self) -> None:
        src = (ROOT / "episodes" / "_template" / "scenes.mjs").read_text(encoding="utf-8")
        self.assertIn("y: stage.safe.top + 24", src)


@unittest.skipUnless(HAS_NODE, "node 또는 pipeline/render/node_modules 없음")
class NodeTopZoneTest(unittest.TestCase):
    def test_node_top_zone_suite(self) -> None:
        r = subprocess.run(["node", "--test", "tests/test_top_zone.mjs"], cwd=RENDER, capture_output=True, text=True, timeout=300)
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr[-2000:])


if __name__ == "__main__":
    unittest.main()
