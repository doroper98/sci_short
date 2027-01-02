"""맨 끝은 과학 결론 — 2027-01-02 사용자: "아니 마지막에 감성적이누멘트는 빼 일반적인 과학 영상에서는 빼야지".
감성 문장("tone": "soft")은 불멍(129)처럼 느낌 자체가 주제인 편만의 예외다. 기능은 남아 있고 맨 끝 한두 문장에만 쓸 수 있다.
실행: python -m unittest tests.test_closing_rule -v"""

from __future__ import annotations

import json
import unittest
from pathlib import Path

from pipeline.narration import script_schema as ss

ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = ROOT / "episodes" / "_template" / "script.json"


class ClosingRuleTest(unittest.TestCase):
    def test_template_ends_with_the_science_conclusion(self) -> None:
        sc = ss.load_script(TEMPLATE)
        self.assertEqual([s.id for s in sc.sentences if s.tone], [])      # 평소 목소리
        self.assertEqual(sc.sentences[-1].scene, "close")
        self.assertTrue(sc.sentences[-1].text.endswith("니다."))           # 물음이 아니라 결론
        self.assertEqual(ss.script_opener_problems(sc), [])

    def test_exception_episode_may_still_use_the_soft_voice_at_the_end(self) -> None:
        d = json.loads(TEMPLATE.read_text(encoding="utf-8"))
        close = {"scene": "close", "tone": "soft"}
        d["sentences"] += [{"id": "s07", "text": "누군가는 말없이 불을 바라보고 있었을 겁니다.", **close},
                           {"id": "s08", "text": "잠시 아무 생각 없이 있어도 괜찮지 않을까요?", **close}]
        sc = ss.validate_script(d)
        self.assertEqual([s.tone for s in sc.sentences[-3:]], [None, "soft", "soft"])

    def test_soft_is_only_for_the_last_one_or_two_sentences(self) -> None:
        d = json.loads(TEMPLATE.read_text(encoding="utf-8"))
        for k in (0, -2):                                             # 본문이나, 끝에 이어지지 않은 자리
            bad = json.loads(json.dumps(d))
            bad["sentences"][k]["tone"] = "soft"
            with self.assertRaises(ss.ScriptError):
                ss.validate_script(bad)
        d["sentences"][-1]["tone"] = "whisper"
        with self.assertRaises(ss.ScriptError):
            ss.validate_script(d)


if __name__ == "__main__":
    unittest.main()
