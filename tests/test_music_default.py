"""새 편의 기본 배경음악(config/music.json)과 출처 자동 문구 시험 — 표준 라이브러리만, ffmpeg 없이 돈다.
2026-12-29 사용자: "응 기본으로 깔아. 출처만 적어도 된데. osint 채널 참고 해바". 실행: python -m unittest discover -s tests -v"""

from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from pipeline import validate as va
from pipeline.audio import music_policy as mp
from publish import instagram as ig
from publish import tiktok as tt
from publish import youtube as yu

ROOT = Path(__file__).resolve().parents[1]
CFG, TRACKS = mp.load_config(), mp.load_tracks()
TRACK = TRACKS[CFG["default"]["id"]]
CREDIT = "'Life in Silico' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au"
UPLOAD_MD = """제목
```text
물음 | 주제어 #과학
```
설명
```text
첫 줄입니다.

사실 출처: 어디

#과학 #쇼츠
```
태그
```text
과학
```
인스타그램(릴스) 설명 (해시태그 5개 이내)
```text
<물음?>

본문이에요.

#과학 #쇼츠
```
"""


def _music(**over) -> dict:
    return {"file": "/x/" + TRACK["file"], "sha1": TRACK["sha1"], "credit": CREDIT, "measured_under_narration_db": -22.5,
            "stretch_db": {"loudest": -22.0, "quietest": -23.4}, **over}


class PlanTest(unittest.TestCase):
    def test_new_episode_gets_default_whatever_was_copied(self) -> None:
        for block in (None, {}, {"note": "x"}, {"enabled": False}, {"enabled": True},
                      {"id": "zabriskie_patriarch", "enabled": False, "under_db": 12, "duck_db": 6}):
            self.assertEqual(mp.plan("brand-new", block, CFG)[0], CFG["default"], block)

    def test_opt_out_needs_a_reason(self) -> None:
        self.assertIsNone(mp.plan("brand-new", {"enabled": False, "reason": "사용자: 이 편은 빼"}, CFG)[0])
        self.assertEqual(mp.plan("brand-new", {"enabled": False, "reason": " "}, CFG)[0], CFG["default"])

    def test_made_before_stays_without_music(self) -> None:
        for block in (None, {"enabled": False}, {"id": "zabriskie_patriarch", "under_db": 12}):
            self.assertIsNone(mp.plan("gravity-time", block, CFG)[0], block)

    def test_every_finished_episode_without_music_is_listed(self) -> None:
        """이미 만든 편이 목록에서 빠지면 다시 만들 때 음악이 들어간다."""
        for p in (ROOT / "finals").glob("[0-9]*/validation.json"):
            v = json.loads(p.read_text(encoding="utf-8"))
            if not v.get("music") and not v.get("music_waiver"):
                self.assertFalse(mp.is_new(yu.parse_dir_name(p.parent)[1], CFG), p.parent.name)


class TrackTest(unittest.TestCase):
    def test_default_track_is_registered_and_in_git(self) -> None:
        self.assertEqual(TRACK["attribution"], CREDIT)
        self.assertEqual(TRACK["license"], "CC BY 4.0")
        f = ROOT / "assets/music" / TRACK["file"]
        self.assertEqual(hashlib.sha1(f.read_bytes()).hexdigest(), TRACK["sha1"])
        if (ROOT / ".git").exists():
            r = subprocess.run(["git", "-C", str(ROOT), "ls-files", "--error-unmatch", str(f)], capture_output=True)
            self.assertEqual(r.returncode, 0, "기본곡이 Git 에 없습니다 — 밤 제작이 찾지 못합니다")

    def test_level_is_in_range(self) -> None:
        lo, hi = CFG["range_db"]
        self.assertTrue(lo < CFG["default"]["under_db"] < hi)
        self.assertEqual(CFG["default"]["duck_db"], 0)


