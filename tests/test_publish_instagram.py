"""publish.instagram 단위 시험 — 비밀값·네트워크 없이 돈다(가짜 그래프 API). 실행: python -m unittest discover -s tests -v"""

from __future__ import annotations

import json
import tempfile
import unittest
import urllib.parse
from pathlib import Path
from unittest import mock

from publish import instagram as ig
from publish import youtube as yu

UPLOAD = """# 업로드 정보 — 22. 시험 편 (120.0초)

제목
```text
시험 편 제목 | 부제
```
설명
```text
유튜브 설명입니다.
```
태그
```text
가, 나
```
인스타그램(릴스) 설명 (2026-11-07 추가, 해시태그 5개 이내)
```text
<시험 편 제목>

첫 줄 = 정의
"핵심 명제"

#과학 #물리 #빛 #파장 #과학릴스
```
- 썸네일: 0초 프레임
"""
PROBE_OK = {"width": 1080, "height": 1920, "fps": 30.0, "video_codec": "h264", "audio_codec": "aac",
            "audio_rate": 48000, "audio_channels": 2, "duration_sec": 120.0}
ENV = {"IG_ACCESS_TOKEN": "sekret-tkn-91"}
IGID = "17841400000000001"


def _cfg(**over) -> ig.IgConfig:
    base = dict(ig_user_id=IGID, username="sci_shorts", tries=2, poll_sec=30, wait_sec=120)
    base.update(over)
    return ig.IgConfig(**base)


