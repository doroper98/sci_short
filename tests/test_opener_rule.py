"""영상 시작에 '오늘은'을 쓰지 않는다 — 2026-11-17 사용자: "영상 시작할때 \"오늘은\"을 빼자. 규칙에 넣어".
대본 점검(pipeline/narration/script_schema.opener_problems), 합성 전 차단(narrate.py), 완성본 검사(pipeline/validate.py opener_row).
실행: python -m unittest discover -s tests -v"""

from __future__ import annotations

import json
import unittest
from pathlib import Path

from pipeline import validate as va
from pipeline.narration import script_schema as ss

ROOT = Path(__file__).resolve().parents[1]


class OpenerProblemsTest(unittest.TestCase):
    def test_banned(self) -> None:
        for t in ("오늘은 빛의 파장에 대해 알아볼까요?", "  오늘은 왜 그럴까요?", "오늘 알아볼 것은 무엇일까요?",
                  "“오늘은 바다 이야기입니다.”", "바다는 오늘은 왜 짤까요?"):
            self.assertTrue(ss.opener_problems(t), t)

    def test_allowed(self) -> None:
        for t in ("쓰나미는 어떻게 생기고, 어떻게 바다를 건널까요?", "기상 레이더는 비구름을 어떻게 볼까요?",
                  "오늘날 우리는 왜 전기를 많이 쓸까요?", ""):
            self.assertEqual(ss.opener_problems(t), [], t)

    def test_tts_is_checked_too(self) -> None:
        self.assertTrue(ss.opener_problems("GPT는 어떻게 답할까요?", "오늘은 지피티가 어떻게 답할까요?"))

    def test_script_opener_problems_looks_at_first_sentence_only(self) -> None:
        sc = ss.validate_script({"title": "t", "language": "ko", "sentences": [
            {"id": "s01", "scene": "hook", "text": "밀물은 왜 하루 두 번 올까요?"},
            {"id": "s02", "scene": "hook", "text": "오늘은 바닷물이 두 번 오릅니다."}]})
        self.assertEqual(ss.script_opener_problems(sc), [])
        sc2 = ss.validate_script({"title": "t", "language": "ko", "sentences": [
            {"id": "s01", "scene": "hook", "text": "오늘은 밀물과 썰물에 대해 알아볼까요?"}]})
        self.assertTrue(ss.script_opener_problems(sc2))

    def test_old_scripts_still_load(self) -> None:
        """형식 검증은 그대로라 옛 대본을 읽을 수는 있다(recaption 등). 막는 것은 합성과 완성본 검사다."""
        sc = ss.load_script(ROOT / "episodes" / "tides" / "script.json")
        self.assertTrue(ss.script_opener_problems(sc))


class ValidateOpenerRowTest(unittest.TestCase):
    def test_rows(self) -> None:
        self.assertEqual(va.opener_row({"sentences": [{"text": "오늘은 X에 대해 알아볼까요?"}]})[1], "FAIL")
        self.assertEqual(va.opener_row({"sentences": [{"text": "X는 왜 그럴까요?", "tts": "엑스는 왜 그럴까요?"}]})[1], "PASS")
        self.assertEqual(va.opener_row({"sentences": []})[1], "WARN")
        self.assertEqual(va.opener_row(None)[1], "WARN")

    def test_new_format_finals_pass(self) -> None:
        for d in ("58-tsunami", "64-weather-radar"):
            tl = json.loads((ROOT / "finals" / d / "timeline.json").read_text(encoding="utf-8"))
            self.assertEqual(va.opener_row(tl)[1], "PASS", d)


GOOD = [{"id": "s01", "scene": "hook", "text": "총알보다 수백 배 빠른 원자가, 칩에 박히면 바로 멈춥니다."},
        {"id": "s02", "scene": "hook", "text": "혹시 이온 주입은, 멈출 깊이까지 정할 수 있을까요?"}]


def _script(sents: list[dict], **top) -> ss.Script:
    return ss.validate_script({"title": "t", "language": "ko", "sentences": sents, **top})


