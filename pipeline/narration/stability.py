"""문장 끝 안정도 — 합성 후보 가운데 '~니다' 끝이 덜 갈라지는 것을 고르는 잣대(sci_short 2026-12-02).

사용자(2026-12-02, 78번을 듣고): "왜 여자 목소리 마지막 ~습니다 에서 다에 목소리가 그렇게 갈라지거나 심지어 어떨땐
합성전자음처럼 들리짚" → 끝 억양 보정 없이 합성한 원음도 갈라진다("너가 준 네가지 케이스 모두 갈라지는데?").
원음의 문장 끝 0.6초를 WORLD(harvest + stonemask, 화자 맞춤 범위)로 추적해
  jumps = 이웃한 5 ms 프레임 사이 f0 가 0.25 옥타브(3반음)보다 크게 튄 횟수(사람 목소리는 5 ms 에 이렇게 튀지 않는다)
  creak = 끝 0.3초에서 소리는 큰데 무성으로 읽히거나 f0 가 문장 중앙값의 0.62배 아래인 프레임 비율(긁힘·보컬 프라이)
score = jumps + 20 × creak 이 작을수록 안정적이다. 문턱 0.25 옥타브·0.62·20 은 제작 세션의 실험값이다
(7문장 × 프리셋 5종 × 씨앗, scratchpad 실험 — HANDOFF 2026-12-02 '문장 끝 갈라짐' 절).
"""

from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np

SR = 44100
FRAME_MS = 5.0
END_FRAMES = 120        # 끝 0.6초
CREAK_FRAMES = 60       # 끝 0.3초
JUMP_OCT = 0.25
CREAK_RATIO = 0.62
CREAK_WEIGHT = 20.0
GATE_DB = -30.0
RMS_MS = 20.0


@dataclass(frozen=True)
class EndStability:
    jumps: int
    creak: float
    median_f0: float

    @property
    def score(self) -> float:
        return self.jumps + CREAK_WEIGHT * self.creak

    def to_dict(self) -> dict:
        d = asdict(self)
        d["score"] = round(self.score, 3)
        d["creak"] = round(self.creak, 3)
        d["median_f0"] = round(self.median_f0, 1)
        return d


def _gate(x: np.ndarray, f0: np.ndarray, t: np.ndarray) -> np.ndarray:
    from pipeline.narration.prosody import gate_mask  # noqa: PLC0415
    return gate_mask(x, np.where(f0 > 0, f0, 1.0), t, GATE_DB, RMS_MS)


def end_instability(wav: np.ndarray, sr: int) -> EndStability:
    from pipeline.narration.prosody import _pyworld  # noqa: PLC0415 — pyworld 가 없으면 ProsodyError(폴백 금지)
    pw = _pyworld()
    x = np.asarray(wav, dtype=np.float64)
    if sr != SR:
        from scipy.signal import resample_poly  # noqa: PLC0415
        x = resample_poly(x, SR, sr)
    f0, t = pw.harvest(x, SR, f0_floor=50.0, f0_ceil=700.0, frame_period=FRAME_MS)
    f0 = pw.stonemask(x, f0, t, SR)
    g = _gate(x, f0, t) & (f0 > 0)
    if not g.any():
        return EndStability(jumps=999, creak=1.0, median_f0=0.0)
    med = float(np.median(f0[g]))
    f0, t = pw.harvest(x, SR, f0_floor=max(50.0, med * 0.5), f0_ceil=min(800.0, med * 2.2), frame_period=FRAME_MS)
    f0 = pw.stonemask(x, f0, t, SR)
    v = np.flatnonzero(f0 > 0)
    if len(v) == 0:
        return EndStability(jumps=999, creak=1.0, median_f0=med)
    loud = _gate(x, f0, t)
    a = np.flatnonzero(loud)
    # 창의 끝 = 들리는(진폭 문턱을 넘는) 마지막 프레임. 마지막 유성 프레임에 맞추면, 끝음절이 큰 비주기 잡음으로 갈라져
    # WORLD 가 무성(f0 = 0)으로 읽는 후보의 끝이 점수에서 빠진다(2026-12-02 PR #195 Codex 리뷰 지적).
    e = int(max(v[-1], a[-1])) if len(a) else int(v[-1])
    seg = f0[max(0, e - END_FRAMES):e + 1]
    lg = np.log2(seg[seg > 0])
    jumps = int(np.sum(np.abs(np.diff(lg)) > JUMP_OCT)) if len(lg) > 1 else 0
    s2 = max(0, e - CREAK_FRAMES)
    gg = loud[s2:e + 1]
    tail = f0[s2:e + 1]
    creak = float(np.mean(((tail <= 0) | (tail < CREAK_RATIO * med))[gg])) if gg.any() else 0.0
    return EndStability(jumps=jumps, creak=creak, median_f0=med)


__all__ = ["EndStability", "end_instability"]
