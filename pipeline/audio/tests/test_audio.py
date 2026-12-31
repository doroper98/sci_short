"""pytest pipeline/audio/tests  (venv: pipeline/audio/requirements.txt)"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest
import soundfile as sf

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "pipeline" / "audio"))
sys.path.insert(0, str(ROOT / "pipeline" / "render" / "tests"))
import make_fixture  # noqa: E402
import mix as mixmod  # noqa: E402
import sfx  # noqa: E402

FIXTURE = ROOT / "pipeline" / "render" / "tests" / "fixtures" / "timeline.sample.json"


@pytest.fixture()
def tl() -> dict:
    return json.loads(FIXTURE.read_text())


def onset(x: np.ndarray, thresh=1e-4) -> float:
    m = np.abs(x).max(axis=1) if x.ndim > 1 else np.abs(x)
    return int(np.argmax(m > thresh)) / sfx.SR


def test_resolve_at_grammar(tl):
    s3 = next(s for s in tl["sentences"] if s["id"] == "s03")
    mech = next(s for s in tl["scenes"] if s["id"] == "mechanism")
    assert sfx.resolve_at(3.25, tl) == 3.25
    assert sfx.resolve_at("s03", tl) == s3["start"]
    assert sfx.resolve_at("s03:end", tl) == s3["end"]
    assert sfx.resolve_at(["s03", 0.4], tl) == pytest.approx(s3["start"] + 0.4)
    assert sfx.resolve_at({"scene": "mechanism", "p": 0.5}, tl) == pytest.approx((mech["start"] + mech["end"]) / 2)
    i = "".join(c["c"] for c in s3["chars"]).index("수소 결합")
    assert sfx.resolve_at({"sentence": "s03", "word": "수소 결합", "offset": 0.1}, tl) == pytest.approx(s3["chars"][i]["start"] + 0.1)
    with pytest.raises(ValueError):
        sfx.resolve_at("zzz", tl)


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_js_python_reference_parity(tl):
    """The picture (timeline.mjs) and the sound (sfx.py) must resolve the same refs to the same seconds."""
    refs = [7.5, "s02", "s04:end", "hook:mid", ["s05", 0.15], {"scene": "close", "p": 0.25, "offset": -0.1},
            {"sentence": "s03", "word": "수소 결합"}, {"sentence": "s04", "word": "빈 공간", "offset": 0.05}]
    js = ("import {loadTimeline} from %s; const tl = loadTimeline(%s); const refs = JSON.parse(process.argv[1]);"
          "console.log(JSON.stringify(refs.map(r => tl.at(r))));") % (
        json.dumps((ROOT / "pipeline/render/timeline.mjs").as_uri()), json.dumps(str(FIXTURE)))
    out = subprocess.run(["node", "--input-type=module", "-e", js, json.dumps(refs, ensure_ascii=False)],
                         capture_output=True, text=True, check=True, cwd=ROOT / "pipeline" / "render")
    js_times = json.loads(out.stdout)
    py_times = [sfx.resolve_at(r, tl) for r in refs]
    assert js_times == pytest.approx(py_times, abs=1e-9)


def test_event_onsets_land_on_resolved_time(tmp_path, tl):
    t_tick = sfx.resolve_at(["s03", 0.4], tl)
    t_noise = sfx.resolve_at({"sentence": "s04", "word": "빈 공간"}, tl)
    for kind, at, params, expect in [
        ("tick", ["s03", 0.4], {"gain_db": -6}, t_tick),
        ("noise", {"sentence": "s04", "word": "빈 공간"}, {"gain_db": -6, "attack": 0.0005}, t_noise),
        ("tone", 2.0, {"gain_db": -6, "attack": 0.001}, 2.0),
        ("whoosh", 5.0, {"gain_db": -6, "dur": 0.4}, 5.0),
        ("swell", "s05", {"gain_db": -6}, sfx.resolve_at("s05", tl)),
    ]:
        sound = tmp_path / f"{kind}.json"
        sound.write_text(json.dumps({"events": [{"id": kind, "at": at, "kind": kind, "params": params}]}))
        out = tmp_path / f"{kind}.wav"
        rep = sfx.render_sfx(sound, FIXTURE, out)
        x, sr = sf.read(out)
        assert sr == 48000 and x.shape == (round(tl["duration"] * sr), 2)
        assert rep["events"][0]["time"] == pytest.approx(expect, abs=1e-4)
        # first audible sample within 2 ms after the event time (whoosh/swell ramp in slowly: allow 60 ms)
        tol = 0.06 if kind in ("whoosh", "swell") else 0.002
        assert expect - 1 / sr <= onset(x) <= expect + tol, (kind, onset(x), expect)


def test_repeat_interval_and_ambient_toggle(tmp_path, tl):
    sound = tmp_path / "s.json"
    sound.write_text(json.dumps({"events": [{"id": "r", "at": 3.0, "kind": "tick", "params": {"repeat": 3, "interval": 0.25, "decay": 0.01}}],
                                 "ambient": {"enabled": True, "seed": 3, "gain_db": -30}}))
    rep = sfx.render_sfx(sound, FIXTURE, tmp_path / "fx.wav", tmp_path / "amb.wav")
    assert rep["events"][0]["onsets"] == pytest.approx([3.0, 3.25, 3.5])
    amb, _ = sf.read(tmp_path / "amb.wav")
    assert 0 < np.abs(amb).max() <= 10 ** (-30 / 20) + 1e-6
    # same seed → identical ambient; --no-music → no file
    sfx.render_sfx(sound, FIXTURE, tmp_path / "fx2.wav", tmp_path / "amb2.wav")
    assert np.array_equal(amb, sf.read(tmp_path / "amb2.wav")[0])
    rep3 = sfx.render_sfx(sound, FIXTURE, tmp_path / "fx3.wav", tmp_path / "amb3.wav", no_music=True)
    assert rep3["ambient_wav"] is None and not (tmp_path / "amb3.wav").exists()


def test_mix_ducks_bed_under_speech(tmp_path, tl):
    make_fixture.write_outputs(tl, tmp_path)  # synthetic narration.wav (44.1 kHz)
    n = round(tl["duration"] * 48000)
    t = np.arange(n) / 48000
    bed = np.stack([0.1 * np.sin(2 * np.pi * 300 * t)] * 2, axis=1)
    sf.write(tmp_path / "amb.wav", bed.astype(np.float32), 48000, subtype="FLOAT")
    sf.write(tmp_path / "fx.wav", bed.astype(np.float32), 48000, subtype="FLOAT")
    # isolate the bed by mixing against silent narration
    silent = tmp_path / "silent.wav"
    sf.write(silent, np.zeros(round(tl["duration"] * 44100), dtype=np.float32), 44100)
    rep = mixmod.mix(silent, tmp_path / "fx.wav", FIXTURE, tmp_path / "mix.wav", ambient=tmp_path / "amb.wav",
                     music_duck_db=12, sfx_duck_db=6, quiet=True)
    m, sr = sf.read(tmp_path / "mix.wav")
    assert sr == 48000 and m.shape[1] == 2
    rms = lambda a, b: float(np.sqrt(np.mean(m[round(a * sr):round(b * sr), 0] ** 2)))
    s3 = next(s for s in tl["sentences"] if s["id"] == "s03")
    inside = rms(s3["start"] + 0.5, s3["end"] - 0.3)
    outside = rms(0.1, tl["sentences"][0]["start"] - 0.4)         # before the first sentence, beyond the pre-ramp
    expect = (10 ** (-12 / 20) + 10 ** (-6 / 20)) / 2               # amb + fx, each 0.1 amplitude, relative
    assert inside / outside == pytest.approx(expect, rel=0.02)
    # ramp: halfway through the 0.25 s pre-roll the duck is half applied (in dB)
    d = mixmod.duck_curve(n, [(s3["start"], s3["end"])], 0.25, 0.3)
    assert d[round((s3["start"] - 0.125) * 48000)] == pytest.approx(0.5, abs=0.01)
    assert d[round((s3["end"] + 0.31) * 48000)] == 0
    assert rep["master_peak"] <= 0.97 + 1e-6


def test_mix_levels_with_real_fixture_narration(tmp_path, tl):
    make_fixture.write_outputs(tl, tmp_path)
    rep = mixmod.mix(tmp_path / "narration.wav", None, FIXTURE, tmp_path / "mix.wav", quiet=True)
    assert rep["narration_peak"] == pytest.approx(0.8, abs=1e-3)
    assert rep["master_peak"] <= 0.97 + 1e-6
    assert rep["duration"] == pytest.approx(tl["duration"], abs=1 / 48000)


def test_loop_to_and_load_music(tmp_path):
    import numpy as np, soundfile as sf
    from pipeline.audio import mix as M
    sr = M.SR
    x = np.stack([np.sin(2 * np.pi * 220 * np.arange(sr * 3) / sr)] * 2, 1) * 0.5   # 3 s stereo tone
    y = M.loop_to(x.copy(), sr * 10, 1.0)
    assert y.shape == (sr * 10, 2) and np.isfinite(y).all()
    p = tmp_path / "m.wav"; sf.write(p, x, sr)
    z = M.load_music(p, sr * 8, 0.0, 1.0, 2.0, 1.0)
    assert z.shape == (sr * 8, 2) and abs(float(np.max(np.abs(z))) - 1.0) < 1e-6
    assert abs(z[0]).max() < 1e-3 and abs(z[-1]).max() < 1e-3        # faded in and out


def test_music_can_leave_before_the_end(tmp_path):
    """The closing seconds can belong to the scene's own sound: with end_sec the music is gone by then, after its usual fade."""
    import numpy as np, soundfile as sf
    from pipeline.audio import mix as M
    sr = M.SR
    p = tmp_path / "m.wav"
    sf.write(p, np.random.default_rng(3).normal(0, 0.1, (sr * 3, 2)), sr)
    z = M.load_music(p, sr * 8, 0.0, 0.0, 2.0, 1.0, end_sec=5.0)
    rms = lambda a, b: float(np.sqrt(np.mean(z[round(a * sr):round(b * sr)] ** 2)))
    assert len(z) == sr * 8 and np.all(z[5 * sr:] == 0)
    assert rms(4.5, 5.0) < 0.3 * rms(1.0, 2.5) and rms(2.5, 3.0) > 0.7 * rms(1.0, 2.5)


