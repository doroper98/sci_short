"""narration script.json(v1) 검증.

    {"title": "…", "language": "ko", "lead_sec": 1.0, "tail_sec": 0.8, "scene_lead_sec": 0.4, "default_gap_sec": 0.6,
     "sentences": [{"id": "s01", "scene": "hook", "text": "표시용 문장입니다.", "tts": "선택: 발음용 문장입니다.", "gap": 0.8}]}

- 모르는 키는 오류(오타가 조용히 무시되지 않게). 주석이 필요하면 "notes"(문자열) 를 쓴다.
- id·scene 은 파일 이름에 들어가므로 [A-Za-z0-9_-] 만. id 는 유일, 같은 scene 의 문장은 연속해야 한다.
- lead_sec·tail_sec·scene_lead_sec·default_gap_sec 는 생략하면 1.0·0.8·0.4·0.6.
- 첫 문장은 '오늘'로 시작하지 않고 '오늘은'을 담지 않는다(opener_problems, 2026-11-17 사용자 "영상 시작할때 \"오늘은\"을 빼자.
  규칙에 넣어"). 형식 검증(validate_script)과 따로 두어 옛 대본도 읽을 수는 있게 하고, 합성(narrate)과 완성본 검사(validate)가 막는다.
- 문장의 "tone": "soft"(선택) = 맨 끝의 감성 문장(2026-12-31). 맨 끝에 이어진 한두 문장에만 쓸 수 있고, 부드러운 목소리로 읽는다(soft.py).
  2027-01-02 부터 일반 과학 편에는 쓰지 않는다(느낌 자체가 주제인 편만의 예외). 이 표시가 없는 것이 기본이다.
- "opener": "familiar"(선택) = 2026-12-26 뒤에 대본을 쓰는 편. 첫 문장은 아는 것에 빗댄 놀라운 사실(평서문), 둘째 문장이 그
  편의 물음이고 둘이 합쳐 OPENER_MAX_SYLLABLES 음절 이하여야 한다(familiar_opener_problems). 이 키가 없는 옛 대본은 이 점검을 받지 않는다.
"""

from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

TOP_KEYS = {"title", "language", "lead_sec", "tail_sec", "scene_lead_sec", "default_gap_sec", "sentences", "notes", "opener"}
OPENER_FAMILIAR = "familiar"
OPENERS = (OPENER_FAMILIAR,)
# 시작 두 문장의 발음 음절 합(제작 세션의 제안, 2026-12-26). 45 면 F1 ×1.15 로 물음이 약 7초에 끝난다. 45 를 넘으면 알리고, 50 을
# 넘으면(약 8초) 막는다.
OPENER_GOAL_SYLLABLES = 45
OPENER_MAX_SYLLABLES = 50
SENTENCE_KEYS = {"id", "scene", "text", "tts", "gap", "tone", "notes"}
TONES = ("soft",)
SOFT_MAX_SENTENCES = 2
DEFAULTS = {"lead_sec": 1.0, "tail_sec": 0.8, "scene_lead_sec": 0.4, "default_gap_sec": 0.6}
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


class ScriptError(ValueError):
    def __init__(self, errors: list[str]):
        self.errors = errors
        super().__init__("script.json 오류 " + str(len(errors)) + "건:\n  " + "\n  ".join(errors))


@dataclass(frozen=True)
class Sentence:
    id: str
    scene: str
    text: str
    tts: Optional[str]
    gap: Optional[float]
    tone: Optional[str] = None        # "soft" = 맨 끝의 감성 문장(2026-12-31)


@dataclass(frozen=True)
class Script:
    title: str
    language: str
    lead_sec: float
    tail_sec: float
    scene_lead_sec: float
    default_gap_sec: float
    sentences: tuple[Sentence, ...]
    opener: Optional[str] = None      # "familiar" = 아는 것에 빗댄 사실 → 물음(2026-12-26). None = 그 전 형식

    def gap_of(self, s: Sentence) -> float:
        return self.default_gap_sec if s.gap is None else s.gap

    def scene_order(self) -> list[str]:
        out: list[str] = []
        for s in self.sentences:
            if not out or out[-1] != s.scene:
                out.append(s.scene)
        return out


def _num(v, where: str, errs: list[str]) -> Optional[float]:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or v < 0:
        errs.append(f"{where}: 0 이상의 숫자여야 한다 (지금 {v!r})")
        return None
    return float(v)


