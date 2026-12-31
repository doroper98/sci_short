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
    def test_template_ends_with_the_soft_line_after_the_conclusion(self) -> None:
        sc = ss.load_script(TEMPLATE)
        self.assertEqual([s.tone for s in sc.sentences[-3:]], [None, "soft", "soft"])
        self.assertEqual({s.scene for s in sc.sentences[-3:]}, {"close"})
        self.assertTrue(sc.sentences[-3].text.endswith("니다."))
        self.assertTrue(sc.sentences[-1].text.endswith("까요?"))      # 마지막은 부드러운 물음이 기본

    def test_script_without_the_soft_line_is_not_blocked(self) -> None:
        d = json.loads(TEMPLATE.read_text(encoding="utf-8"))
        d["sentences"] = d["sentences"][:-2]
        sc = ss.validate_script(d)
        self.assertEqual(ss.script_opener_problems(sc), [])

    def test_soft_is_only_for_the_last_one_or_two_sentences(self) -> None:
        d = json.loads(TEMPLATE.read_text(encoding="utf-8"))
        for k in (0, -4):                                             # 본문이나, 끝에 이어지지 않은 자리
            bad = json.loads(json.dumps(d))
            bad["sentences"][k]["tone"] = "soft"
            with self.assertRaises(ss.ScriptError):
                ss.validate_script(bad)
        d["sentences"][-1]["tone"] = "whisper"
        with self.assertRaises(ss.ScriptError):
            ss.validate_script(d)


if __name__ == "__main__":
    unittest.main()
