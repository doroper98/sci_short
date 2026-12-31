"""맨 끝 감성 문장의 목소리(soft.py) — 2026-12-31 사용자 "3+플러스 의문문으로"."""
import dataclasses
import json

import numpy as np
import pytest

from pipeline.narration import prosody, soft, voice_config as vc
from pipeline.narration.script_schema import validate_script

BASE = [{"id": "s1", "scene": "a", "text": "얼음은 물 위에 뜹니다."}, {"id": "s2", "scene": "a", "text": "물고기들은 봄을 기다립니다.", "tone": "soft"},
        {"id": "s3", "scene": "a", "text": "우리도 잠시 기다려도 괜찮지 않을까요?", "tone": "soft"}]


def _script(sents):
    return validate_script({"title": "t", "language": "ko", "sentences": sents})


def test_gaps_fill_only_what_the_script_left_open():
    r = vc.load_voice_config().soft
    sc = soft.with_gaps(_script(BASE), r)
    assert [s.gap for s in sc.sentences] == [r.gap_before_sec, r.gap_between_sec, None]
    own = soft.with_gaps(_script([{**BASE[0], "gap": 2.2}, *BASE[1:]]), r)
    assert own.sentences[0].gap == 2.2


def test_only_soft_sentences_get_another_voice_setting():
    c = vc.load_voice_config()
    v = soft.voice_for(c)
    assert v.supertonic == dataclasses.replace(c.supertonic, speed=c.soft.speed)          # 목소리·반복·후보 수는 그대로
    assert (v.final_fall.suffix, v.final_fall.semitones) == ("니다", c.soft.fall_semitones)
    assert prosody.span_start_index("괜찬치 않을까요?", v.final_fall) is None                  # 물음 끝은 손대지 않는다
    assert c.supertonic.speed == 1.15 and c.final_fall.semitones == 6.0


def test_gain_follows_the_body_level():
    r = vc.load_voice_config().soft
    t = np.arange(44100) / 44100
    tone = np.sin(2 * np.pi * 200 * t)
    a = {"s1": 0.5 * tone, "s2": 0.1 * tone}
    g = soft.gains(a, ["s2"], r)["s2"]
    assert 20 * np.log10(soft.speech_rms(a["s2"] * g) / soft.speech_rms(a["s1"])) == pytest.approx(r.gain_db, abs=0.01)


def test_shelf_cuts_highs_and_leaves_lows():
    pytest.importorskip("scipy")
    r = vc.load_voice_config().soft
    t = np.arange(44100) / 44100
    db = lambda f: 20 * np.log10(np.std(soft.shelf(np.sin(2 * np.pi * f * t), r)[4410:]) / np.std(np.sin(2 * np.pi * f * t)[4410:]))  # noqa: E731
    assert abs(db(300)) < 0.1 and db(14000) == pytest.approx(r.shelf_db, abs=0.3)


@pytest.mark.parametrize("bad", [{"speed": 0.2}, {"gain_db": 3}, {"extra": 1}])
def test_bad_soft_values_are_refused(tmp_path, bad):
    good = dataclasses.asdict(vc.load_voice_config().soft)
    o = tmp_path / "o.json"
    o.write_text(json.dumps({"soft": {**good, **bad}}))
    with pytest.raises(vc.VoiceConfigError):
        vc.load_voice_config(overrides_path=o)
