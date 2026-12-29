"""배경음악 규칙 한 곳 — 어느 편에 무슨 곡을 깔지, 완성본에 음악이 들었는지, 출처 문구가 맞는지. 표준 라이브러리만 쓴다.

2026-12-29 사용자: "응 기본으로 깔아. 출처만 적어도 된데. osint 채널 참고 해바" → 새 편은 모두 config/music.json 의 기본곡을 깐다.
쓰는 곳: resolve_music.py(고르기) · finish.py(표기 확인) · pipeline/validate.py(완성본 점검) · publish/(설명·캡션에 출처 자동).
"""
from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
CREDIT_LABEL = "음악: "


class MusicError(ValueError):
    """음악 설정이나 출처가 잘못됨 — 조용히 넘기지 않는다."""


def load_config(root: Path = ROOT) -> dict[str, Any]:
    return json.loads((root / "config" / "music.json").read_text(encoding="utf-8"))


def load_tracks(root: Path = ROOT) -> dict[str, Any]:
    return json.loads((root / "assets" / "music" / "registry.json").read_text(encoding="utf-8"))["tracks"]


def is_new(slug: str, cfg: dict[str, Any] | None = None) -> bool:
    """2026-12-29 결정 뒤에 만드는 편인가(이미 만든 편 목록에 없으면 새 편)."""
    return slug not in (load_config() if cfg is None else cfg)["made_before"]


def opt_out_reason(block: Any) -> str | None:
    """sound.json music 블록에 적힌 '음악을 뺀 까닭'. enabled false 만 있고 reason 이 없으면 None."""
    if isinstance(block, dict) and block.get("enabled") is False:
        return str(block.get("reason") or "").strip() or None
    return None


def plan(slug: str, block: Any, cfg: dict[str, Any]) -> tuple[dict[str, Any] | None, str]:
    """(쓸 music 설정 또는 None, 까닭). 새 편은 블록이 없거나 enabled false 뿐이어도 기본곡을 깐다 — sound.json 과 make_sound.mjs 는
    앞 편에서 복사해 오는 일이 많아, 옛 편의 enabled false 가 따라와 음악이 조용히 빠지는 것을 막는다."""
    block = block if isinstance(block, dict) else {}
    if not is_new(slug, cfg) and block.get("enabled") is not True:
        return None, "2026-12-29 결정 전에 만든 편 — 음악 없음"
    reason = opt_out_reason(block)
    if reason:
        return None, f"이 편은 음악을 뺌: {reason}"
    if block.get("enabled") is False:
        return dict(cfg["default"]), "enabled false 에 reason 이 없어 기본곡을 깐다(config/music.json)"
    own = {k: v for k, v in block.items() if k in ("id", "file", "credit", "under_db", "duck_db", "start_sec")}
    base = dict(cfg["default"])
    if "file" in own:
        base.pop("id")
    return {**base, **own}, "편의 music 블록" if own else "기본곡(config/music.json)"


def opening_problem(slug: str, block: Any, lead_sec: float, cfg: dict[str, Any] | None = None) -> str | None:
    """음악이 깔리는 편의 첫 문장 앞에 음악이 들릴 자리가 있는가(2026-12-29 사용자: "시작할때 잠깐은 음악이 들어간다는걸 알 수 있게")."""
    cfg = load_config() if cfg is None else cfg
    if plan(slug, block, cfg)[0] is None:
        return None
    lo, hi = cfg["opening"]["lead_range_sec"]
    if lo - 1e-6 <= float(lead_sec) <= hi + 1e-6:
        return None
    return (f"lead_sec {lead_sec} — 새 편은 첫 문장 앞에 음악이 들릴 {lo}~{hi}초를 둔다. script.json 에 \"lead_sec\": {cfg['opening']['lead_sec']} "
            "(이미 합성했으면 python pipeline/narration/shift_lead.py episodes/<slug>/script.json outputs/<slug>/narration)")


def sound_block(sound_json: Path) -> Any:
    """sound.json 의 music 블록. 파일이 없거나 읽지 못하면 None."""
    try:
        return json.loads(sound_json.read_text(encoding="utf-8")).get("music")
    except (OSError, ValueError):
        return None


def check_credit(music: Any, tracks: dict[str, Any] | None = None) -> str | None:
    """완성본 기록(validation.json 의 music)에서 출처 문구. 음악이 없으면 None, 음악이 있는데 문구가 없거나 등록된 문구와 다르면 MusicError."""
    if not music:
        return None
    credit = str(music.get("credit") or "").strip()
    if not credit:
        raise MusicError(f"배경음악({Path(str(music.get('file') or '?')).name})이 들어 있는데 출처 문구가 없습니다 — "
                         "assets/music/registry.json attribution 을 넣어 다시 믹스")
    known = {t["sha1"]: t["attribution"] for t in (load_tracks() if tracks is None else tracks).values() if t.get("sha1")}
    want = known.get(music.get("sha1"))
    if want and credit != want:
        raise MusicError(f"배경음악 출처 문구가 등록된 문구와 다릅니다: {credit!r} ≠ {want!r}")
    return credit


def _mp4_credit(video: Path) -> str | None:
    """finish.py 가 mp4 의 copyright 태그에 적은 출처 문구(validation.json 이 없는 폴더, 예: ig_remakes/)."""
    exe = shutil.which("ffprobe")
    if not exe:
        return None
    r = subprocess.run([exe, "-v", "error", "-show_entries", "format_tags=copyright", "-of", "json", str(video)],
                       capture_output=True, text=True, timeout=120)
    try:
        return (json.loads(r.stdout or "{}").get("format", {}).get("tags", {}).get("copyright") or "").strip() or None
    except ValueError:
        return None


def finished_music(dir_: Path) -> tuple[bool, dict[str, Any]]:
    """완성본 폴더의 (validation.json 이 있는가, 그 내용)."""
    p = dir_ / "validation.json"
    return (True, json.loads(p.read_text(encoding="utf-8"))) if p.is_file() else (False, {})


def credit_for(dir_: Path, video: Path) -> str | None:
    """올릴 완성본의 출처 문구. 음악이 없는 편은 None(옛 편에는 아무것도 붙지 않는다)."""
    _, v = finished_music(dir_)
    return check_credit(v.get("music")) or _mp4_credit(video)


def missing_music_note(dir_: Path, slug: str) -> str | None:
    """새 편인데 완성본에 음악이 없고 까닭도 적혀 있지 않으면 알릴 말."""
    found, v = finished_music(dir_)
    if found and not v.get("music") and not v.get("music_waiver") and is_new(slug):
        return "새 편인데 배경음악이 없습니다(2026-12-29 결정: 기본으로 깐다 — config/music.json)"
    return None
