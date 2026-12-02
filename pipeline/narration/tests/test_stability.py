import numpy as np

from pipeline.narration import stability, synth
from pipeline.narration.voice_config import load_voice_config

SR = stability.SR


def _tone(f0_fn, dur=1.2):
    t = np.arange(int(dur * SR)) / SR
    ph = 2 * np.pi * np.cumsum(f0_fn(t)) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 12))
    env = np.clip(np.minimum(t - 0.05, dur - 0.05 - t) / 0.03, 0, 1)
    return (0.3 * x * env).astype(np.float32)


def test_steady_end_scores_low_and_octave_breaks_score_high():
    steady = _tone(lambda t: 200.0 + 0 * t)
    s1 = stability.end_instability(steady, SR)
    assert s1.jumps <= 1 and s1.creak < 0.05 and abs(s1.median_f0 - 200) < 8
    # 끝 0.4초에서 25 ms 마다 200 ↔ 290 Hz 로 튀는 소리(갈라짐 흉내 — 옥타브 차이는 배음과 겹쳐 추적기가 놓치므로 쓰지 않음)
    def broken(t):
        f = np.full_like(t, 200.0)
        tail = t > 0.75
        f[tail & ((t * 1000 // 25) % 2 == 1)] = 290.0
        return f
    s2 = stability.end_instability(_tone(broken), SR)
    assert s2.jumps >= 8 and s2.score > s1.score + 5


def test_loud_unvoiced_ending_is_scored():
    """끝음절이 큰 잡음으로 끝나 무성으로 읽혀도 점수에 들어간다(창의 끝 = 들리는 마지막 프레임, PR #195 리뷰)."""
    clean = _tone(lambda t: 200.0 + 0 * t)
    noisy = clean.copy()
    rng = np.random.default_rng(0)
    n0, n1 = int(0.95 * SR), int(1.12 * SR)                  # 끝 약 0.17초를 같은 크기의 잡음으로
    noisy[n0:n1] = (rng.standard_normal(n1 - n0) * 0.25).astype(np.float32)
    noisy[n1:] = 0.0
    sc, sn = stability.end_instability(clean, SR), stability.end_instability(noisy, SR)
    assert sn.creak > 0.3 and sn.score > sc.score + 5


def test_candidate_seeds_keep_k0_identical_to_original():
    st = load_voice_config(overrides_path=None).supertonic
    assert synth.seed("가나다", st, 0) == synth.seed("가나다", st)
    assert synth.seed("가나다", st, 1) != synth.seed("가나다", st, 0)
    assert "|best" not in synth.cache_salt(st.__class__(**{**st.__dict__, "candidates": 1}))
    assert synth.cache_salt(st.__class__(**{**st.__dict__, "candidates": 3})).endswith("|best3")
