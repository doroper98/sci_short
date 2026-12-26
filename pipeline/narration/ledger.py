"""발음 원장(config/pronunciation.json) 점검 — 대본에 적은 발음이 원장에 모두 있는지 본다.

    python -m pipeline.narration.ledger --script episodes/<slug>/script.json          # 빠진 것 알림(종료 코드 0)
    python -m pipeline.narration.ledger --script episodes/<slug>/script.json --add    # 빠진 것을 원장의 recorded 에 "쓰임"으로 적음
    python -m pipeline.narration.ledger --all [--github] [--strict]                   # 모든 대본. --github = CI 경고 줄, --strict = 빠지면 종료 코드 1
    python -m pipeline.narration.ledger --refresh                                     # 나온 곳(seen)과 docs/PRONUNCIATION_LEDGER.md 를 다시 만듦

근거: 2026-12-26 사용자 "발음의 경우애는 무조건 원장에 다 기록해둬", "원장에ㅜ기록해야 나중에 osint generator 저장소와 공동으로 발전시킬 수 있지".
그 전에는 낱말만 원장에 올리고 나머지는 편마다 script.json 의 tts 에만 적었다.

한 문장이 "원장에 있다" = 표시 텍스트(text)를 원장의 읽기(낱말·활용형·로마자)와 숫자 읽기 규칙만으로 바꿔 발음 텍스트(tts)를 만들 수 있다.
띄어쓰기와 문장부호의 차이는 보지 않는다(쉼은 원장의 recorded 가운데 kind "쉼" 항목에 사람이 적는다).
표준 라이브러리만 쓴다(CI 에 음성 도구를 설치하지 않는다).
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from pipeline.narration.pronounce import DIGITS, RULEBOOK, UNITS, read_int  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
TABLE = ROOT / "docs" / "PRONUNCIATION_LEDGER.md"
SOURCE_REPO = "doroper98/sci_short"
EVIDENCE = {"heard": "YK님이 듣고 말씀하심", "dictionary": "사전 확인 기록 있음", "rule": "표준발음법 조항", "used": "편에서 쓴 것뿐"}
RECORDED_KEYS = {"write", "say", "kind", "evidence"}

_NATIVE_ONES = ("", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉")
_NATIVE_TENS = ("", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔")
_KEEP = re.compile(r"[^가-힣]")
_HAS_RIEUL = "".join(chr(c) for c in range(0xAC00, 0xD7A4) if (c - 0xAC00) % 28 == 8)
_NUMBER = re.compile(r"(?P<int>\d{1,3}(?:,\d{3})+|\d+)(?:\.(?P<frac>\d+))?")


class LedgerError(ValueError):
    pass


def load(path: Path | None = None) -> dict:
    return json.loads((path or RULEBOOK).read_text(encoding="utf-8"))


def check_shape(data: dict) -> list[str]:
    """원장 dict 의 꼴 문제 목록(없으면 []). 낱말(words)의 꼴은 pronounce.check_rulebook 이 본다. Pure function."""
    out = []
    for i, w in enumerate(data.get("words", [])):
        if w.get("evidence") not in EVIDENCE:
            out.append(f"words[{i}] {w.get('write')!r}: evidence 는 {sorted(EVIDENCE)} 가운데 하나")
    seen = set()
    for i, r in enumerate(data.get("recorded", [])):
        miss = RECORDED_KEYS - set(r)
        if miss:
            out.append(f"recorded[{i}] {r.get('write')!r}: {sorted(miss)} 가 없다")
            continue
        if r["evidence"] not in EVIDENCE:
            out.append(f"recorded[{i}] {r['write']!r}: evidence 는 {sorted(EVIDENCE)} 가운데 하나")
        if r.get("after") not in (None, "ㄹ"):
            out.append(f"recorded[{i}] {r['write']!r}: after 는 'ㄹ' 만 쓴다")
        key = (r["write"], r["say"], r.get("after"))
        if key in seen:
            out.append(f"recorded[{i}] {r['write']!r} → {r['say']!r}: 두 번 적혀 있다")
        seen.add(key)
    for i, r in enumerate(data.get("doubtful", [])):
        if not (r.get("write") and r.get("why") and r.get("options")):
            out.append(f"doubtful[{i}]: write·options·why 가 있어야 한다")
    return out


def native(n: int) -> list[str]:
    """1~99 의 고유어 수사(꾸밈꼴과 홀로 쓰는 꼴). 100 이상은 백 단위까지 한자어 + 나머지 고유어."""
    if n <= 0:
        return []
    if n >= 100:
        rest = n % 100
        return [read_int(n - rest) + x for x in native(rest)] if rest else []
    tens, ones = divmod(n, 10)
    out = [_NATIVE_TENS[tens] + _NATIVE_ONES[ones]]
    if n == 20:
        out.append("스무")
    if ones in (1, 2, 3, 4):
        out.append(_NATIVE_TENS[tens] + ("하나", "둘", "셋", "넷")[ones - 1])
    return out


def number_readings(token: str, after: str = "") -> list[str]:
    """숫자 한 개('1,024' · '0.7')의 가능한 읽기. after = 바로 뒤의 표시 텍스트(1만 → '만', 6월 → '유월')."""
    m = _NUMBER.fullmatch(token)
    if not m:
        return []
    n = int(m["int"].replace(",", ""))
    if m["frac"]:
        frac = [("영", "공") if c == "0" else (DIGITS[int(c)],) for c in m["frac"]]
        tails = [""]
        for opts in frac:
            tails = [t + o for t in tails for o in opts]
        return [read_int(n) + p + t for p in ("쩜", "점") for t in tails]
    out = [read_int(n), *native(n)]
    if len(m["int"]) > 1 and "," not in m["int"]:
        out.append("".join(DIGITS[int(c)] for c in m["int"]))
    nxt = after.lstrip()[:1]
    if n == 1 and nxt in ("만", "천", "백"):
        out.append("")
    if nxt == "월" and n in (6, 10):
        out.append("유" if n == 6 else "시")
    return out


@lru_cache(maxsize=8)
def _rules(blob: str) -> tuple:
    data = json.loads(blob)
    lit, rieul, latin = {}, {}, {}
    entries = [*data.get("words", []), *data.get("recorded", [])]
    entries += [{"write": d["write"], "say": o} for d in data.get("doubtful", []) for o in d["options"]]
    for e in entries:
        a, b = e["write"], e["say"]
        if re.search(r"[A-Za-z0-9=²*]", a):
            latin.setdefault(re.sub(r"\s+", "", a), []).append(_KEEP.sub("", b))
            continue
        ka, kb = _KEEP.sub("", a), _KEEP.sub("", b)
        if ka == kb or not kb:
            continue
        (rieul if e.get("after") == "ㄹ" else lit)[kb] = ka
    for u, k in UNITS.items():
        latin.setdefault(u, []).append(k)
    lit_re = re.compile("|".join(re.escape(k) for k in sorted(lit, key=len, reverse=True))) if lit else None
    ri_re = (re.compile(rf"(?<=[{_HAS_RIEUL}])(?:" + "|".join(re.escape(k) for k in sorted(rieul, key=len, reverse=True)) + ")")
             if rieul else None)
    lat_re = re.compile("|".join(re.escape(k) for k in sorted(latin, key=len, reverse=True)))
    return lit, lit_re, rieul, ri_re, latin, lat_re


def _canon(s: str, rules: tuple) -> str:
    """한글만 남기고, 원장의 발음 표기를 맞춤법 표기로 되돌린다(표시·발음 양쪽에 똑같이 쓴다)."""
    lit, lit_re, rieul, ri_re, _, _ = rules
    s = _KEEP.sub("", s)
    if lit_re:
        s = lit_re.sub(lambda m: lit[m.group(0)], s)
    if ri_re:
        s = ri_re.sub(lambda m: rieul[m.group(0)], s)
    return s


def _pattern(text: str, rules: tuple) -> re.Pattern:
    """표시 텍스트 → 원장으로 만들 수 있는 발음 텍스트(맞춤법으로 되돌린 꼴)의 정규식."""
    latin, lat_re = rules[4], rules[5]
    # 로마자 사이의 빈칸은 없애 'E = mc²' 와 'E=mc²' 를 같게 본다
    text = re.sub(r"(?<=[A-Za-z0-9²])\s*=\s*(?=[A-Za-z0-9])", "=", text)
    # 한글 조각은 숫자·로마자가 없는 전체를 한 번에 되돌린 뒤 자리를 다시 끼운다(조각 경계에서 어긋나지 않게)
    parts: list[tuple[str, object]] = []
    i, buf = 0, ""
    while i < len(text):
        m = lat_re.match(text, i)
        if m and not (m.group(0).isalpha() and text[i - 1:i].isascii() and text[i - 1:i].isalpha()):
            parts += [("ko", buf), ("alt", latin[m.group(0)])]
            buf, i = "", m.end()
            continue
        m = _NUMBER.match(text, i)
        if m:
            parts += [("ko", buf), ("alt", number_readings(m.group(0), text[m.end():]))]
            buf, i = "", m.end()
            continue
        if text[i] == "%":
            parts += [("ko", buf), ("alt", ["퍼센트"])]
            buf = ""
        elif re.match(r"[A-Za-z]", text[i]):
            parts += [("ko", buf), ("alt", ["\0"])]      # 원장에 없는 로마자 — 맞는 읽기가 없다
            buf = ""
        else:
            buf += text[i]
        i += 1
    parts.append(("ko", buf))
    out = ""
    for kind, v in parts:
        if kind == "ko":
            out += re.escape(_canon(v, rules))
        else:
            out += "(?:" + "|".join(re.escape(_canon(x, rules)) if x != "\0" else "\0" for x in v) + ")"
    return re.compile(out)


def explained(text: str, tts: str, data: dict) -> bool:
    rules = _rules(json.dumps(data, ensure_ascii=False, sort_keys=True))
    return bool(_pattern(text, rules).fullmatch(_canon(tts, rules)))


def missing(text: str, tts: str | None, data: dict) -> list[tuple[str, str]]:
    """원장으로 설명되지 않는 (맞춤법 표기, 발음 표기) 목록. 없으면 []. Pure function."""
    if tts is None or explained(text, tts, data):
        return []
    a, b = text.split(), tts.split()
    ka, kb = [_KEEP.sub("", x) or x for x in a], [_KEEP.sub("", x) or x for x in b]
    out = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, ka, kb, autojunk=False).get_opcodes():
        if op == "equal":
            continue
        ta, tb = a[i1:i2], b[j1:j2]
        # 앞 어절(발음 표기)을 함께 본다 — '볼 쑤'처럼 ㄹ 받침 뒤에서만 나는 소리는 앞 어절이 있어야 알 수 있다
        if len(ta) == len(tb):
            pairs = [(x, y, (b[j1 + k - 1] if j1 + k else "")) for k, (x, y) in enumerate(zip(ta, tb))]
        else:
            pairs = [(" ".join(ta), " ".join(tb), b[j1 - 1] if j1 else "")]
        out += [(x.strip(",.?!"), y.strip(",.?!")) for x, y, before in pairs
                if not explained(x, y, data) and not (before and explained(_KEEP.sub("", before) + " " + x, before + " " + y, data))]
    return out or [(text, tts)]


def scripts() -> list[Path]:
    return sorted(p for p in (ROOT / "episodes").glob("*/script.json") if p.parent.name != "_template")


def script_missing(path: Path, data: dict) -> list[tuple[str, str, str]]:
    d = json.loads(path.read_text(encoding="utf-8"))
    return [(s["id"], a, b) for s in d.get("sentences") or [] for a, b in missing(s["text"], s.get("tts"), data)]


# ── 나온 곳 ─────────────────────────────────────────────────────────────────────────────────────────────────────────

def _voices() -> dict[str, str]:
    """편 폴더 이름 → 완성본의 음성(엔진 · 목소리 · 빠르기)."""
    out = {}
    for t in sorted([*(ROOT / "finals").glob("*/timeline.json"), *(ROOT / "ig_remakes").glob("*/timeline.json")]):
        slug = t.parent.name.split("-", 1)[1]
        v = json.loads(t.read_text(encoding="utf-8")).get("voice")
        if v:
            out[slug] = v.split(" + ")[0]
    for d in (ROOT / "ig_remakes").glob("*-remake"):      # 인스타 판은 timeline 을 남기지 않는다. 두 판 모두 README 에 F1 ×1.15
        out.setdefault(d.name.split("-", 1)[1], "supertonic-3 F1 ×1.15")
    return out


def seen_of(entry: dict, corpus: list[tuple[str, str, str, str]], voices: dict[str, str]) -> list[dict]:
    """발음 표기가 tts 에 그대로 적힌 곳을 음성별로 모은다."""
    say, by = entry["say"], {}
    latin = bool(re.search(r"[A-Za-z0-9=²*]", entry["write"]))
    key = re.sub(r"\s+", "", say)
    ri = re.compile(rf"[{_HAS_RIEUL}]{re.escape(key)}") if entry.get("after") == "ㄹ" else None
    for slug, sid, text, tts in corpus:
        t = re.sub(r"\s+", "", tts)
        hit = ri.search(t) if ri else key in t
        if hit and latin:                      # AI 는 OpenAI 속의 AI 를 세지 않는다
            body = r"\s*".join(re.escape(c) for c in re.sub(r"\s+", "", entry["write"]))
            hit = bool(re.search(rf"(?<![A-Za-z0-9-]){body}(?![A-Za-z])", text))
        elif hit and not entry.get("after"):
            hit = re.sub(r"\s+", "", entry["write"]) in re.sub(r"\s+", "", text) or bool(re.search(r"\d", text))
        if hit:
            by.setdefault(voices.get(slug, "아직 합성 전이거나 기록 없음"), []).append(f"{slug}:{sid}")
    return [{"voice": v, "at": at} for v, at in by.items()]


def refresh(data: dict) -> dict:
    corpus = [(p.parent.name, s["id"], s["text"], s["tts"]) for p in scripts()
              for s in json.loads(p.read_text(encoding="utf-8")).get("sentences") or [] if s.get("tts")]
    voices = _voices()
    for e in [*data.get("words", []), *data.get("recorded", [])]:
        if e.get("seen_by_hand"):
            continue
        e["seen"] = seen_of(e, corpus, voices)
    for d in data.get("doubtful", []):
        d["seen"] = {o: [x for v in seen_of({"write": d["write"], "say": o, "after": d.get("after")}, corpus, voices) for x in v["at"]]
                     for o in d["options"]}
    return data


def _episodes(seen: list[dict]) -> str:
    slugs = list(dict.fromkeys(x.split(":")[0] for v in seen or [] for x in v["at"]))
    return f"{len(slugs)}편" if slugs else "—"


def table(data: dict) -> str:
    """원장 → 사람이 읽는 전체 목록(docs/PRONUNCIATION_LEDGER.md)."""
    esc = lambda s: str(s).replace("|", "\\|").replace("*", "\\*")  # noqa: E731
    out = ["# 발음 원장 전체 목록", "",
           "`config/pronunciation.json` 에서 만든 표입니다. 손으로 고치지 말고 원장을 고친 뒤 `python -m pipeline.narration.ledger --refresh` 를 돌립니다.",
           "규칙은 [PRONUNCIATION.md](PRONUNCIATION.md)에 있습니다.", "",
           "근거: " + " / ".join(EVIDENCE.values()) + ". 제작 세션은 소리를 듣지 못합니다. 'YK님이 듣고 말씀하심'이 아닌 것은 모두 귀로 확인되지 않았습니다.", "",
           "## 1. 저절로 바뀌는 것", ""]
    dp = data.get("decimal_point")
    if dp:
        out += [f"- 소수점: 점 → {dp['say']}, 앞뒤를 띄어 읽음(109.5 → 백구 쩜 오). {EVIDENCE['heard']}", ""]
    out += ["| 표기 | 발음 | 갈래 | 근거 | 설명 | 쓴 편 |", "|---|---|---|---|---|---|"]
    for w in data["words"]:
        out.append(f"| {esc(w['write'])} | {esc(w['say'])} | {w.get('kind', '')} | {EVIDENCE[w['evidence']]} | {esc(w.get('basis', ''))} | {_episodes(w.get('seen'))} |")
    out += ["", "## 2. 적어 두기만 하는 것(대본에서 자리를 보고 씀)", ""]
    kinds = list(dict.fromkeys(r["kind"] for r in data["recorded"]))
    for k in kinds:
        out += [f"### {k}", "", "| 표기 | 발음 | 근거 | 설명 | 쓴 편 |", "|---|---|---|---|---|"]
        for r in data["recorded"]:
            if r["kind"] == k:
                w = ("(ㄹ 받침 뒤) " if r.get("after") else "") + r["write"]
                out.append(f"| {esc(w)} | {esc(r['say'])} | {EVIDENCE[r['evidence']]} | {esc(r.get('basis', ''))} | {_episodes(r.get('seen'))} |")
        out.append("")
    out += ["## 3. 숫자 읽기 규칙", ""] + [f"- {x}" for x in data.get("number_rules", [])]
    out += ["", "## 4. 귀로 확인이 필요한 것", "", "| 표기 | 갈리는 발음 | 까닭 |", "|---|---|---|"]
    for d in data.get("doubtful", []):
        opts = " / ".join(f"{o}({len(d.get('seen', {}).get(o, []))}곳)" for o in d["options"])
        out.append(f"| {esc(d['write'])} | {esc(opts)} | {esc(d['why'])} |")
    return "\n".join(out) + "\n"


def save(data: dict, path: Path | None = None) -> None:
    """한 항목을 한 줄로 적는다(두 작업이 함께 고칠 때 덜 부딪히게)."""
    lines = []
    for k, v in data.items():
        if isinstance(v, list) and v and isinstance(v[0], dict):
            body = ",\n".join("    " + json.dumps(x, ensure_ascii=False) for x in v)
            lines.append(f"  {json.dumps(k, ensure_ascii=False)}: [\n{body}\n  ]")
        elif isinstance(v, list):
            body = ",\n".join("    " + json.dumps(x, ensure_ascii=False) for x in v)
            lines.append(f"  {json.dumps(k, ensure_ascii=False)}: [\n{body}\n  ]" if v else f"  {json.dumps(k)}: []")
        else:
            lines.append(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}")
    (path or RULEBOOK).write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf-8")


def add_missing(data: dict, found: list[tuple[str, str, str, str]], today: str | None = None) -> int:
    """(편, 문장, 표기, 발음) 목록을 recorded 에 '아직 분류 안 함' · 쓰임으로 더한다 → 더한 수."""
    today = today or datetime.now(timezone(timedelta(hours=9))).date().isoformat()
    have = {(r["write"], r["say"]) for r in data["recorded"]}
    n = 0
    for slug, sid, a, b in found:
        if (a, b) in have:
            continue
        have.add((a, b))
        data["recorded"].append({"write": a, "say": b, "kind": "아직 분류 안 함", "evidence": "used", "added": today,
                                 "basis": f"{slug} {sid} 의 대본에서 저절로 옮김. 표준 발음 확인 전"})
        n += 1
    return n


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="대본에 적은 발음이 발음 원장에 있는지 점검")
    ap.add_argument("--script", action="append", default=[])
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--add", action="store_true", help="빠진 것을 원장에 적는다")
    ap.add_argument("--refresh", action="store_true", help="나온 곳과 전체 목록 문서를 다시 만든다")
    ap.add_argument("--github", action="store_true", help="GitHub Actions 경고 줄로 알린다(실패로 만들지 않음)")
    ap.add_argument("--strict", action="store_true", help="빠진 것이 있으면 종료 코드 1")
    a = ap.parse_args(argv)
    data = load()
    bad = check_shape(data)
    if bad:
        print("발음 원장의 꼴이 틀렸습니다:\n  " + "\n  ".join(bad), file=sys.stderr)
        return 2
    paths = scripts() if a.all else [Path(p) for p in a.script]
    found = [(p.resolve().parent.name, *m) for p in paths for m in script_missing(p, data)]
    for slug, sid, x, y in found:
        msg = f"발음 원장에 없음 {slug} {sid}: {x} → {y}"
        print(f"::warning title=발음 원장::{msg}" if a.github else msg)
    if a.all and not (a.add or a.refresh) and (not TABLE.is_file() or TABLE.read_text(encoding="utf-8") != table(data)):
        msg = "docs/PRONUNCIATION_LEDGER.md 가 원장과 다릅니다. python -m pipeline.narration.ledger --refresh"
        print(f"::warning title=발음 원장::{msg}" if a.github else msg)
    if paths:
        print(f"대본 {len(paths)}개 점검, 원장에 없는 발음 {len(found)}개")
    if found and a.add:
        print(f"원장에 {add_missing(data, found)}개를 적었습니다. 갈래와 근거를 확인해 주세요.")
    if a.add or a.refresh:
        refresh(data)
        save(data)
        TABLE.write_text(table(data), encoding="utf-8")
        found = [] if a.add else found
    return 1 if (found and a.strict) else 0


if __name__ == "__main__":
    raise SystemExit(main())