def test_music_bed_is_measured_only_where_it_plays(tmp_path):
    """Speech after the music has left must not make the audible music louder (Codex review of #370)."""
    import json, numpy as np, soundfile as sf
    from pipeline.audio import mix as M
    sr = M.SR; n = sr * 20
    t = np.arange(n) / sr
    sf.write(tmp_path / "n.wav", np.where((t > 1) & (t < 19), np.sin(2 * np.pi * 180 * t) * 0.6, 0.0), sr)
    sf.write(tmp_path / "m.wav", np.stack([np.sin(2 * np.pi * 330 * t)] * 2, 1) * 0.9, sr)
    (tmp_path / "tl.json").write_text(json.dumps({"duration": 20.0, "sentences": [{"start": 1.0, "end": 19.0}]}))
    kw = dict(music=tmp_path / "m.wav", music_credit="test", music_under_db=20.0, music_fade_out=1.0, quiet=True)
    whole = M.mix(tmp_path / "n.wav", None, tmp_path / "tl.json", tmp_path / "a.wav", **kw)["music"]
    early = M.mix(tmp_path / "n.wav", None, tmp_path / "tl.json", tmp_path / "b.wav", music_end_sec=5.0, **kw)["music"]
    assert abs(20 * np.log10(early["gain_applied"] / whole["gain_applied"])) < 0.5
    assert abs(early["measured_under_narration_db"] + 20.0) < 0.3