class FamiliarOpenerTest(unittest.TestCase):
    """2026-12-26 사용자: "불친절한걸 좀 친절한 질문으로 시작해도 좋을듯" — 아는 것에 빗댄 사실(평서문) → 짧은 물음. "opener": "familiar" 인 대본만 본다."""

    def test_familiar_then_question_passes(self) -> None:
        self.assertEqual(ss.script_opener_problems(_script(GOOD, opener="familiar")), [])

    def test_question_first_is_refused_only_when_marked(self) -> None:
        old = [GOOD[1], {"id": "s03", "scene": "hook", "text": "이온은 전기를 띤 원자입니다."}]
        self.assertEqual(ss.script_opener_problems(_script(old)), [])                      # 표시 없는 옛 대본은 그대로
        self.assertEqual(len(ss.script_opener_problems(_script(old, opener="familiar"))), 2)

    def test_other_shapes_refused(self) -> None:
        self.assertTrue(ss.script_opener_problems(_script(GOOD[:1], opener="familiar")))   # 물음이 없음
        split = [GOOD[0], {**GOOD[1], "scene": "origin"}]
        self.assertTrue(ss.script_opener_problems(_script(split, opener="familiar")))
        today = [GOOD[0], {**GOOD[1], "text": "그럼 오늘은 무엇을 알아볼까요?"}]
        self.assertTrue(any("둘째 문장" in p for p in ss.script_opener_problems(_script(today, opener="familiar"))))

    def test_length(self) -> None:
        """합쳐 45음절이 목표(넘으면 WARN), 50음절을 넘으면 막는다. 발음 텍스트(tts)로 센다."""
        self.assertEqual(ss.opener_syllables([("hook", x["text"], None) for x in GOOD]), 43)
        self.assertEqual(ss.opener_syllables([("hook", "11년", "십일년"), ("hook", "왜?", None)]), 4)
        mid = [GOOD[0], {**GOOD[1], "text": "혹시 이온 주입은, 멈출 깊이까지 마음대로 정할 수 있을까요?"}]                 # 47
        self.assertEqual(ss.script_opener_problems(_script(mid, opener="familiar")), [])
        self.assertEqual(va.familiar_row({"opener": "familiar", "sentences": mid})[1], "WARN")
        long = [GOOD[0], {**GOOD[1], "text": "혹시 이온 주입은, 원자가 멈출 깊이까지 우리 마음대로 정할 수 있을까요?"}]
        self.assertTrue(any("음절" in p for p in ss.script_opener_problems(_script(long, opener="familiar"))))
        self.assertEqual(va.familiar_row({"opener": "familiar", "sentences": long})[1], "FAIL")

    def test_unknown_opener_value_is_a_script_error(self) -> None:
        with self.assertRaises(ss.ScriptError):
            _script(GOOD, opener="question")

    def test_validate_row(self) -> None:
        self.assertIsNone(va.familiar_row({"sentences": GOOD}))
        self.assertIsNone(va.familiar_row(None))
        self.assertEqual(va.familiar_row({"opener": "familiar", "sentences": GOOD})[1], "PASS")
        self.assertEqual(va.familiar_row({"opener": "familiar", "sentences": GOOD[::-1]})[1], "FAIL")

    def test_template_starts_the_new_way(self) -> None:
        sc = ss.load_script(ROOT / "episodes" / "_template" / "script.json")
        self.assertEqual((sc.opener, sc.lead_sec), ("familiar", 0.2))
        self.assertEqual(ss.script_opener_problems(sc), [])

    def test_existing_finals_and_scripts_are_untouched(self) -> None:
        """이미 만든 편과 이미 대본이 있는 편(115 금, 116 칼 만들기 포함)은 이 점검을 받지 않는다."""
        for f in sorted((ROOT / "finals").glob("*/timeline.json")):
            tl = json.loads(f.read_text(encoding="utf-8"))
            if tl.get("opener") is None:
                self.assertIsNone(va.familiar_row(tl), f)
        for slug in ("gold-origin", "knife-forging", "spacetime", "proton-mass"):
            self.assertEqual(ss.script_opener_problems(ss.load_script(ROOT / "episodes" / slug / "script.json")), [], slug)


class NarrateRefusesTest(unittest.TestCase):
    def test_narrate_checks_before_synthesis(self) -> None:
        """narrate.py 는 무거운 의존성을 읽으므로 원문으로 확인한다: 대본을 읽은 바로 뒤, 모델 점검·합성 전에 막는다."""
        src = (ROOT / "pipeline" / "narration" / "narrate.py").read_text(encoding="utf-8")
        i_load = src.index("script = load_script(Path(args.script))")
        i_check = src.index("script_opener_problems(script)")
        i_assets = src.index("synth.require_assets(")
        self.assertLess(i_load, i_check)
        self.assertLess(i_check, i_assets)


if __name__ == "__main__":
    unittest.main()
