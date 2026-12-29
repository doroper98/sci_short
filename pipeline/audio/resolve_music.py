"""Pick the background music of an episode: config/music.json default (every new episode, 2026-12-29 user decision) +
the `music` block of its sound.json, checked against assets/music/registry.json.

  python pipeline/audio/resolve_music.py episodes/<slug>/sound.json --root <repo>
Prints shell-safe KEY=VALUE lines (MUSIC_FILE, MUSIC_CREDIT, MUSIC_UNDER_DB, MUSIC_DUCK_DB, MUSIC_START) or nothing when the
episode has no music (made before the decision, or opted out with a reason — see music_policy.plan). The choice is explained on
stderr. Exit 3 when the file cannot be found, its sha1 does not match the registry, the licence credit is missing, or the level is
outside config/music.json range_db: never play an unverified file and never drop the music silently.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shlex
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import music_policy as mp  # noqa: E402

HOW = ("음악 없이 만들지 말 것(NO_MUSIC 으로 우회하지 않는다). 기본곡은 Git 에 있다: "
       "git checkout origin/main -- assets/music/sb_lifeinsilico.mp3 · 그래도 없으면 HANDOFF.md 와 PR 본문 첫 줄에 적어 사용자에게 알린다")


def restore_from_git(root: Path, rel: str) -> bool:
    """Write a tracked file that is missing from the work tree (sparse checkout, deleted by hand)."""
    r = subprocess.run(["git", "-C", str(root), "show", f"HEAD:{rel}"], capture_output=True)
    if r.returncode != 0 or not r.stdout:
        return False
    (root / rel).parent.mkdir(parents=True, exist_ok=True)
    (root / rel).write_bytes(r.stdout)
    return True


def resolve(sound_json: Path, root: Path) -> tuple[dict | None, str]:
    cfg = mp.load_config(root)
    block = json.loads(sound_json.read_text(encoding="utf-8")).get("music")
    m, why = mp.plan(sound_json.resolve().parent.name, block, cfg)
    if m is None:
        return None, why
    credit = m.get("credit")
    sha1 = None
    if m.get("id"):
        tracks = mp.load_tracks(root)
        if m["id"] not in tracks:
            raise mp.MusicError(f"music id {m['id']!r} not in assets/music/registry.json")
        tr = tracks[m["id"]]
        f, credit, sha1 = root / "assets/music" / tr["file"], tr.get("attribution"), tr.get("sha1")
        if not f.exists() and not (tr.get("in_git") and restore_from_git(root, f"assets/music/{tr['file']}")):
            raise mp.MusicError(f"music file missing: {f}\n→ {HOW}")
    else:
        f = Path(m["file"]) if Path(m["file"]).is_absolute() else root / m["file"]
        if not f.exists():
            raise mp.MusicError(f"music file missing: {f}")
    if sha1 and hashlib.sha1(f.read_bytes()).hexdigest() != sha1:
        raise mp.MusicError(f"music sha1 mismatch for {f}; refusing to use an unverified file\n→ {HOW}")
    if not credit:
        raise mp.MusicError("music credit is required (licence attribution)")
    lo, hi = cfg["range_db"]
    if not lo <= float(m["under_db"]) <= hi:
        raise mp.MusicError(f"under_db {m['under_db']} 는 {lo}~{hi} 안이어야 합니다(config/music.json range_db)")
    return {**m, "path": f, "credit": credit}, why


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("sound_json", type=Path)
    ap.add_argument("--root", type=Path, default=Path("."))
    a = ap.parse_args()
    try:
        m, why = resolve(a.sound_json, a.root.resolve())
    except mp.MusicError as e:
        print(f"::error::배경음악: {e}", file=sys.stderr)
        return 3
    print(f"배경음악: {m.get('id') or m['path'].name if m else '없음'} — {why}", file=sys.stderr)
    if m is None:
        return 0
    print(f"MUSIC_FILE={shlex.quote(str(m['path']))}")
    print(f"MUSIC_CREDIT={shlex.quote(m['credit'])}")
    print(f"MUSIC_UNDER_DB={float(m['under_db'])}")
    print(f"MUSIC_DUCK_DB={float(m['duck_db'])}")
    print(f"MUSIC_START={float(m['start_sec'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