def test_music_sits_under_narration(tmp_path):
    import json, numpy as np, soundfile as sf
    from pipeline.audio import mix as M
    sr = M.SR; n = sr * 6
    t = np.arange(n) / sr
    voice = np.where((t > 1) & (t < 3), np.sin(2 * np.pi * 180 * t) * 0.6, 0.0)
    sf.write(tmp_path / "n.wav", voice, sr)
    sf.write(tmp_path / "m.wav", np.stack([np.sin(2 * np.pi * 330 * t)] * 2, 1) * 0.9, sr)
    tl = {"duration": 6.0, "sentences": [{"start": 1.0, "end": 3.0}]}
    (tmp_path / "tl.json").write_text(json.dumps(tl))
    rep = M.mix(tmp_path / "n.wav", None, tmp_path / "tl.json", tmp_path / "mix.wav", music=tmp_path / "m.wav",
                music_credit="test", music_under_db=12.0, music_duck_db=6.0, quiet=True)
    assert abs(rep["music"]["measured_under_narration_db"] + 12.0) < 0.3
    assert rep["music"]["credit"] == "test"


def test_chirp_follows_frequency_table(tmp_path, tl):
    """kind 'chirp': piecewise-linear f and amp from a points table, phase-continuous, placed at the event time."""
    pts = [[0.0, 100.0, 0.5], [0.5, 200.0, 1.0], [1.0, 200.0, 1.0], [1.2, 200.0, 0.0]]
    x = sfx.v_chirp({"points": pts}, 0)
    assert len(x) == round(1.2 * sfx.SR)
    assert np.abs(x).max() <= 1.0 + 1e-9
    seg = lambda a, b: x[round(a * sfx.SR): round(b * sfx.SR)]
    crossings = lambda y: int(np.sum(np.signbit(y[1:]) != np.signbit(y[:-1])))
    assert abs(crossings(seg(0.6, 0.9)) - 2 * 200 * 0.3) <= 2           # 200 Hz plateau
    # rising glide 100→200 Hz over 0.5 s: mean 150 Hz → about 150 cycles·2 crossings·0.5 s
    assert abs(crossings(seg(0.0, 0.5)) - 2 * 150 * 0.5) <= 3
    # phase continuity: no sample-to-sample jump larger than the max slope of a 200 Hz sine at amp 1
    assert np.abs(np.diff(x)).max() <= 2 * np.pi * 200 / sfx.SR * 1.05
    # amplitude follows the table (0.5 at start → 1.0 on the plateau)
    assert np.abs(seg(0.02, 0.06)).max() == pytest.approx(0.52, abs=0.04)
    assert np.abs(seg(0.7, 0.8)).max() == pytest.approx(1.0, abs=0.02)
    # placed at the resolved time like every other kind
    sound = tmp_path / "chirp.json"
    sound.write_text(json.dumps({"events": [{"id": "c", "at": ["s03", 0.2], "kind": "chirp",
                                             "params": {"points": pts, "harmonics": [1, 0.5], "gain_db": -6}}]}))
    sfx.render_sfx(sound, FIXTURE, tmp_path / "c.wav")
    y, _ = sf.read(tmp_path / "c.wav")
    expect = sfx.resolve_at(["s03", 0.2], tl)
    assert expect - 1 / sfx.SR <= onset(y) <= expect + 0.002
    with pytest.raises(ValueError):
        sfx.v_chirp({"points": [[0, 100, 1]]}, 0)