def validate_script(d: object) -> Script:
    errs: list[str] = []
    if not isinstance(d, dict):
        raise ScriptError(["최상위는 객체여야 한다"])
    if "segments" in d:
        errs.append("옛 'segments' 형식은 받지 않는다 — 'sentences' 를 쓴다")
    for k in sorted(set(d) - TOP_KEYS):
        errs.append(f"모르는 최상위 키 {k!r} (허용: {sorted(TOP_KEYS)})")
    title = d.get("title")
    if not isinstance(title, str) or not title.strip():
        errs.append("title: 비어 있지 않은 문자열")
    if d.get("language") != "ko":
        errs.append(f"language: 'ko' 여야 한다 (지금 {d.get('language')!r})")
    opener = d.get("opener")
    if opener is not None and opener not in OPENERS:
        errs.append(f"opener: 생략하거나 {list(OPENERS)} 가운데 하나 (지금 {opener!r})")
    nums = {k: _num(d.get(k, v), k, errs) for k, v in DEFAULTS.items()}
    sents_raw = d.get("sentences")
    sents: list[Sentence] = []
    if not isinstance(sents_raw, list) or not sents_raw:
        errs.append("sentences: 비어 있지 않은 배열")
        sents_raw = []
    seen: set[str] = set()
    for n, s in enumerate(sents_raw):
        w = f"sentences[{n}]"
        if not isinstance(s, dict):
            errs.append(f"{w}: 객체여야 한다")
            continue
        for k in sorted(set(s) - SENTENCE_KEYS):
            errs.append(f"{w}: 모르는 키 {k!r} (허용: {sorted(SENTENCE_KEYS)})")
        sid, scene, text, tts, gap = s.get("id"), s.get("scene"), s.get("text"), s.get("tts"), s.get("gap")
        if not isinstance(sid, str) or not ID_RE.match(sid):
            errs.append(f"{w}.id: [A-Za-z0-9_-] 1~64자 (지금 {sid!r})")
        elif sid in seen:
            errs.append(f"{w}.id: 중복 {sid!r}")
        else:
            seen.add(sid)
        if not isinstance(scene, str) or not ID_RE.match(scene):
            errs.append(f"{w}.scene: [A-Za-z0-9_-] 1~64자 (지금 {scene!r})")
        if not isinstance(text, str) or not text.strip():
            errs.append(f"{w}.text: 비어 있지 않은 문자열")
        if tts is not None and (not isinstance(tts, str) or not tts.strip()):
            errs.append(f"{w}.tts: 생략하거나 비어 있지 않은 문자열")
        g = None if gap is None else _num(gap, f"{w}.gap", errs)
        tone = s.get("tone")
        if tone is not None and tone not in TONES:
            errs.append(f"{w}.tone: 생략하거나 {list(TONES)} 가운데 하나 (지금 {tone!r})")
        sents.append(Sentence(str(sid), str(scene), str(text).strip() if isinstance(text, str) else "",
                              tts.strip() if isinstance(tts, str) else None, g, tone if tone in TONES else None))
    # 감성 문장은 맨 끝에 이어진 한두 문장뿐
    soft = [k for k, s in enumerate(sents) if s.tone == "soft"]
    if soft and (len(soft) > SOFT_MAX_SENTENCES or soft != list(range(len(sents) - len(soft), len(sents))) or len(soft) == len(sents)):
        errs.append(f'"tone": "soft" 는 결론 뒤 맨 끝의 한두 문장에만 쓴다 (지금 {[sents[k].id for k in soft]})')
    # 같은 scene 은 연속
    closed: set[str] = set()
    prev = None
    for s in sents:
        if s.scene != prev:
            if s.scene in closed:
                errs.append(f"scene {s.scene!r} 의 문장이 연속하지 않는다({s.id}) — 장면은 한 덩어리여야 한다")
            if prev is not None:
                closed.add(prev)
            prev = s.scene
    if errs:
        raise ScriptError(errs)
    return Script(title=title.strip(), language="ko", sentences=tuple(sents), opener=opener, **nums)  # type: ignore[arg-type]


# 2026-11-17 사용자: "영상 시작할때 \"오늘은\"을 빼자. 규칙에 넣어". 2026-11-13 결정("1,2다 적용해")으로 첫 문장은 이미
# 그 편의 물음이지만, 손으로 막는 것이 없었다. '오늘날'은 다른 말이라 막지 않는다.
OPENER_BANNED_START = re.compile(r"^\s*[\"'“‘(]*\s*오늘(?!날)")
OPENER_BANNED_WORD = "오늘은"


