"""맨 끝의 감성적인 마무리 — 2026-12-31 사용자: "마지막 문구를 감성적인 문구를 넣는 규칙을 만들자".
억지스러우면 빼도 되므로, 감성 문장이 없다고 대본 점검이 막으면 안 된다.
실행: python -m unittest tests.test_closing_rule -v"""

from __future__ import annotations

import json
import unittest
from pathlib import Path

from pipeline.narration import script_schema as ss

ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = ROOT / "episodes" / "_template" / "script.json"


class ClosingRuleTest(unittest.TestCase):
    def test_template_ends_with_the_warm_line_after_the_conclusion(self) -> None:
        sc = ss.load_script(TEMPLATE)
        conclusion, warm = sc.sentences[-2:]
        self.assertEqual((conclusion.scene, warm.scene), ("close", "close"))
        self.assertGreaterEqual(sc.gap_of(conclusion), 1.2)
        for s in (conclusion, warm):                     # 마지막 문장도 본문과 같은 합니다체
            self.assertTrue(s.text.endswith("니다."), s.text)

    def test_script_without_the_warm_line_is_not_blocked(self) -> None:
        d = json.loads(TEMPLATE.read_text(encoding="utf-8"))
        d["sentences"] = d["sentences"][:-1]
        sc = ss.validate_script(d)
        self.assertEqual(ss.script_opener_problems(sc), [])


if __name__ == "__main__":
    unittest.main()
