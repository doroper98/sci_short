"""narration.wav + sfx.wav (+ ambient.wav) → mix.wav (48 kHz stereo float), ducked under speech.

Ducking uses the timeline's measured sentence spans (not a level detector), so it is deterministic and
follows the same clock as the picture: gain falls over `--pre` seconds before each sentence start, stays
down until its end, and recovers over `--post` seconds. Overlapping spans merge.

  python pipeline/audio/mix.py --narration outputs/<slug>/narration/narration.wav --sfx outputs/<slug>/sfx.wav \
      [--music assets/music/<file>.mp3 --music-credit "…" --music-under-db 22.5 --music-duck-db 0] \
      [--ambient outputs/<slug>/ambient.wav] --timeline outputs/<slug>/narration/timeline.json --out outputs/<slug>/mix.wav \
      [--ambient-duck-db 12] [--sfx-duck-db 6] [--pre 0.25] [--post 0.3] [--narration-peak 0.8] [--master-peak 0.97]

Music (a licensed track file) is looped with a crossfade, evened out by a slow gain (--music-level-db, so quiet and loud parts of
the track sit at one height), faded in/out, and then scaled so that its RMS *during speech* sits --music-under-db below the
narration RMS. Before the first sentence the music alone opens the video at close to voice level (config/music.json `opening`,
2026-12-29 user "시작할때 잠깐은 음악이 들어간다는걸 알 수 있게"), then sinks to the bed as the voice starts. The defaults follow osint_generator (very low, one height from start to end, not raised between sentences:
music_under_narration_db −24.5…−20.5, duck 0) and 2026-12-29 user "응 기본으로 깔아 … osint 채널 참고 해바"; run.sh passes the values
of config/music.json. The credit text is carried into mix-report.json → validation.json → the upload descriptions.

Prints a loudness summary measured by ffmpeg loudnorm (analysis only; finish.py normalises).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from math import gcd
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

sys.path.insert(0, str(Path(__file__).resolve().parent))
import music_policy  # noqa: E402

SR = 48000


def load(path, n: int, stereo=True) -> np.ndarray:
    x, sr = sf.read(str(path), dtype="float64", always_2d=True)
    if sr != SR:
        g = gcd(sr, SR)
        x = resample_poly(x, SR // g, sr // g, axis=0)
    if stereo and x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    if not stereo:
        x = x.mean(axis=1, keepdims=True)
    out = np.zeros((n, x.shape[1]))
    m = min(n, len(x))
    out[:m] = x[:m]
    return out


def duck_curve(n: int, spans, pre: float, post: float) -> np.ndarray:
    """0 = no duck, 1 = full duck. Trapezoid per span: ramp `pre` before start, hold, ramp `post` after end."""
    t = np.arange(n) / SR
    d = np.zeros(n)
    for a, b in spans:
        up = np.clip((t - (a - pre)) / max(pre, 1e-4), 0, 1)
        down = np.clip(((b + post) - t) / max(post, 1e-4), 0, 1)
        d = np.maximum(d, np.minimum(up, down))
    return d


def loop_to(x: np.ndarray, n: int, xfade_sec: float) -> np.ndarray:
    """Loop a stereo track to n samples with a linear crossfade of xfade_sec at each seam."""
    xf = max(1, int(xfade_sec * SR))
    if len(x) < 2 * xf + 1:
        reps = int(np.ceil(n / max(len(x), 1))) + 1
        return np.tile(x, (reps, 1))[:n]
    while len(x) < n:
        tail, head = x[-xf:], x[:xf]
        r = np.linspace(0, 1, xf)[:, None]
        x = np.concatenate([x[:-xf], tail * (1 - r) + head * r, x[xf:]])
    return x[:n]


def running_rms(x: np.ndarray, win_sec: float) -> np.ndarray:
    """Centred running RMS of a stereo signal (shorter windows at both ends)."""
    p = np.concatenate([[0.0], np.cumsum(np.mean(x ** 2, axis=1))])
    n, h = len(x), max(1, int(win_sec * SR / 2))
    i = np.arange(n)
    a, b = np.maximum(i - h, 0), np.minimum(i + h, n)
    return np.sqrt(np.maximum(p[b] - p[a], 0) / (b - a))


def level_music(x: np.ndarray, max_db: float, win_sec: float = 8.0) -> np.ndarray:
    """Slow gain (±max_db at most) that brings each stretch of the track to the RMS of the whole: one height from start to end."""
    if max_db <= 0:
        return x
    env = running_rms(x, win_sec)
    ref = float(np.sqrt(np.mean(x ** 2)))
    lim = 10 ** (max_db / 20)
    return x * np.clip(ref / np.maximum(env, 1e-9), 1 / lim, lim)[:, None]


def music_end(n: int, end_sec) -> int:
    """Sample where the music is gone: the end of the video, or `end_sec` (what follows is the scene's own sound alone)."""
    return n if end_sec is None else min(n, max(1, round(float(end_sec) * SR)))


def load_music(path, n: int, start_sec=0.0, fade_in=1.2, fade_out=4.0, xfade=4.0, level_db=6.0, end_sec=None) -> np.ndarray:
    x, sr = sf.read(str(path), dtype="float64", always_2d=True)
    if sr != SR:
        g = gcd(sr, SR)
        x = resample_poly(x, SR // g, sr // g, axis=0)
    if x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    x = x[int(max(0.0, start_sec) * SR):]
    x = level_music(loop_to(x, n, xfade), level_db)
    pk = float(np.max(np.abs(x))) or 1.0
    x = x / pk
    fi, fo = int(fade_in * SR), int(fade_out * SR)
    env = np.ones(n)
    if fi > 0:
        env[:fi] = np.linspace(0, 1, fi)
    m = music_end(n, end_sec)
    env[m:] = 0.0
    if fo > 0:
        env[max(m - fo, 0):m] = np.minimum(env[max(m - fo, 0):m], np.linspace(1, 0, fo)[-min(fo, m):])
    return x * env[:, None]


def opening_gain(n: int, first: float, lift_db: float, before: float, after: float) -> np.ndarray:
    """Gain of the opening: +lift_db until `before` seconds ahead of the first word, then down (straight in dB) to 0 dB `after` it."""
    t = np.arange(n) / SR
    return 10 ** (lift_db * np.clip((first + after - t) / (before + after), 0, 1) / 20)


def loudness(path) -> dict:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json",
                        "-f", "null", "-"], text=True, capture_output=True)
    s = r.stderr
    try:
        return json.loads(s[s.rfind("{"): s.rfind("}") + 1])
    except ValueError:
        return {"error": s[-400:]}