def test_env_noise_follows_amplitude_table(tmp_path, tl):
    """kind 'env_noise': band-passed noise whose RMS follows a [t_rel, amp] table, placed at the event time."""
    pts = [[0.0, 1.0], [1.0, 1.0], [1.5, 0.25], [2.5, 0.25]]
    x = sfx.v_env_noise({"points": pts, "low": 200, "high": 1500, "fade": 0.01}, 3)
    assert len(x) == round(2.5 * sfx.SR)
    rms = lambda a, b: float(np.sqrt(np.mean(x[round(a * sfx.SR): round(b * sfx.SR)] ** 2)))
    assert rms(0.2, 0.9) == pytest.approx(0.25, rel=0.15)
    assert rms(1.7, 2.4) / rms(0.2, 0.9) == pytest.approx(0.25, rel=0.2)
    sound = tmp_path / "wind.json"
    sound.write_text(json.dumps({"events": [{"id": "w", "at": ["s03", 0.2], "kind": "env_noise",
                                             "params": {"points": pts, "fade": 0.0, "gain_db": -6}}]}))
    sfx.render_sfx(sound, FIXTURE, tmp_path / "w.wav")
    y, _ = sf.read(tmp_path / "w.wav")
    expect = sfx.resolve_at(["s03", 0.2], tl)
    assert expect - 1 / sfx.SR <= onset(y) <= expect + 0.002
    with pytest.raises(ValueError):
        sfx.v_env_noise({"points": [[0, 1]]}, 0)


def test_word_start_finds_every_ledger_word_by_normal_spelling():
    """장면 코드가 맞춤법으로 적은 낱말(꼭짓점)을 원장이 바꾼 발음(꼭찌쩜)에서도 찾는다(#348 Codex 리뷰)."""
    import json
    from pathlib import Path

    from pipeline.audio.sfx import word_start

    words = json.loads((Path(__file__).resolve().parents[3] / "config" / "pronunciation.json").read_text(encoding="utf-8"))["words"]
    for w in words:
        sent = {"id": "s01", "chars": [{"c": c, "start": k * 0.1} for k, c in enumerate(f"그 {w['say']}의 자리")]}
        assert abs(word_start(sent, w["write"] + "의") - 0.2) < 1e-9, w["write"]