def opener_problems(first_text: str | None, first_tts: str | None = None) -> list[str]:
    """첫 문장(표시 text 와 발음 tts)에서 '오늘' 시작·'오늘은'을 찾는다. 문제가 없으면 []. Pure function."""
    out = []
    for kind, t in (("text", first_text), ("tts", first_tts)):
        if not t:
            continue
        if OPENER_BANNED_START.match(t) or OPENER_BANNED_WORD in t:
            out.append(f"첫 문장 {kind} 에 '오늘은'이 있다({t[:40]!r}) — 영상 시작에 '오늘은'을 쓰지 않는다"
                       " (2026-11-17 사용자 규칙). 시작 문장 규칙은 SKILL.md 1·2단계")
    return out


def spoken_syllables(text: str | None) -> int:
    """발음 음절 수의 어림: 한글 음절 + 숫자 한 글자씩(발음 텍스트 tts 에는 숫자가 없어 정확하다). Pure function."""
    return len(re.findall(r"[가-힣0-9]", text or ""))


def opener_syllables(sentences: list[tuple[str | None, str | None, str | None]]) -> int:
    """(scene, text, tts) 목록의 첫 두 문장을 읽는 음절 수. Pure function."""
    return sum(spoken_syllables(tts or text) for _, text, tts in sentences[:2])


def is_question(text: str | None) -> bool:
    """물음표로 끝나는 문장인가(닫는 따옴표·괄호는 무시). Pure function."""
    return bool(text) and text.strip().rstrip("\"'”’)").endswith("?")


# 2026-12-26 사용자: "영상에 가끔 이렇게 너무 밑도 끝도 없는 질문으로 시작하는 영상이 많아." → "그래. 좋아. 만약이 어울리는 곳에는
# 만약, 그런데가 어울리는 곳은 그런데, 혹시, 어쩌면, 등 다른 다양한 접속사를 쓰면서 시작하되 불친절한걸 좀 친절한 질문으로
# 시작해도 좋을듯". 순서(평서문 → 물음)와 길이만 기계로 본다. 첫 문장의 대비가
# 놀라운지, 빗댄 것을 누구나 아는지, 접속사가 어울리는지는 대본 검수가 본다.
def familiar_opener_problems(sentences: list[tuple[str | None, str | None, str | None]]) -> list[str]:
    """(scene, text, tts) 목록 → '아는 것에 빗댄 사실 → 물음' 시작의 문제. 문제가 없으면 []. Pure function."""
    where = '"opener": "familiar"(2026-12-26, SKILL.md 1·2단계)'
    if len(sentences) < 2:
        return [f"{where}: 문장이 둘 이상이어야 한다(아는 것에 빗댄 사실 한 문장 + 물음 한 문장)"]
    (sc1, t1, tts1), (sc2, t2, tts2) = sentences[0], sentences[1]
    out = []
    if is_question(t1):
        out.append(f"{where}: 첫 문장이 물음이다({(t1 or '')[:40]!r}) — 아는 것에 빗댄 놀라운 사실을 평서문으로 먼저 말한다")
    if not is_question(t2):
        out.append(f"{where}: 둘째 문장이 물음이 아니다({(t2 or '')[:40]!r}) — 첫 문장 바로 뒤에 그 편의 물음을 둔다")
    if sc1 != sc2:
        out.append(f"{where}: 첫 두 문장의 장면이 다르다({sc1!r}, {sc2!r}) — 같은 훅 장면에 둔다")
    n = opener_syllables(sentences)
    if n > OPENER_MAX_SYLLABLES:
        out.append(f"{where}: 시작 두 문장이 {n}음절이다 — {OPENER_MAX_SYLLABLES}음절 이하로 줄여 물음이 약 7초에 끝나게 한다(목표 {OPENER_GOAL_SYLLABLES})")
    out += [p.replace("첫 문장", "둘째 문장", 1) for p in opener_problems(t2, tts2)]
    return out


def script_opener_problems(script: "Script") -> list[str]:
    if not script.sentences:
        return []
    s = script.sentences[0]
    out = opener_problems(s.text, s.tts)
    if script.opener == OPENER_FAMILIAR:
        out += familiar_opener_problems([(x.scene, x.text, x.tts) for x in script.sentences[:2]])
    return out


def load_script(path: Path) -> Script:
    try:
        d = json.loads(Path(path).read_text(encoding="utf-8"))
    except json.JSONDecodeError as ex:
        raise ScriptError([f"JSON 문법 오류: {ex}"]) from ex
    return validate_script(d)