def mix(narration, sfx, timeline, out, ambient=None, ambient_duck_db=12.0, sfx_duck_db=6.0, pre=0.25, post=0.3,
        narration_peak=0.8, master_peak=0.97, quiet=False, music=None, music_credit=None, music_under_db=22.5,
        music_duck_db=0.0, music_start_sec=0.0, music_fade_in=1.2, music_fade_out=4.0, music_loop_xfade=4.0, music_level_db=6.0,
        music_open: dict | None = None, music_end_sec: float | None = None) -> dict:
    tl = json.loads(Path(timeline).read_text())
    n = round(float(tl["duration"]) * SR)
    v = load(narration, n, stereo=False)[:, 0]
    vp = float(np.max(np.abs(v)))
    if vp > 0:
        v *= narration_peak / vp
    spans = [(s["start"], s["end"]) for s in tl["sentences"]]
    d = duck_curve(n, spans, pre, post)
    fx = load(sfx, n) if sfx and Path(sfx).exists() else np.zeros((n, 2))
    amb = load(ambient, n) if ambient and Path(ambient).exists() else np.zeros((n, 2))
    g_fx = 10 ** (-sfx_duck_db * d / 20)
    g_amb = 10 ** (-ambient_duck_db * d / 20)
    speech = d >= 0.999
    rms = lambda x: float(np.sqrt(np.mean(x ** 2))) if x.size else 0.0
    mus = np.zeros((n, 2)); music_info = None
    if music and Path(music).exists():
        first = min((a for a, _ in spans), default=0.0)
        rb, ra = (music_open["ramp_before_sec"], music_open["ramp_after_sec"]) if music_open else (0.0, 0.0)
        opens = bool(music_open) and first - rb >= 0.3
        if opens:
            music_fade_in = 0.02                              # audible from the first frame (only a click guard)
            speech &= np.arange(n) / SR >= first + ra         # the bed is measured after the opening has sunk
        elif music_open:
            print(f"warning: 첫 문장이 {first:.2f}초에 시작해 음악이 먼저 들릴 자리가 없습니다(script.json lead_sec)", file=sys.stderr)
        if music_end_sec is not None:                         # the bed is measured where the music plays at full height, not in its silent tail
            heard = speech & (np.arange(n) < music_end(n, music_end_sec) - round(music_fade_out * SR))
            speech_m = heard if heard.any() else speech
        else:
            speech_m = speech
        raw_m = load_music(music, n, music_start_sec, music_fade_in, music_fade_out, music_loop_xfade, music_level_db, music_end_sec)
        g_m = 10 ** (-music_duck_db * d / 20)
        ducked = raw_m * g_m[:, None]
        narr_rms = rms(v[speech_m]) if speech_m.any() else rms(v)
        in_speech = rms(ducked[speech_m]) if speech_m.any() else rms(ducked)
        gain = (narr_rms * 10 ** (-music_under_db / 20) / in_speech) if in_speech > 0 else 0.0
        mus = ducked * gain
        opening = None
        if opens:
            solo = slice(0, round((first - rb) * SR))
            lift = 20 * np.log10(max(narr_rms * 10 ** (-music_open["under_db"] / 20), 1e-9) / max(rms(mus[solo]), 1e-9))
            mus = mus * opening_gain(n, first, lift, rb, ra)[:, None]
            opening = {"first_word_sec": first, "solo_sec": first - rb, "under_narration_db": 20 * np.log10(rms(mus[solo]) / narr_rms), "lift_db": lift}
        # the height of the music in 10 s stretches (fades left out), against the narration RMS: is it one height, is any part too loud?
        body = mus[round(max(music_fade_in, first + ra if opens else 0) * SR): max(music_end(n, music_end_sec) - round(music_fade_out * SR), 1)]
        st = [20 * np.log10(max(rms(body[i:i + 10 * SR]), 1e-9) / max(narr_rms, 1e-9)) for i in range(0, max(len(body) - 5 * SR, 1), 5 * SR)]
        music_info = {"file": str(music), "sha1": hashlib.sha1(Path(music).read_bytes()).hexdigest(), "credit": music_credit,
                      "gain_applied": gain, "under_db_target": music_under_db, "duck_db": music_duck_db,
                      "start_sec": music_start_sec, "fade_in": music_fade_in, "fade_out": music_fade_out, "end_sec": music_end_sec,
                      "measured_under_narration_db": (20 * np.log10(rms(mus[speech_m]) / narr_rms) if speech_m.any() and narr_rms > 0 and rms(mus[speech_m]) > 0 else None),
                      "stretch_db": {"loudest": max(st), "quietest": min(st)}, "level_db": music_level_db, "opening": opening,
                      "rms_outside_speech": rms(mus[d <= 0.001])}
    elif music:
        raise SystemExit(f"music file not found: {music}  (see assets/music/README.md)")
    m = v[:, None] + fx * g_fx[:, None] + amb * g_amb[:, None] + mus
    peak = float(np.max(np.abs(m)))
    scale = master_peak / peak if peak > master_peak else 1.0
    m *= scale
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out), m.astype(np.float32), SR, subtype="FLOAT")
    bed = fx * g_fx[:, None] + amb * g_amb[:, None] + mus
    rep = {"out": str(out), "sample_rate": SR, "channels": 2, "duration": n / SR, "narration_peak_in": vp,
           "narration_peak": narration_peak * scale, "pre_master_peak": peak, "master_scale": scale,
           "master_peak": float(np.max(np.abs(m))), "duck": {"ambient_db": ambient_duck_db, "music_db": music_duck_db, "sfx_db": sfx_duck_db, "pre": pre, "post": post},
           "music": music_info,
           "bed_rms_in_speech": rms(bed[speech]), "bed_rms_outside_speech": rms(bed[d <= 0.001]),
           "has_ambient": bool(ambient and Path(ambient).exists())}
    rep["loudness"] = loudness(out)
    if not quiet:
        L = rep["loudness"]
        print(f"mix: {out}  {rep['duration']:.2f}s  48 kHz stereo float")
        print(f"  narration peak {rep['narration_peak']:.3f}  master peak {rep['master_peak']:.3f} (scale {scale:.3f})")
        print(f"  bed RMS in speech {rep['bed_rms_in_speech']:.5f} / outside {rep['bed_rms_outside_speech']:.5f}")
        if music_info:
            mu, op = music_info["measured_under_narration_db"], music_info["opening"]
            if op:
                print(f"  music opens alone for {op['solo_sec']:.2f} s, {op['under_narration_db']:.1f} dB against the narration; first word at {op['first_word_sec']:.2f} s")
            print(f"  music: {Path(music).name}  under narration {mu:.1f} dB (target -{music_under_db})  10 s stretches {music_info['stretch_db']['quietest']:.1f} … {music_info['stretch_db']['loudest']:.1f} dB  duck {music_duck_db} dB  credit: {music_credit or 'MISSING'}")
        print(f"  loudness (pre-master): I {L.get('input_i')} LUFS  TP {L.get('input_tp')} dBTP  LRA {L.get('input_lra')} LU")
    Path(out).with_name("mix-report.json").write_text(json.dumps(rep, indent=2) + "\n")
    return rep


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--narration", required=True)
    ap.add_argument("--sfx", default=None)
    ap.add_argument("--ambient", default=None)
    ap.add_argument("--timeline", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--ambient-duck-db", type=float, default=12.0)
    ap.add_argument("--sfx-duck-db", type=float, default=6.0)
    ap.add_argument("--music", default=None, help="licensed music file (assets/music/…); looped, faded, ducked under speech")
    ap.add_argument("--music-credit", default=None, help="attribution text (CC BY etc.), recorded in mix-report/validation")
    ap.add_argument("--music-under-db", type=float, default=22.5, help="music RMS during speech sits this far below narration RMS")
    ap.add_argument("--music-level-db", type=float, default=6.0, help="slow gain (at most ± this) that evens out quiet and loud parts of the track; 0 = off")
    ap.add_argument("--music-duck-db", type=float, default=0.0, help="extra duck depth inside speech vs outside")
    ap.add_argument("--music-start-sec", type=float, default=0.0)
    ap.add_argument("--music-fade-in", type=float, default=1.2)
    ap.add_argument("--music-fade-out", type=float, default=4.0)
    ap.add_argument("--music-end-sec", type=float, default=None, help="music has faded out by this time (default: the end of the video)")
    ap.add_argument("--music-loop-xfade", type=float, default=4.0)
    ap.add_argument("--no-music-opening", action="store_true", help="keep the music at bed level before the first word too")
    ap.add_argument("--pre", type=float, default=0.25)
    ap.add_argument("--post", type=float, default=0.3)
    ap.add_argument("--narration-peak", type=float, default=0.8)
    ap.add_argument("--master-peak", type=float, default=0.97)
    a = ap.parse_args()
    if not Path(a.narration).exists():
        print(f"narration not found: {a.narration}", file=sys.stderr)
        return 2
    mix(a.narration, a.sfx, a.timeline, a.out, a.ambient, a.ambient_duck_db, a.sfx_duck_db, a.pre, a.post, a.narration_peak, a.master_peak,
        music=a.music, music_credit=a.music_credit, music_under_db=a.music_under_db, music_duck_db=a.music_duck_db,
        music_start_sec=a.music_start_sec, music_fade_in=a.music_fade_in, music_fade_out=a.music_fade_out, music_loop_xfade=a.music_loop_xfade,
        music_level_db=a.music_level_db, music_open=None if a.no_music_opening else music_policy.load_config()["opening"],
        music_end_sec=a.music_end_sec)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