def test_music_is_evened_out_to_one_height(tmp_path):
    """A track that swings 12 dB ends up within ~2 dB, under the narration by the default, and is not raised between sentences."""
    sr = mixmod.SR; n = sr * 60
    t = np.arange(n) / sr
    voice = np.where((t % 6) < 4, np.sin(2 * np.pi * 180 * t) * 0.6, 0.0)
    sf.write(tmp_path / "n.wav", voice, sr)
    swing = 10 ** (-6 * (1 + np.sin(2 * np.pi * t / 60)) / 20)
    sf.write(tmp_path / "m.wav", np.stack([np.sin(2 * np.pi * 330 * t) * swing] * 2, 1) * 0.9, sr)
    (tmp_path / "tl.json").write_text(json.dumps({"duration": 60.0, "sentences": [{"start": 6.0 * i, "end": 6.0 * i + 4} for i in range(10)]}))
    run = lambda lv: mixmod.mix(tmp_path / "n.wav", None, tmp_path / "tl.json", tmp_path / "mix.wav", music=tmp_path / "m.wav",
                                music_credit="c", music_level_db=lv, quiet=True)["music"]
    m, raw = run(6.0), run(0.0)
    spread = lambda x: x["stretch_db"]["loudest"] - x["stretch_db"]["quietest"]
    assert spread(raw) > 8 and spread(m) < 2
    assert m["measured_under_narration_db"] == pytest.approx(-22.5, abs=0.3)
    assert m["duck_db"] == 0


def test_music_opens_before_the_first_word_then_sinks(tmp_path):
    """Music alone is close to voice level until the first word, and back at the bed 0.4 s after it."""
    sr = mixmod.SR; n = sr * 20
    t = np.arange(n) / sr
    sf.write(tmp_path / "n.wav", np.where((t > 1.2) & (t < 18) & ~((t > 9) & (t < 12)), np.sin(2 * np.pi * 180 * t) * 0.6, 0.0), sr)
    sf.write(tmp_path / "m.wav", np.stack([np.sin(2 * np.pi * 330 * t)] * 2, 1) * 0.9, sr)
    op = {"under_db": 4, "ramp_before_sec": 0.4, "ramp_after_sec": 0.4}
    def run(first):
        (tmp_path / "tl.json").write_text(json.dumps({"duration": 20.0, "sentences": [{"start": first, "end": 9.0}, {"start": 12.0, "end": 18.0}]}))
        return mixmod.mix(tmp_path / "n.wav", None, tmp_path / "tl.json", tmp_path / "mix.wav", music=tmp_path / "m.wav",
                          music_credit="c", music_open=op, quiet=True)["music"]
    m = run(1.2)
    assert m["opening"]["under_narration_db"] == pytest.approx(-4, abs=0.05) and m["opening"]["solo_sec"] == pytest.approx(0.8)
    assert m["measured_under_narration_db"] == pytest.approx(-22.5, abs=0.1) and m["stretch_db"]["loudest"] < -22
    x, _ = sf.read(tmp_path / "mix.wav")
    db = lambda a, b: 20 * np.log10(np.sqrt(np.mean(x[round(a * sr):round(b * sr)] ** 2)))
    assert db(0.1, 0.8) - db(10, 11) == pytest.approx(18.3, abs=0.05)     # -4 vs -22.3: the fade-out lies under the last 2 s of speech, so the rest of the bed is 0.2 dB up
    assert run(0.2)["opening"] is None                                       # no room: said in mix-report, refused by validate.py


def test_shift_lead_moves_everything_but_the_first_scene(tl):
    sys.path.insert(0, str(ROOT))
    from pipeline.narration.shift_lead import shift_timeline
    out = shift_timeline(tl, 0.5)
    assert out["duration"] == pytest.approx(tl["duration"] + 0.5) and out["lead_sec"] == pytest.approx(tl["lead_sec"] + 0.5)
    assert out["scenes"][0]["start"] == 0 and out["scenes"][1]["start"] == pytest.approx(tl["scenes"][1]["start"] + 0.5)
    for k in ("sentences", "captions"):
        assert all(b["start"] == pytest.approx(a["start"] + 0.5) and b["end"] == pytest.approx(a["end"] + 0.5) for a, b in zip(tl[k], out[k]))
    assert out["sentences"][0]["chars"][0]["start"] == pytest.approx(tl["sentences"][0]["chars"][0]["start"] + 0.5)