class ResolveTest(unittest.TestCase):
    def _run(self, block: dict | None, slug: str = "brand-new", *, with_file: bool = True, git: bool = False) -> subprocess.CompletedProcess:
        with tempfile.TemporaryDirectory() as d:
            r = Path(d)
            for rel in ("config/music.json", "assets/music/registry.json"):
                (r / rel).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy(ROOT / rel, r / rel)
            mp3 = r / "assets/music" / TRACK["file"]
            shutil.copy(ROOT / "assets/music" / TRACK["file"], mp3)
            if git:
                for c in (["init", "-q"], ["add", "-f", "."], ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "x"]):
                    subprocess.run(["git", "-C", d, *c], check=True, capture_output=True)
            if not with_file:
                mp3.unlink()
            ep = r / "episodes" / slug
            ep.mkdir(parents=True)
            (ep / "sound.json").write_text(json.dumps({"events": [], **({"music": block} if block is not None else {})}))
            return subprocess.run([sys.executable, str(ROOT / "pipeline/audio/resolve_music.py"), str(ep / "sound.json"), "--root", d],
                                  capture_output=True, text=True)

    def test_prints_the_default(self) -> None:
        r = self._run({"enabled": False})
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn(TRACK["file"], r.stdout)
        self.assertIn("MUSIC_UNDER_DB=22.5\nMUSIC_DUCK_DB=0.0\nMUSIC_START=0.55\n", r.stdout)

    def test_no_music_prints_nothing(self) -> None:
        self.assertEqual(self._run({"enabled": False}, "gravity-time").stdout, "")

    def test_missing_file_stops_loudly(self) -> None:
        r = self._run(None, with_file=False)
        self.assertEqual((r.returncode, r.stdout), (3, ""))
        self.assertIn("::error::배경음악", r.stderr)

    def test_missing_file_is_restored_from_git(self) -> None:
        r = self._run(None, with_file=False, git=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn(TRACK["file"], r.stdout)

    def test_too_loud_is_refused(self) -> None:
        self.assertEqual(self._run({"under_db": 12}).returncode, 3)


class ValidateRowTest(unittest.TestCase):
    def _st(self, slug: str, music, waiver=None):
        row = va.music_row(slug, music, waiver, CFG, TRACKS)
        return row and row[1]

    def test_rows(self) -> None:
        self.assertEqual(self._st("brand-new", _music()), "PASS")
        self.assertEqual(self._st("brand-new", None), "FAIL")
        self.assertEqual(self._st("brand-new", None, "사용자: 빼"), "WARN")
        self.assertIsNone(self._st("gravity-time", None))
        self.assertEqual(self._st("brand-new", _music(credit=None)), "FAIL")
        self.assertEqual(self._st("brand-new", _music(credit="Scott Buckley")), "FAIL")
        self.assertEqual(self._st("brand-new", _music(measured_under_narration_db=-12.0)), "FAIL")
        self.assertEqual(self._st("brand-new", _music(stretch_db={"loudest": -18.0, "quietest": -25.0})), "FAIL")


class OpeningTest(unittest.TestCase):
    """2026-12-29 사용자: "영상 시작할때 잠깐은 음악이 들어간다는걸 알 수 있게 하면 좋겠는데?" """

    def test_new_scripts_leave_room_for_the_music(self) -> None:
        for lead, ok in ((0.2, False), (0.9, False), (1.0, True), (1.2, True), (1.5, True), (2.0, False)):
            self.assertEqual(mp.opening_problem("brand-new", None, lead, CFG) is None, ok, lead)
        self.assertIsNone(mp.opening_problem("gravity-time", None, 0.2, CFG))                      # 이미 만든 편
        self.assertIsNone(mp.opening_problem("brand-new", {"enabled": False, "reason": "사용자"}, 0.2, CFG))
        tpl = json.loads((ROOT / "episodes/_template/script.json").read_text(encoding="utf-8"))
        self.assertEqual(tpl["lead_sec"], CFG["opening"]["lead_sec"])

    def test_validate_row(self) -> None:
        op = {"first_word_sec": 1.2, "solo_sec": 0.8, "under_narration_db": -float(CFG["opening"]["under_db"])}
        st = lambda **o: va.opening_row(_music(opening={**op, **o}), CFG)[1]   # noqa: E731
        self.assertEqual(st(), "PASS")
        self.assertEqual(st(first_word_sec=0.2), "FAIL")
        self.assertEqual(st(under_narration_db=-22.0), "FAIL")
        self.assertEqual(va.opening_row(_music(), CFG)[1], "FAIL")
        self.assertIsNone(va.opening_row(None, CFG))


class CreditTest(unittest.TestCase):
    def _episode(self, d: str, music, name: str = "999-brand-new", md: str = UPLOAD_MD, validation: bool = True) -> Path:
        f = Path(d) / name
        f.mkdir()
        (f / "x.mp4").write_bytes(b"\0" * 10)
        (f / "upload.md").write_text(md, encoding="utf-8")
        if validation:
            (f / "validation.json").write_text(json.dumps({"music": music}), encoding="utf-8")
        return f

    def _texts(self, f: Path) -> list[str]:
        ep = yu.load_episode(f)
        cfg = yu.Config(made_for_kids=False)
        text = ep.upload_md.read_text(encoding="utf-8")
        return [yu.build_metadata(ep, cfg).description,
                ig.add_youtube_link(yu.add_music_credit(ig.parse_instagram_caption(text), ep), "Youtube : https://y"),
                yu.add_music_credit(tt.parse_tiktok_caption(text), ep)]

    def test_credit_goes_before_the_hashtags_everywhere(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            yt, cap, tk = self._texts(self._episode(d, _music()))
            self.assertTrue(yt.endswith(f"사실 출처: 어디\n\n음악: {CREDIT}\n\n#과학 #쇼츠"), yt)
            self.assertTrue(cap.endswith(f"음악: {CREDIT}\n\nYoutube : https://y\n\n#과학 #쇼츠"), cap)
            self.assertIn(CREDIT, tk)
            self.assertEqual(ig.validate_caption(cap, ig.IgConfig()), [])

    def test_no_music_no_change(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            for text in self._texts(self._episode(d, None)):
                self.assertNotIn("음악", text)

    def test_credit_written_by_hand_is_not_doubled(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            f = self._episode(d, _music(), md=UPLOAD_MD.replace("사실 출처: 어디", f"배경음악 {CREDIT}"))
            self.assertEqual(self._texts(f)[0].count(CREDIT), 1)

    def test_music_without_credit_blocks_every_upload(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            f = self._episode(d, _music(credit=""))
            with self.assertRaisesRegex(yu.UploadError, "출처 문구가 없습니다"):
                yu.build_metadata(yu.load_episode(f), yu.Config(made_for_kids=False))
            res = ig.process_episode(f, ig.IgConfig(), dry_run=True, morning=set())
            self.assertEqual(res["status"], "error")
            self.assertIn("출처 문구가 없습니다", res["error"])

    def test_folder_without_validation_uses_the_mp4_tag(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            f = self._episode(d, None, validation=False)
            with mock.patch.object(mp, "_mp4_credit", return_value=CREDIT):
                self.assertIn(CREDIT, self._texts(f)[0])

    def test_new_episode_without_music_is_reported(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            f = self._episode(d, None)
            self.assertIn("배경음악이 없습니다", mp.missing_music_note(f, "brand-new"))
            self.assertIsNone(mp.missing_music_note(f, "gravity-time"))

    def test_old_episodes_keep_their_texts(self) -> None:
        """이미 만든 편의 설명·캡션은 한 글자도 바뀌지 않는다."""
        for f in sorted((ROOT / "finals").glob("[0-9]*")):
            v = f / "validation.json"
            if not v.is_file() or json.loads(v.read_text(encoding="utf-8")).get("music"):
                continue
            with mock.patch.object(mp, "_mp4_credit", return_value=None):
                self.assertIsNone(mp.credit_for(f, f / "x.mp4"), f.name)


class TemplateTest(unittest.TestCase):
    def test_template_leaves_music_to_the_config(self) -> None:
        block = json.loads((ROOT / "episodes/_template/sound.json").read_text(encoding="utf-8"))["music"]
        self.assertEqual(mp.plan("brand-new", block, CFG)[0], CFG["default"])

    def test_every_run_sh_asks_the_resolver(self) -> None:
        for p in (ROOT / "episodes").glob("*/run.sh"):
            self.assertTrue(re.search(r"resolve_music\.py", p.read_text(encoding="utf-8")), p)


if __name__ == "__main__":
    unittest.main()
