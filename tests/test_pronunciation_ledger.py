"""발음 원장(config/pronunciation.json)과 빠진 발음 점검(pipeline/narration/ledger.py). 표준 라이브러리만 쓴다.

2026-12-26 사용자: "발음의 경우애는 무조건 원장에 다 기록해둬".
"""

import copy
import json
import tempfile
import unittest
from pathlib import Path

from pipeline.narration import ledger
from pipeline.narration.pronounce import RulebookError, apply_decimal, apply_rulebook, check_rulebook

DATA = ledger.load()


class LedgerShape(unittest.TestCase):
    def test_shape(self):
        self.assertEqual(ledger.check_shape(DATA), [])
        check_rulebook(DATA)

    def test_yk_corrections_are_recorded(self):
        heard = {r["write"]: r["say"] for r in [*DATA["words"], *DATA["recorded"]] if r["evidence"] == "heard"}
        self.assertEqual(heard["상대성"], "상대썽")
        self.assertEqual(heard["아인슈타인의 식 E=mc²"], "아인슈타인의 식, 이 는, 엠씨제곱")
        self.assertEqual(DATA["decimal_point"]["say"], "쩜")

    def test_table_lists_every_entry(self):
        t = ledger.table(DATA)
        for e in [*DATA["words"], *DATA["recorded"]]:
            self.assertIn(e["say"].replace("*", "\*"), t)

    def test_bad_shapes(self):
        d = copy.deepcopy(DATA)
        d["recorded"].append({"write": "가", "say": "나", "kind": "x", "evidence": "들음"})
        d["recorded"].append({"write": "가"})
        self.assertEqual(len(ledger.check_shape(d)), 2)


class Missing(unittest.TestCase):
    def miss(self, text, tts):
        return ledger.missing(text, tts, DATA)

    def test_known(self):
        for text, tts in [
            ("결정이 자랄 수 있습니다.", "결쩡이 자랄 쑤 있습니다."),
            ("아인슈타인의 식 E=mc²의 뜻입니다.", "아인슈타인의 식, 이 는, 엠씨제곱의 뜻입니다."),
            ("GPU 1만 6천 개로 2.45 GHz를", "지피유 만육천개로 이 쩜 사오 기가헤르츠를"),
            ("1984년 6월에 32개", "천구백팔씹사년 유월에 서른두개"),
            ("그대로 읽습니다.", None),
        ]:
            self.assertEqual(self.miss(text, tts), [], text)

    def test_reports_what_is_missing(self):
        self.assertEqual(self.miss("발전소의 결정은 큽니다.", "발쩐소의 결쩡은 큽니다."), [("발전소의", "발쩐소의")])
        self.assertEqual(self.miss("물이 볼 수 있는 갈등", "물이 볼 쑤 있는 갈뜽"), [("갈등", "갈뜽")])
        self.assertEqual(self.miss("NMR로 봅니다.", "엔엠알로 봅니다."), [("NMR로", "엔엠알로")])
        self.assertEqual(self.miss("3개입니다.", "네개입니다."), [("3개입니다", "네개입니다")])   # 숫자가 틀린 것도 걸린다

    def test_tense_after_rieul_only(self):
        self.assertEqual(self.miss("한 수 위", "한 쑤 위"), [("수", "쑤")])

    def test_add_then_known(self):
        d = copy.deepcopy(DATA)
        self.assertEqual(ledger.add_missing(d, [("x", "s01", "갈등", "갈뜽"), ("x", "s02", "갈등", "갈뜽")], "2026-12-26"), 1)
        self.assertEqual(d["recorded"][-1]["evidence"], "used")
        self.assertEqual(ledger.missing("갈등이", "갈뜽이", d), [])
        self.assertEqual(ledger.check_shape(d), [])

    def test_report_never_fails_unless_strict(self):
        with tempfile.TemporaryDirectory() as t:
            p = Path(t) / "script.json"
            p.write_text(json.dumps({"sentences": [{"id": "s01", "text": "갈등", "tts": "갈뜽"}]}), encoding="utf-8")
            self.assertEqual(ledger.main(["--script", str(p)]), 0)              # 밤 자동 제작·CI 는 알림만
            self.assertEqual(ledger.main(["--script", str(p), "--strict"]), 1)


class AutoApply(unittest.TestCase):
    def test_exceptions_keep_plain_sound(self):
        for s in ("이발사가 웃습니다", "연결정보를 봅니다", "회사건물 앞", "폭발사고 현장", "일시점검 중"):
            self.assertEqual(apply_rulebook(s), (s, []), s)
        self.assertEqual(apply_rulebook("로켓 발사 조건")[0], "로켓 발싸 조껀")

    def test_except_must_contain_the_word(self):
        with self.assertRaises(RulebookError):
            check_rulebook({"words": [{"write": "발사", "say": "발싸", "except": ["미용사"]}]})

    def test_decimal_inside_a_respelled_number(self):
        self.assertEqual(apply_decimal("273.15도", "이백칠씹삼 점 일오도")[0], "이백칠씹삼 쩜 일오도")
        tts = apply_decimal("273.15도", "이백칠십삼 점 일오도")[0]
        self.assertEqual(apply_rulebook(tts)[0], "이백칠씹삼 쩜 일오도")


if __name__ == "__main__":
    unittest.main()