def _episode(tmp: Path, upload: str = UPLOAD, video: bytes = b"\0" * 2048, meta: dict | None = None,
             name: str = "22-test-episode", slug: str = "test-episode") -> Path:
    d = tmp / name
    d.mkdir(parents=True)
    (d / f"{slug}.mp4").write_bytes(video)
    (d / "upload.md").write_text(upload, encoding="utf-8")
    if meta is not None:
        (d / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    return d


class FakeGraph:
    """계정 확인 → 컨테이너 → rupload → 상태(차례로) → 게시 → 주소. 호출 순서와 본문을 기록한다."""

    def __init__(self, *, username: str = "sci_shorts", ig_id: str = IGID, status: list[str] | None = None,
                 publish: str = "ok", token_error: bool = False) -> None:
        self.calls: list[str] = []
        self.forms: dict[str, dict[str, str]] = {}
        self.headers: dict[str, dict[str, str]] = {}
        self.username, self.ig_id = username, ig_id
        self.status = list(status or ["IN_PROGRESS", "FINISHED"])
        self.publish_mode = publish            # ok · transport · 500
        self.token_error = token_error
        self.published = False

    def _status(self) -> str:
        if self.published:
            return "PUBLISHED"
        return self.status.pop(0) if len(self.status) > 1 else self.status[0]

    def __call__(self, method: str, url: str, headers: dict[str, str], data: bytes | None) -> yu.Response:
        u = urllib.parse.urlsplit(url)
        q = dict(urllib.parse.parse_qsl(u.query))
        if u.netloc == ig.RUPLOAD_HOST:
            self.calls.append("rupload")
            self.headers["rupload"] = dict(headers)
            assert u.path == "/ig-api-upload/v27.0/C1", u.path
            assert headers["Authorization"] == "OAuth sekret-tkn-91" and headers["offset"] == "0"
            assert int(headers["file_size"]) == len(data or b"")
            return yu.Response(200, {}, b'{"success": true, "message": "Upload successful."}')
        assert headers.get("Authorization") == "Bearer sekret-tkn-91", headers
        if self.token_error:
            return yu.Response(400, {}, json.dumps({"error": {"message": "Error validating access token", "code": 190}}).encode())
        path = u.path.split("/", 2)[2]          # /v27.0/<path>
        if method == "GET" and path == self.ig_id:
            self.calls.append("whoami")
            return yu.Response(200, {}, json.dumps({"id": self.ig_id, "username": self.username}).encode())
        if method == "GET" and path == "me/accounts":
            self.calls.append("accounts")
            return yu.Response(200, {}, json.dumps({"data": [{"name": "과학쑛츠 페이지", "instagram_business_account":
                                                              {"id": self.ig_id, "username": self.username}}]}).encode())
        if method == "POST" and path == f"{IGID}/media":
            self.calls.append("container")
            self.forms["container"] = dict(urllib.parse.parse_qsl((data or b"").decode("utf-8")))
            return yu.Response(200, {}, b'{"id": "C1"}')
        if method == "GET" and path == "C1":
            self.calls.append("status")
            return yu.Response(200, {}, json.dumps({"status_code": self._status(), "status": "detail"}).encode())
        if method == "POST" and path == f"{IGID}/media_publish":
            self.calls.append("publish")
            self.forms["publish"] = dict(urllib.parse.parse_qsl((data or b"").decode("utf-8")))
            if self.publish_mode == "transport":
                self.published = True
                raise yu.TransportError("connection reset")
            if self.publish_mode == "500":
                return yu.Response(500, {}, b"{}")
            self.published = True
            return yu.Response(200, {}, b'{"id": "M9"}')
        if method == "GET" and path == "M9":
            self.calls.append("permalink")
            return yu.Response(200, {}, b'{"permalink": "https://www.instagram.com/reel/ABC/", "shortcode": "ABC"}')
        raise AssertionError(f"예상하지 못한 호출 {method} {url}")


class CaptionTest(unittest.TestCase):
    def test_parse_caption_block(self) -> None:
        cap = ig.parse_instagram_caption(UPLOAD)
        self.assertTrue(cap.startswith("<시험 편 제목>"))
        self.assertTrue(cap.endswith("#과학릴스"))
        self.assertNotIn("```", cap)

    def test_parse_errors(self) -> None:
        with self.assertRaisesRegex(yu.UploadError, "블록이 없습니다"):
            ig.parse_instagram_caption("제목\n```text\n가\n```\n")
        with self.assertRaisesRegex(yu.UploadError, "```text 블록이 없습니다"):
            ig.parse_instagram_caption("인스타그램(릴스) 설명\n그냥 글\n")
        with self.assertRaisesRegex(yu.UploadError, "닫는"):
            ig.parse_instagram_caption("인스타그램(릴스) 설명\n```text\n가\n")

    def test_real_finals_captions_parse_and_follow_rules(self) -> None:
        cfg = ig.load_config()
        dirs = sorted(p for p in (yu.REPO / "finals").glob("[0-9]*-*") if (p / "upload.md").is_file())
        self.assertGreaterEqual(len(dirs), 21)
        for d in dirs:
            cap = ig.parse_instagram_caption((d / "upload.md").read_text(encoding="utf-8"))
            self.assertEqual(ig.validate_caption(cap, cfg), [], d.name)
            self.assertNotIn("인스타그램", cap.splitlines()[0], d.name)

    def test_youtube_link_goes_before_hashtags(self) -> None:
        """2026-11-08 사용자: 설명 마지막 태그 전에 유튜브 프로필 링크."""
        link = "Youtube : https://www.youtube.com/@Shortform_science"
        cap = "<제목>\n\n본문이에요.\n\n#과학 #물리"
        self.assertEqual(ig.add_youtube_link(cap, link), f"<제목>\n\n본문이에요.\n\n{link}\n\n#과학 #물리")
        self.assertEqual(ig.add_youtube_link(ig.add_youtube_link(cap, link), link).count(link), 1)   # 두 번 붙지 않음
        self.assertEqual(ig.add_youtube_link("본문", link), f"본문\n\n{link}")
        self.assertEqual(ig.add_youtube_link(cap, None), cap)
        self.assertEqual(ig.load_config().youtube_link, link)
        self.assertEqual(ig.validate_caption(ig.add_youtube_link(cap, link), _cfg()), [])

    def test_rules_hashtags_and_ai_notice(self) -> None:
        cfg = _cfg()
        self.assertEqual(ig.validate_caption("광합성은 빛으로 #과학", cfg), [])        # '합성' 단어 자체는 허용
        six = " ".join(f"#t{i}" for i in range(6))
        self.assertTrue(any("해시태그 6개" in e for e in ig.validate_caption(six, cfg)))
        for bad in ("AI 내레이션입니다", "인공지능으로 만든 영상", "합성 음성 사용", "실제와 다릅니다", "나레이션: 합성"):
            self.assertTrue(ig.validate_caption(bad, cfg), bad)
        self.assertTrue(any("2201자" in e for e in ig.validate_caption("가" * 2201, cfg)))
        self.assertEqual(ig.validate_caption("GAIN, EMAIL 같은 단어", cfg), [])        # 낱말 속 ai 는 무시


class ConfigTest(unittest.TestCase):
    def test_repo_config_follows_decisions(self) -> None:
        cfg = ig.load_config()
        self.assertTrue(cfg.enabled)
        self.assertEqual((cfg.ig_user_id, cfg.username), ("17841457693338876", "_scishorts"))   # 2026-11-08 잠금
        self.assertTrue(cfg.ai_label)                                          # 2026-11-08 사용자 "켜 둠"
        self.assertEqual((cfg.auto_from_number, cfg.thumb_offset_ms, cfg.hashtags_max), (22, 0, 5))
        self.assertTrue(cfg.share_to_feed)
        self.assertEqual(yu.load_config().auto_from_number, cfg.auto_from_number)   # 두 플랫폼의 자동 대상이 같다

    def test_bad_config_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "c.json"
            for raw, msg in (({"transfer": "ftp"}, "transfer"), ({"api_host": "evil.com"}, "api_host"),
                             ({"api_host": "graph.instagram.com", "transfer": "upload"}, "rupload"),
                             ({"api_version": "27"}, "api_version"), ({"privacy": "x"}, "모르는 키")):
                p.write_text(json.dumps(raw), encoding="utf-8")
                with self.assertRaisesRegex(yu.UploadError, msg):
                    ig.load_config(p)

    def test_auto_allowed(self) -> None:
        self.assertFalse(ig.auto_allowed(4, {}, 22))
        self.assertTrue(ig.auto_allowed(22, {}, 22))
        self.assertTrue(ig.auto_allowed(4, {"auto_publish": True}, 22))
        self.assertFalse(ig.auto_allowed(None, {}, 22))


class ReelSpecTest(unittest.TestCase):
    def test_moov_after_mdat_is_error(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.mp4"
            box = lambda t, n: (8 + n).to_bytes(4, "big") + t + b"\0" * n   # noqa: E731
            p.write_bytes(box(b"ftyp", 8) + box(b"mdat", 100) + box(b"moov", 20))
            errs, _ = ig.check_reel(p, dict(PROBE_OK))
            self.assertTrue(any("moov" in e for e in errs))
            p.write_bytes(box(b"ftyp", 8) + box(b"moov", 20) + box(b"mdat", 100))
            self.assertEqual(ig.check_reel(p, dict(PROBE_OK))[0], [])

    def test_spec_limits(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.mp4"
            p.write_bytes(b"\0" * 100)
            bad = dict(PROBE_OK, duration_sec=2.0, video_codec="vp9", fps=120.0, audio_codec="opus", audio_rate=96000)
            errs, _ = ig.check_reel(p, bad)
            self.assertEqual(len(errs), 5, errs)
            _, warns = ig.check_reel(p, dict(PROBE_OK, width=1080, height=1080))
            self.assertTrue(any("9:16" in w for w in warns))


@mock.patch.object(ig, "probe_reel", lambda p: dict(PROBE_OK))
class ScheduleTest(unittest.TestCase):
    """2026-11-08 사용자 결정: 새 편은 아침 업로드와 동시에, 옛 편은 아침·17시 하루 두 편, 따라잡으면 아침 1회만."""

    def test_recent_post_guard(self) -> None:
        """2026-11-09: 예비 예약 실행이 겹쳐도 6시간 안에 두 번 게시하지 않는다."""
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            done = _episode(root, name="22-done", slug="done")
            ig.process_episode(done, _cfg(), dry_run=False, send=FakeGraph(), env=ENV, sleep=lambda s: None)
            _episode(root, name="01-old", slug="old")
            self.assertTrue(ig.recently_posted(root, 6))
            out = ig.ig_next(_cfg(), root, slot="evening", dry_run=False, send=FakeGraph(), env=ENV, morning=set())
            self.assertEqual(out["results"], [])
            self.assertIn("6시간", out["note"])

    @mock.patch.object(ig, "RECENT_HOURS", 0)
    def test_backlog_and_slots(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            old = _episode(root, name="01-old", slug="old")
            off = _episode(root, name="05-off", slug="off", meta={"instagram": False})
            done = _episode(root, name="22-done", slug="done")
            self.assertEqual(ig.process_episode(done, _cfg(), dry_run=False, send=FakeGraph(), env=ENV,
                                                sleep=lambda s: None)["status"], "posted")
            night = _episode(root, name="32-night", slug="night")             # 밤에 만들고 아직 유튜브 전
            today = _episode(root, name="33-today", slug="today")             # 오늘 아침 유튜브에 올림
            (today / "youtube_upload.json").write_text("{}", encoding="utf-8")
            morning = {32, 33}
            self.assertEqual(ig.ig_backlog(root, morning), [old.resolve(), today.resolve()])
            self.assertNotIn(off.resolve(), ig.ig_backlog(root, morning))
            self.assertNotIn(night.resolve(), ig.ig_backlog(root, morning))
            am = ig.ig_next(_cfg(), root, slot="morning", prefer=[today], dry_run=True, morning=morning)
            self.assertEqual([r["dir"] for r in am["results"]], [yu._rel(today)])      # 오늘 올린 편이 먼저
            pm = ig.ig_next(_cfg(), root, slot="evening", dry_run=True, morning=morning)
            self.assertEqual([r["dir"] for r in pm["results"]], [yu._rel(today)])      # 2026-11-22: 17시도 밀린 새 편 먼저
            ig.mark_posted(today, "https://www.instagram.com/reel/TODAY1/")
            pm = ig.ig_next(_cfg(), root, slot="evening", prefer=[today], dry_run=True, morning=morning)
            self.assertEqual([r["dir"] for r in pm["results"]], [yu._rel(old)])        # 새 편이 없으면 옛 편
            (today / ig.RECORD_NAME).unlink()
            for slot in ("morning", "evening"):
                out = ig.ig_next(_cfg(), root, slot=slot, prefer=[today], dry_run=False, send=FakeGraph(), env=ENV,
                                 sleep=lambda s: None, morning=morning)
                self.assertEqual(out["counts"]["posted"], 1, out)
            rest = ig.ig_next(_cfg(), root, slot="evening", dry_run=False, send=FakeGraph(), env=ENV, morning=morning)
            self.assertEqual(rest["results"], [])
            self.assertIn("따라잡았습니다", rest["note"])                          # 따라잡으면 17시는 쉼
            self.assertIsNotNone(ig.read_record(today))
            self.assertIsNotNone(ig.read_record(old))


NOW = yu._parse_time("2026-11-22T12:00:00Z")      # 2026-11-22 21:00 KST


def _yt(ep: Path, *, publish_at: str | None = None, uploaded_at: str = "2026-11-20T00:00:00+00:00") -> Path:
    """유튜브 기록(youtube_upload.json). publish_at = 예약 공개 시각."""
    yu.write_record(ep, yu.Record(video_id="V" + ep.name[:2], url="u", studio_url="s", uploaded_at=uploaded_at,
                                  privacy_status="private", channel_id="UC1", channel_title="c", video_file="x.mp4",
                                  video_bytes=1, video_md5="m", title="t", description_bytes=1,
                                  contains_synthetic_media=True, made_for_kids=False, publish_at=publish_at))
    return ep


def _z(hours: float) -> str:
    """NOW 에서 hours 시간 뒤의 UTC 'Z' 시각."""
    import datetime as dt
    return (NOW + dt.timedelta(hours=hours)).strftime("%Y-%m-%dT%H:%M:%SZ")


@mock.patch.object(ig, "probe_reel", lambda p: dict(PROBE_OK))
class YoutubeFirstTest(unittest.TestCase):
    """2026-11-22: 인스타·틱톡은 유튜브보다 먼저 나가지 않는다(54 구름이 하루 앞서 나가고 48 GPU 가 빠진 일)."""

    def _picked(self, out: dict) -> list[str]:
        return [Path(r["dir"]).name for r in out["results"]]

    def test_morning_after_target_picks_today_not_tomorrow(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            _episode(root, name="01-old", slug="old")
            tomorrow = _yt(_episode(root, name="54-clouds", slug="clouds"), publish_at=_z(21))
            _yt(_episode(root, name="48-gpu", slug="gpu"), publish_at=_z(-2))
            out = ig.ig_next(_cfg(), root, slot="morning", prefer=[tomorrow], dry_run=True, morning={48, 54}, now=NOW)
            self.assertEqual(self._picked(out), ["48-gpu"])
            self.assertIn("미룬 편 1편", out["note"])
            self.assertEqual(out["held"], [yu._rel(tomorrow)])
            self.assertNotIn(tomorrow.resolve(), ig.ig_backlog(root, {48, 54}, now=NOW, lead_hours=3))

    def test_morning_before_target_within_lead(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            _episode(root, name="01-old", slug="old")
            ep = _yt(_episode(root, name="48-gpu", slug="gpu"), publish_at=_z(40 / 60))
            out = ig.ig_next(_cfg(), root, slot="morning", prefer=[ep], dry_run=True, morning={48}, now=NOW)
            self.assertEqual(self._picked(out), ["48-gpu"])                      # 40분 뒤 공개 — 여유 3시간 안
            self.assertNotIn("미룬", out["note"])
            _yt(ep, publish_at=_z(5))
            out = ig.ig_next(_cfg(), root, slot="morning", prefer=[ep], dry_run=True, morning={48}, now=NOW)
            self.assertEqual(self._picked(out), ["01-old"])                      # 5시간 뒤 — 여유 밖, 옛 편으로
            self.assertIn("미룬 편 1편", out["note"])
            _yt(ep, publish_at=_z(40 / 60))
            out = ig.ig_next(_cfg(max_lead_hours=0), root, slot="morning", prefer=[ep], dry_run=True, morning={48}, now=NOW)
            self.assertEqual(self._picked(out), ["01-old"])                      # 여유 0 이면 40분 뒤도 거름

    def test_morning_latest_public_first_evening_oldest_first(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            _episode(root, name="14-old", slug="old")
            _yt(_episode(root, name="58-tsunami", slug="tsunami"), uploaded_at="2026-11-15T01:47:55+00:00")   # 예약 없음
            _yt(_episode(root, name="64-radar", slug="radar"), publish_at="2026-11-19T08:00:00Z")
            _yt(_episode(root, name="48-gpu", slug="gpu"), publish_at=_z(-14))
            morning = {48, 58, 64}
            am = ig.ig_next(_cfg(), root, slot="morning", dry_run=True, morning=morning, now=NOW)
            self.assertEqual(self._picked(am), ["48-gpu"])                       # 오늘 공개된 편
            pm = ig.ig_next(_cfg(), root, slot="evening", dry_run=True, morning=morning, now=NOW)
            self.assertEqual(self._picked(pm), ["58-tsunami"])                   # 가장 오래 밀린 새 편, 옛 편보다 먼저
            order = ig.order_new_first(ig.ig_backlog(root, morning, now=NOW, lead_hours=3), morning, slot="evening")
            self.assertEqual([p.name for p in order], ["58-tsunami", "64-radar", "48-gpu", "14-old"])

    def test_pin_first_goes_first_in_both_slots_only_once_public(self) -> None:
        """2026-12-02: 사용자가 '내일(인스타도 내일)'로 날을 정한 편은 config pin_first 로 아침·17시 모두 맨 앞."""
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            _episode(root, name="14-old", slug="old")
            _yt(_episode(root, name="58-tsunami", slug="tsunami"), uploaded_at="2026-11-15T01:47:55+00:00")
            pin = _yt(_episode(root, name="78-water", slug="water"), publish_at=_z(-1))
            _yt(_episode(root, name="48-gpu", slug="gpu"), publish_at=_z(-0.5))
            morning = {48, 58, 78}
            cfg = _cfg(pin_first=("78-water",))
            pm = ig.ig_next(cfg, root, slot="evening", dry_run=True, morning=morning, now=NOW)
            self.assertEqual(self._picked(pm), ["78-water"])                     # 가장 오래 밀린 58 보다 먼저
            am = ig.ig_next(cfg, root, slot="morning", dry_run=True, morning=morning, now=NOW)
            self.assertEqual(self._picked(am), ["78-water"])                     # 더 늦게 공개된 48 보다 먼저
            _yt(pin, publish_at=_z(6))                                             # 아직 유튜브 공개 전(여유 3시간 밖)
            pm = ig.ig_next(cfg, root, slot="evening", dry_run=True, morning=morning, now=NOW)
            self.assertEqual(self._picked(pm), ["58-tsunami"])                   # 유튜브보다 먼저 나가지 않는다
            with self.assertRaises(ig.UploadError):
                p = root / "bad.json"
                p.write_text(json.dumps({"pin_first": "78-water"}), encoding="utf-8")
                ig.load_config(p)

    def test_fresh_only_outside_window_posts_only_todays_new_episode(self) -> None:
        """2026-12-03: 예약 실행이 05~10시·16~21시 창을 둘 다 놓쳐 78 이 인스타에 안 나갔다 — 창 밖 실행(fresh_only)도
        최근 24시간 안에 유튜브에 공개된 새 편은 올린다. 옛 편·오래 밀린 새 편·공개 전 편은 고르지 않는다."""
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            _episode(root, name="14-old", slug="old")                                          # 옛 편(대기열 밖)
            _yt(_episode(root, name="58-tsunami", slug="tsunami"), publish_at=_z(-40))         # 40시간 전 공개(오래 밀림)
            today = _yt(_episode(root, name="78-water", slug="water"), publish_at=_z(-12.5))   # 오늘 07:00 공개
            tomorrow = _yt(_episode(root, name="39-next", slug="next"), publish_at=_z(10))     # 내일 공개분
            morning = {39, 58, 78}
            for slot in ("morning", "evening"):
                out = ig.ig_next(_cfg(), root, slot=slot, prefer=[tomorrow], dry_run=True, morning=morning, now=NOW,
                                 fresh_only=True)
                self.assertEqual(self._picked(out), ["78-water"], slot)
                self.assertIn("시간 창 밖", out["note"])
            ig.write_record(today, ig.IgRecord(media_id="m", permalink=None, posted_at="2026-11-22T00:00:00+00:00",
                                               ig_user_id="1", username="u", video_file="v", video_bytes=1, video_md5="m",
                                               caption_chars=1, hashtags=[]))
            out = ig.ig_next(_cfg(), root, slot="morning", dry_run=True, morning=morning, now=NOW, fresh_only=True)
            self.assertEqual(out["results"], [])                                  # 이미 게시 → 옛 편으로 넘어가지 않음
            self.assertIn("올릴 편이 없습니다", out["note"])
            out = ig.ig_next(_cfg(), root, slot="evening", dry_run=True, morning=morning, now=NOW)
            self.assertEqual(self._picked(out), ["58-tsunami"])                   # 창 안 실행은 예전처럼 따라잡기
            self.assertFalse(ig.fresh_on_youtube(root / "14-old", morning, now=NOW))
            self.assertTrue(ig.fresh_on_youtube(tomorrow, morning, now=NOW))      # 공개 전 여부는 on_youtube 가 본다
            self.assertNotIn(tomorrow.resolve(), ig.ig_backlog(root, morning, now=NOW, lead_hours=3))

    def test_uploaded_at_only_and_unreadable_record(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            ep = _yt(_episode(root, name="58-tsunami", slug="tsunami"), uploaded_at="2026-11-15T01:47:55+00:00")
            self.assertEqual(ig.youtube_public_at(ep), yu._parse_time("2026-11-15T01:47:55Z"))
            self.assertTrue(ig.on_youtube(ep, {58}, now=NOW))
            odd = _episode(root, name="60-odd", slug="odd")
            (odd / "youtube_upload.json").write_text("{}", encoding="utf-8")        # 기록은 있으나 시각을 모름 → 대상
            self.assertTrue(ig.on_youtube(odd, {60}, now=NOW))
            none = _episode(root, name="61-none", slug="none")
            self.assertIsNone(ig.youtube_public_at(none))
            self.assertFalse(ig.on_youtube(none, {61}, now=NOW))                    # 기록 없음 → 대상 아님
            self.assertTrue(ig.on_youtube(none, set(), now=NOW))                   # 아침 대기열 밖 옛 편은 늘 대상

    def test_lead_config_validated(self) -> None:
        self.assertEqual(ig.load_config().max_lead_hours, 3)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "c.json"
            for bad in (-1, "3", True, 49):
                p.write_text(json.dumps({"max_lead_hours": bad}), encoding="utf-8")
                with self.assertRaisesRegex(yu.UploadError, "max_lead_hours"):
                    ig.load_config(p)
            p.write_text(json.dumps({"max_lead_hours": 0}), encoding="utf-8")
            self.assertEqual(ig.load_config(p).max_lead_hours, 0)


class WaitPlanTest(unittest.TestCase):
    """2026-12-14 사용자 "인스타도 아침에 올려": instagram-morning 은 유튜브 아침 공개까지 기다렸다가 같은 편을 게시한다."""

    def _rec(self, ep: Path) -> None:
        ig.write_record(ep, ig.IgRecord(media_id="m", permalink=None, posted_at="2026-11-22T00:00:00+00:00",
                                        ig_user_id="1", username="u", video_file="v", video_bytes=1, video_md5="m",
                                        caption_chars=1, hashtags=[]))

    def test_post_wait_relay_none(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            _episode(root, name="14-old", slug="old")                                        # 옛 편 — 자동으로 고르지 않음
            self.assertEqual(ig.wait_plan(root, now=NOW, morning={76})["action"], "none")
            ep = _yt(_episode(root, name="76-salt", slug="salt"), publish_at=_z(10))         # 10시간 뒤 공개
            plan = ig.wait_plan(root, now=NOW, morning={76})
            self.assertEqual((plan["action"], plan["sleep_sec"]), ("relay", ig.WAIT_STEP_MAX_SEC))
            _yt(ep, publish_at=_z(4))                                                        # 4시간 뒤 → 공개 + 3분까지
            plan = ig.wait_plan(root, now=NOW, morning={76})
            self.assertEqual((plan["action"], plan["sleep_sec"]), ("wait", 4 * 3600 + ig.WAIT_GRACE_SEC))
            self.assertEqual(plan["target"], yu._rel(ep))
            _yt(ep, publish_at=_z(-2))                                                       # 2시간 전 공개 → 지금
            self.assertEqual(ig.wait_plan(root, now=NOW, morning={76})["action"], "post")
            _yt(ep, publish_at=_z(-30))                                                      # 24시간 넘게 밀림 → 자동 아님
            self.assertEqual(ig.wait_plan(root, now=NOW, morning={76})["action"], "none")
            _yt(ep, publish_at=_z(30))                                                       # 24시간보다 먼 공개 예정
            self.assertEqual(ig.wait_plan(root, now=NOW, morning={76})["action"], "none")

    def test_posted_or_opted_out_is_never_planned_and_ready_beats_upcoming(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            today = _yt(_episode(root, name="76-salt", slug="salt"), publish_at=_z(-5))
            _yt(_episode(root, name="99-piezo", slug="piezo"), publish_at=_z(19))
            plan = ig.wait_plan(root, now=NOW, morning={76, 99})
            self.assertEqual((plan["action"], plan["target"]), ("post", yu._rel(today)))   # 오늘 편 먼저
            self._rec(today)                                                               # 손으로 게시한 뒤
            plan = ig.wait_plan(root, now=NOW, morning={76, 99})
            self.assertEqual(plan["action"], "relay")                                     # 다시 올리지 않고 내일 편을 기다림
            self.assertTrue(plan["target"].endswith("99-piezo"))
            (root / "99-piezo" / "meta.json").write_text(json.dumps({"instagram": False}), encoding="utf-8")
            self.assertEqual(ig.wait_plan(root, now=NOW, morning={76, 99})["action"], "none")

    def test_zero_lead_never_posts_before_youtube(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            _episode(root, name="14-old", slug="old")
            _yt(_episode(root, name="76-salt", slug="salt"), publish_at=_z(0.5))              # 30분 뒤 공개
            out = ig.ig_next(_cfg(), root, slot="morning", dry_run=True, morning={76}, now=NOW, fresh_only=True,
                             lead_hours=0)
            self.assertEqual(out["results"], [])                                             # 여유 0 — 공개 전엔 안 나감
            out = ig.ig_next(_cfg(), root, slot="morning", dry_run=True, morning={76}, now=NOW, fresh_only=True)
            self.assertEqual([Path(r["dir"]).name for r in out["results"]], ["76-salt"])     # config 여유 3시간이면 나감


@mock.patch.object(ig, "probe_reel", lambda p: dict(PROBE_OK))
class PostFlowTest(unittest.TestCase):
    def test_full_post_upload_transfer(self) -> None:
        api = FakeGraph()
        slept: list[float] = []
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=slept.append)
            self.assertEqual(res["status"], "posted", res)
            self.assertEqual(api.calls, ["whoami", "container", "rupload", "status", "status", "publish", "permalink"])
            form = api.forms["container"]
            self.assertEqual((form["media_type"], form["upload_type"], form["thumb_offset"], form["share_to_feed"]),
                             ("REELS", "resumable", "0", "true"))
            self.assertEqual(form["is_ai_generated"], "true")
            self.assertTrue(form["caption"].startswith("<시험 편 제목>"))
            self.assertNotIn("video_url", form)
            self.assertEqual(api.forms["publish"], {"creation_id": "C1"})
            self.assertEqual(slept, [30])
            rec = ig.read_record(ep)
            self.assertEqual((rec.media_id, rec.permalink, rec.status, rec.username), ("M9", "https://www.instagram.com/reel/ABC/", "posted", "sci_shorts"))
            self.assertEqual(rec.hashtags, ["#과학", "#물리", "#빛", "#파장", "#과학릴스"])
            self.assertEqual(rec.video_md5, yu.md5_file(ep / "test-episode.mp4"))
            for h in api.headers["rupload"].values():
                self.assertNotIn("Bearer", h)
            api.calls.clear()
            again = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env={}, sleep=slept.append)
            self.assertEqual((again["status"], api.calls), ("skipped", []))   # 같은 영상은 다시 게시하지 않는다

    def test_youtube_link_can_be_left_out_for_one_episode(self) -> None:
        """2026-12-23 사용자(69 양자 터널링): "그 줄은 빼 줘" — meta.json instagram_youtube_link=false 인 편만."""
        link = "Youtube : https://www.youtube.com/@Shortform_science"
        sent = {}
        for name, meta in (("22-usual", None), ("23-without", {"instagram_youtube_link": False})):
            api = FakeGraph()
            with tempfile.TemporaryDirectory() as d:
                ep = _episode(Path(d), name=name, meta=meta)
                res = ig.process_episode(ep, _cfg(youtube_link=link), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
                self.assertEqual(res["status"], "posted", res)
            sent[name] = api.forms["container"]["caption"]
        self.assertIn(link, sent["22-usual"])
        self.assertEqual(sent["23-without"], ig.parse_instagram_caption(UPLOAD))

    def test_url_transfer_uses_github_raw(self) -> None:
        api = FakeGraph()
        env = dict(ENV, GITHUB_REPOSITORY="doroper98/sci_short", GITHUB_SHA="abc123")
        with tempfile.TemporaryDirectory(dir=yu.REPO) as d:      # REPO 기준 상대 경로가 필요하다
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(api_host="graph.instagram.com", transfer="url"), dry_run=False, send=api,
                                     env=env, sleep=lambda s: None)
            self.assertEqual(res["status"], "posted", res)
            self.assertNotIn("rupload", api.calls)
            url = api.forms["container"]["video_url"]
            rel = (ep / "test-episode.mp4").relative_to(yu.REPO).as_posix()
            self.assertEqual(url, f"https://raw.githubusercontent.com/doroper98/sci_short/abc123/{rel}")
            self.assertNotIn("upload_type", api.forms["container"])
            # 2026-12-03(#202 Codex 리뷰): 워크플로가 최신 main 을 당겼으면 그 커밋(PUBLISH_SHA)의 주소 — 대기 중에 병합된 편의
            # 영상은 실행을 일으킨 커밋(GITHUB_SHA)에 없다
            pulled = ig.public_video_url(ep / "test-episode.mp4", _cfg(transfer="url"), dict(env, PUBLISH_SHA="def456"))
            self.assertEqual(pulled, f"https://raw.githubusercontent.com/doroper98/sci_short/def456/{rel}")

    def test_account_mismatch_stops_before_container(self) -> None:
        api = FakeGraph(username="someone_else")
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertEqual(res["status"], "error")
            self.assertIn("게시 중단", res["error"])
            self.assertEqual(api.calls, ["whoami"])
            self.assertIsNone(ig.read_record(ep))

    def test_unlocked_account_refuses_without_network(self) -> None:
        api = FakeGraph()
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(ig_user_id=None), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertIn("ig_user_id", res["error"])
            self.assertEqual(api.calls, [])

    def test_container_error_does_not_publish(self) -> None:
        api = FakeGraph(status=["ERROR"])
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertIn("처리하지 못했습니다", res["error"])
            self.assertNotIn("publish", api.calls)
            self.assertIsNone(ig.read_record(ep))

    def test_wait_timeout_does_not_publish(self) -> None:
        api = FakeGraph(status=["IN_PROGRESS"])
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertIn("초과", res["error"])
            self.assertEqual(api.calls.count("status"), 5)          # 0·30·60·90·120초
            self.assertNotIn("publish", api.calls)

    def test_publish_without_response_is_recorded_and_never_reposted(self) -> None:
        api = FakeGraph(publish="transport")
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertEqual(res["status"], "error")
            self.assertIn("다시 게시하지 않습니다", res["error"])
            self.assertEqual(api.calls.count("publish"), 1)                 # 재시도하지 않는다
            rec = ig.read_record(ep)
            self.assertEqual((rec.status, rec.media_id), ("uncertain", None))
            api.calls.clear()
            again = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertEqual((again["status"], api.calls), ("skipped", []))

    def test_publish_500_before_publishing_leaves_no_record(self) -> None:
        api = FakeGraph(publish="500")
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertIn("아직 게시 전", res["error"])
            self.assertIsNone(ig.read_record(ep))                          # 다음 실행이 다시 시도할 수 있다

    def test_changed_video_refused_unless_allowed(self) -> None:
        api = FakeGraph()
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            (ep / "test-episode.mp4").write_bytes(b"\1" * 2048)
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=FakeGraph(), env=ENV, sleep=lambda s: None)
            self.assertIn("즉시 공개", res["error"])
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=FakeGraph(), env=ENV, sleep=lambda s: None, allow_repost=True)
            self.assertEqual(res["status"], "posted")

    def _posted_then_changed(self, root: Path) -> tuple[Path, bytes]:
        ep = _episode(root)
        ig.process_episode(ep, _cfg(), dry_run=False, send=FakeGraph(), env=ENV, sleep=lambda s: None)
        (ep / "test-episode.mp4").write_bytes(b"\1" * 2048)
        return ep, (ep / ig.RECORD_NAME).read_bytes()

    def _republish_cfg(self, root: Path, *queue: Path) -> Path:
        q = root / "republish.json"
        q.write_text(json.dumps({"start": "2026-11-11", "min_views": 50,
                                 "queue": [p.relative_to(yu.REPO).as_posix() for p in queue]}), encoding="utf-8")
        return q

    def _youtube_record(self, ep: Path, md5: str, previous: list) -> None:
        yu.write_record(ep, yu.Record(video_id="NEW1", url="u", studio_url="s", uploaded_at="2026-11-13T00:00:00+00:00",
                                      privacy_status="private", channel_id="UC1", channel_title="c", video_file="test-episode.mp4",
                                      video_bytes=2048, video_md5=md5, title="t", description_bytes=1,
                                      contains_synthetic_media=True, made_for_kids=False, previous=previous))

    def test_changed_video_pending_youtube_reupload_is_skipped(self) -> None:
        """유튜브 다시 올리기 차례를 기다리는 편은 영상이 바뀌어도 오류가 아니라 건너뜀 — 인스타에는 다시 올리지 않는다."""
        with tempfile.TemporaryDirectory(dir=yu.REPO) as d:
            root = Path(d)
            ep, rec_before = self._posted_then_changed(root)
            q = self._republish_cfg(root, ep)
            for dry in (True, False):
                api = FakeGraph()
                res = ig.process_episode(ep, _cfg(), dry_run=dry, send=api, env=ENV, sleep=lambda s: None, republish_path=q)
                self.assertEqual(res["status"], "skipped", res)
                self.assertTrue(any("다시 올리기" in w and "allow-repost" in w for w in res["warnings"]), res["warnings"])
                self.assertEqual(api.calls, [])                                    # 네트워크 호출 없음
            self.assertEqual((ep / ig.RECORD_NAME).read_bytes(), rec_before)       # 기록 그대로
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=FakeGraph(), env=ENV, sleep=lambda s: None,
                                     allow_repost=True, republish_path=q)
            self.assertEqual(res["status"], "posted")                              # 사람이 정하면 새 게시물로

    def test_changed_video_after_youtube_reupload_is_skipped(self) -> None:
        """유튜브 기록이 이 파일을 다시 올린 판으로 적고 있으면(대기열에서 끝난 뒤에도) 건너뜀."""
        with tempfile.TemporaryDirectory(dir=yu.REPO) as d:
            root = Path(d)
            ep, _ = self._posted_then_changed(root)
            md5 = yu.md5_file(ep / "test-episode.mp4")
            self._youtube_record(ep, md5, [{"video_id": "OLD0", "reason": "republish"}])
            res = ig.process_episode(ep, _cfg(), dry_run=True, env={}, republish_path=self._republish_cfg(root, ep))
            self.assertEqual(res["status"], "skipped", res)

    def test_changed_video_not_explained_by_reupload_is_still_refused(self) -> None:
        with tempfile.TemporaryDirectory(dir=yu.REPO) as d:
            root = Path(d)
            ep, _ = self._posted_then_changed(root)
            other = _episode(root, name="23-other", slug="other")
            empty = self._republish_cfg(root, other)                               # 대기열에 없음
            for q in (empty, root / "missing.json"):
                res = ig.process_episode(ep, _cfg(), dry_run=True, env={}, republish_path=q)
                self.assertEqual(res["status"], "error")
                self.assertIn("allow-repost", res["error"])
            md5 = yu.md5_file(ep / "test-episode.mp4")
            self._youtube_record(ep, "other-md5", [{"video_id": "OLD0", "reason": "republish"}])   # 다시 올린 판이 이 파일이 아님
            self.assertIn("allow-repost", ig.process_episode(ep, _cfg(), dry_run=True, env={}, republish_path=empty)["error"])
            self._youtube_record(ep, md5, [])                                      # 다시 올린 적 없는 기록
            self.assertIn("allow-repost", ig.process_episode(ep, _cfg(), dry_run=True, env={}, republish_path=empty)["error"])

    def test_hdr_folder_still_posts_sdr(self) -> None:
        """2026-11-15: HDR 판(hdr/<slug>.hdr.mp4)은 유튜브 전용 — 인스타는 맨 위 SDR .mp4 를 올린다."""
        api = FakeGraph()
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            (ep / "hdr").mkdir()
            (ep / "hdr" / "test-episode.hdr.mp4").write_bytes(b"\2" * 4096)
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertEqual(res["status"], "posted", res)
            self.assertEqual(int(api.headers["rupload"]["file_size"]), 2048)       # SDR 판 크기
            rec = ig.read_record(ep)
            self.assertEqual((rec.video_file, rec.video_md5), ("test-episode.mp4", yu.md5_file(ep / "test-episode.mp4")))

    def test_changed_video_after_youtube_hdr_reupload_is_skipped(self) -> None:
        """유튜브 기록이 HDR 판의 md5 를 적는 편: 그 HDR 판이 지금 파일이면 다시 만들기로 보고 건너뜀."""
        with tempfile.TemporaryDirectory(dir=yu.REPO) as d:
            root = Path(d)
            ep, _ = self._posted_then_changed(root)
            (ep / "hdr").mkdir()
            hdr = ep / "hdr" / "test-episode.hdr.mp4"
            hdr.write_bytes(b"\2" * 4096)
            empty = self._republish_cfg(root, _episode(root, name="23-other", slug="other"))
            self._youtube_record(ep, yu.md5_file(hdr), [{"video_id": "OLD0", "reason": "republish"}])
            rec = yu.read_record(ep)
            rec.video_file = hdr.name
            yu.write_record(ep, rec)
            res = ig.process_episode(ep, _cfg(), dry_run=True, env={}, republish_path=empty)
            self.assertEqual(res["status"], "skipped", res)
            hdr.write_bytes(b"\3" * 4096)                                          # 유튜브에 올린 HDR 판이 아님
            self.assertIn("allow-repost", ig.process_episode(ep, _cfg(), dry_run=True, env={}, republish_path=empty)["error"])

    def test_token_error_message(self) -> None:
        api = FakeGraph(token_error=True)
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV, sleep=lambda s: None)
            self.assertIn("오류 190", res["error"])
            self.assertNotIn("sekret-tkn-91", res["error"])

    def test_auto_guard_and_meta_switches(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            old = _episode(Path(d), name="04-old", slug="old")
            res = ig.process_episode(old, _cfg(), dry_run=False, auto=True, send=FakeGraph(), env=ENV, sleep=lambda s: None)
            self.assertEqual(res["status"], "skipped")
            self.assertIn("자동 대상 아님", res["warnings"][0])
            optin = _episode(Path(d), name="05-optin", slug="optin", meta={"auto_publish": True})
            self.assertEqual(ig.process_episode(optin, _cfg(), dry_run=True, auto=True, env={})["status"], "dry-run")
            off = _episode(Path(d), name="23-off", slug="off", meta={"instagram": False})
            self.assertEqual(ig.process_episode(off, _cfg(), dry_run=False, auto=True, send=FakeGraph(), env=ENV)["status"], "skipped")
            new = _episode(Path(d), name="24-new", slug="new")
            self.assertEqual(ig.process_episode(new, _cfg(), dry_run=True, auto=True, env={})["status"], "dry-run")
            morning = _episode(Path(d), name="32-radar", slug="radar")            # 아침 업로드 대기열은 push 에서 게시 안 함
            res = ig.process_episode(morning, _cfg(), dry_run=False, auto=True, send=FakeGraph(), env=ENV, morning={32})
            self.assertEqual(res["status"], "skipped")
            self.assertIn("아침 업로드 대기열", res["warnings"][0])

    def test_disabled_config_skips(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            res = ig.process_episode(ep, _cfg(enabled=False), dry_run=False, send=FakeGraph(), env=ENV)
            self.assertEqual(res["status"], "skipped")

    def test_validation_error_reported_without_network(self) -> None:
        api = FakeGraph()
        bad = UPLOAD.replace("#과학릴스", "#과학릴스 #여섯번째")
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d), upload=bad)
            res = ig.process_episode(ep, _cfg(), dry_run=False, send=api, env=ENV)
            self.assertIn("해시태그 6개", res["error"])
            self.assertEqual(api.calls, [])

    def test_mark_posted(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            ep = _episode(Path(d))
            rec = ig.mark_posted(ep, "https://www.instagram.com/reel/XYZ123/")
            self.assertEqual((rec.source, rec.permalink), ("manual", "https://www.instagram.com/reel/XYZ123/"))
            self.assertEqual(ig.process_episode(ep, _cfg(), dry_run=False, send=FakeGraph(), env=ENV)["status"], "skipped")
            with self.assertRaisesRegex(yu.UploadError, "이미"):
                ig.mark_posted(ep, "123456789")
            ep2 = _episode(Path(d), name="23-x", slug="x")
            with self.assertRaisesRegex(yu.UploadError, "주소가 아닙니다"):
                ig.mark_posted(ep2, "not-an-id")


class WhoamiTest(unittest.TestCase):
    def test_locked_account(self) -> None:
        info = ig.whoami(FakeGraph(), _cfg(), "sekret-tkn-91", sleep=lambda s: None)
        self.assertEqual((info["ig_user_id"], info["username"]), (IGID, "sci_shorts"))

    def test_candidates_from_pages(self) -> None:
        api = FakeGraph()
        info = ig.whoami(api, _cfg(ig_user_id=None), "sekret-tkn-91", sleep=lambda s: None)
        self.assertEqual(api.calls, ["accounts"])
        self.assertEqual(info["candidates"], [{"page": "과학쑛츠 페이지", "ig_user_id": IGID, "username": "sci_shorts"}])


if __name__ == "__main__":
    unittest.main()


@mock.patch.object(ig, "probe_reel", lambda p: dict(PROBE_OK))
class RemakeTest(unittest.TestCase):
    """2026-12-14 사용자: 옛 편을 최신 규격으로 다시 만들어 인스타에만 하루 한 편("응 둘다야") — ig_remakes/."""

    def _rec(self, ep: Path, posted_at: str) -> None:
        ig.write_record(ep, ig.IgRecord(media_id="m", permalink=None, posted_at=posted_at, ig_user_id="1", username="u",
                                        video_file="v", video_bytes=1, video_md5="m", caption_chars=1, hashtags=[]))

    def _setup(self, root: Path) -> tuple[Path, Path]:
        finals, remakes = root / "finals", root / "ig_remakes"
        finals.mkdir(); remakes.mkdir()
        return finals, remakes

    def test_order_window_and_morning_first(self) -> None:
        import datetime as dt
        with tempfile.TemporaryDirectory() as d:
            finals, remakes = self._setup(Path(d))
            morning_kst = dt.datetime(2026, 12, 15, 7, 5, tzinfo=dt.timezone(dt.timedelta(hours=9)))
            now = morning_kst.astimezone(dt.timezone.utc)
            _episode(remakes, name="19-gravity-time-remake", slug="gravity-time-remake")
            _episode(remakes, name="23-other-remake", slug="other-remake")
            (remakes / "20-bomb-remake").mkdir()                                        # 영상 아직 없음 — 건너뜀
            today = _yt(_episode(finals, name="99-piezo", slug="piezo"),
                        publish_at=(now - dt.timedelta(minutes=5)).strftime("%Y-%m-%dT%H:%M:%SZ"))
            out = ig.remake_next(_cfg(), remakes, finals, dry_run=True, order=[20, 23, 19], morning={99}, now=now)
            self.assertEqual(out["results"], [])                                         # 그날 아침 편이 먼저
            self.assertIn("아침 편", out["note"])
            self._rec(today, now.isoformat())
            out = ig.remake_next(_cfg(), remakes, finals, dry_run=True, order=[20, 23, 19], morning={99}, now=now)
            self.assertEqual([Path(r["dir"]).name for r in out["results"]], ["23-other-remake"])  # 순서 · 영상 있는 편
            late = now + dt.timedelta(hours=8)                                           # KST 15시
            out = ig.remake_next(_cfg(), remakes, finals, dry_run=True, order=[23, 19], morning={99}, now=late)
            self.assertEqual(out["results"], [])
            out = ig.remake_next(_cfg(), remakes, finals, dry_run=True, order=[23, 19], morning={99}, now=late, any_time=True)
            self.assertEqual(len(out["results"]), 1)

    def test_one_per_day_and_backlog_skips_remade_numbers(self) -> None:
        import datetime as dt
        with tempfile.TemporaryDirectory() as d:
            finals, remakes = self._setup(Path(d))
            now = dt.datetime(2026, 12, 16, 0, 10, tzinfo=dt.timezone.utc)               # KST 09:10
            a = _episode(remakes, name="19-gravity-time-remake", slug="gravity-time-remake")
            _episode(remakes, name="23-other-remake", slug="other-remake")
            self._rec(a, (now - dt.timedelta(hours=10)).isoformat())                      # 어제가 아니라 10시간 전
            out = ig.remake_next(_cfg(), remakes, finals, dry_run=False, order=[19, 23], morning=set(), now=now, env=ENV)
            self.assertEqual(out["results"], [])
            self.assertIn("20시간", out["note"])
            _yt(_episode(finals, name="19-gravity-time", slug="gravity-time"))
            _yt(_episode(finals, name="21-old", slug="old"))
            self.assertEqual([p.name for p in ig.ig_backlog(finals, set(), now=now)], ["21-old"])
            self.assertEqual(ig.remake_next(_cfg(), remakes, finals, dry_run=True, order=[], morning=set(), now=now)["results"], [])
