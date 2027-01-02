"""131 4차원의 소리 — 천둥·풍선·꼬리 소리를 화면과 같은 계산에서 만들어 sfx.wav 에 더한다.

  python episodes/four-dimensional-sound/tools/real_sound.py <real_sound.json> <timeline.json> <sfx.wav> <narration.wav>

모두 직접 계산해 만든 소리다(녹음 아님, 출처 표기 없음).
- 천둥: 화면의 번개 줄(world3d 의 BOLT)과 마이크 사이 거리를 그대로 쓴다. 줄을 수천 마디로 잘게 꺾고, 마디마다 짧은 압력파(N 자 파)를
  하나씩 내보내 '거리 ÷ 빠르기' 만큼 늦게 더한다(Ribner & Roy 1982 의 방식). 먼 마디의 소리일수록 높은 소리가 더 깎이고,
  들판·구름에서 되돌아온 소리가 뒤에 이어진다. 높낮이 고른 정도는 실제 천둥 녹음의 대역별 세기를 재서 맞췄다(값만 참고, 녹음은 쓰지 않음).
- 풍선: 터질 때의 짧은 압력파 하나. 0.05초 안에 끝난다(3차원: 뒤에 아무것도 남지 않는다).
- 꼬리: 같은 풍선 소리가 줄의 더 먼 곳에서 수없이 늦게 오는 것. 도착하는 소리의 세기는 화면 그래프와 같은 식(waves.trace)의 표를 따른다.
말하는 동안은 천둥과 꼬리를 더 낮춘다(duck). 전화기 스피커는 200 Hz 아래를 거의 내지 못하므로 250~2000 Hz 도 함께 들어 있게 한다.
"""
import json, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve

SR = 48000
db = lambda x: 10 ** (x / 20)


def band(x, lo=None, hi=None, order=2):
    if lo: x = sosfilt(butter(order, lo, "highpass", fs=SR, output="sos"), x)
    if hi: x = sosfilt(butter(order, hi, "lowpass", fs=SR, output="sos"), x)
    return x


def n_wave(ms, rise=0.06):
    """양으로 확 솟고 곧게 내려가 음에서 확 돌아오는 압력파."""
    n = max(8, round(ms / 1000 * SR)); u = np.linspace(0, 1, n); w = 1 - 2 * u
    r = max(1, int(n * rise)); w[:r] *= np.linspace(0, 1, r); w[-r:] *= np.linspace(1, 0, r)
    return w - w.mean()


def slow_noise(n, hz, rng):
    k = max(4, int(n / SR * hz) + 4)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), rng.standard_normal(k))


# 실제 천둥 녹음 여섯 개의 대역별 세기(가운데 값, dB). 만든 소리를 이 높낮이에 맞춘다
EDGES = [25, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 14000]


def shape(x, target):
    """대역마다 세기를 target(dB, 가장 센 대역이 0)에 맞춘다 — 대역 안의 결은 그대로."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); P = np.abs(X) ** 2
    lev = np.array([10 * np.log10(P[(f >= a) & (f < b)].sum() + 1e-20) for a, b in zip(EDGES, EDGES[1:])])
    g = np.clip(np.array(target) - (lev - lev.max()), -30, 30); g -= g.max()
    c = np.log2([np.sqrt(a * b) for a, b in zip(EDGES, EDGES[1:])])
    G = np.interp(np.log2(np.maximum(f, 1)), c, g)
    return band(np.fft.irfft(X * db(G), len(x)), 32, None, 2)


def thunder(e, dist, rng):
    """e: start(번개가 친 때), c(들판 좌표/초), r0(시작 반지름), echo(초), close(0~1, 가까운 벼락일수록 1)"""
    d = np.array(dist); u = np.linspace(0, 1, len(d)); m = 7000; U = np.sort(rng.random(m)); D = np.interp(U, u, d)
    for hz, a in ((18, 0.050), (60, 0.022), (220, 0.009)):                     # 마디를 더 잘게 꺾는다
        k = np.cumsum(rng.standard_normal(hz)); k -= np.linspace(k[0], k[-1], hz); k /= (np.abs(k).max() + 1e-9)
        D = D + a * np.interp(U, np.linspace(0, 1, hz), k) * 2
    W = np.exp(0.75 * np.interp(U, np.linspace(0, 1, 70), rng.standard_normal(70))) / D
    if e.get("claps"): W = W * np.exp(1.5 * np.interp(U, np.linspace(0, 1, 26), rng.standard_normal(26)))      # 마디 소리가 하나하나 갈라져 들린다
        # 마디마다 다른 세기, 거리만큼 약해짐
    for s0, s1, off, w in ((0.16, 0.3, .25, .3), (0.30, 0.5, .3, .35), (0.42, 0.55, .2, .35), (0.55, 0.7, .12, .4), (0.68, 0.8, .1, .4)):   # 가지
        q = rng.random(700); D = np.r_[D, np.interp(s0 + (s1 - s0) * q, u, d) + off * q]; W = np.r_[W, w * np.exp(0.6 * rng.standard_normal(700)) / np.interp(s0, u, d)]
    late = (D - d.min()) / (d.max() - d.min()); T = (D - e["r0"]) / e["c"]
    n = round((T.max() + e["echo"] + 1.0) * SR); x = np.zeros(n); t0 = T.min()
    for a, b, ms, lp in ((-9, .12, 4.5, 9000), (.12, .4, 7, 4200), (.4, .75, 10, 2400), (.75, 9, 13, 1500)):   # 먼 곳일수록 낮고 뭉툭하다
        s0 = (late >= a) & (late < b); pick = rng.integers(0, 9, len(D)); y = np.zeros(n)
        for q, m_ in enumerate(np.geomspace(0.5, 1.9, 9)):                       # 마디마다 압력파 길이가 달라 한 음높이로 울리지 않는다
            s = s0 & (pick == q); imp = np.zeros(n); np.add.at(imp, np.clip((T[s] * SR).astype(int), 0, n - 1), W[s]); y += fftconvolve(imp, n_wave(ms * m_))[:n]
        x += band(y, None, lp, 1)
    # 가까운 벼락의 찢어지는 소리(첫 0.25초)
    if e["close"] > 0:
        k = round(0.38 * SR); i0 = max(0, int((t0 - 0.015) * SR)); tear = np.zeros(k)
        for tt in np.sort(rng.beta(1.0, 2.2, 260)) * 0.33: w = n_wave(rng.uniform(.35, 1.3)); j = int(tt * SR); w = w[: k - j]; tear[j:j + len(w)] += w * rng.lognormal(0, .8) * np.exp(-tt * 5)
        x[i0:i0 + k] += tear / np.abs(tear).max() * np.abs(x).max() * 0.55 * e["close"]
    # 되돌아온 소리: 들판·구름·숲. 몇 번 더 크게 굴러온다
    L = round(e["echo"] * SR); tt = np.arange(L) / SR; env = np.exp(-tt * 2.3 / e["echo"]) * np.minimum(1, tt / 0.05)
    roll = np.exp(0.6 * slow_noise(L, 3.2, rng)); ir = rng.standard_normal(L) * env * roll
    hi = band(ir, None, 2600, 1) * np.exp(-tt * 2.2); lo = band(ir, None, 620, 1); ir = hi + 1.5 * lo; ir /= np.sqrt((ir ** 2).sum())
    wet = fftconvolve(x, ir)[:n]; wet *= np.sqrt((x ** 2).sum() / ((wet ** 2).sum() + 1e-12)) * e.get("wet", 0.8)
    y = shape(x + wet, e["spec"]); g = np.ones(n); f = round(1.2 * SR); g[-f:] = np.linspace(1, 0, f) ** 2
    y *= g; y = np.tanh(y / (np.percentile(np.abs(y), 99.7) + 1e-12) * 0.9)          # 녹음기처럼 꼭대기를 둥글게
    return y, 0.0


def pop_wave(rng, far=0.0, k=1.0):
    n = round(0.07 * SR); t = np.arange(n) / SR; x = np.zeros(n); w = n_wave(1.5, 0.04); x[:len(w)] += w
    x += 0.55 * np.sin(2 * np.pi * 540 * k * t) * np.exp(-t / 0.0060) + 0.40 * np.sin(2 * np.pi * 1180 * k * t + .6) * np.exp(-t / 0.0032)
    x += 0.50 * band(rng.standard_normal(n), 900, 7500, 1) * np.exp(-t / 0.0042); g = round(0.0031 * SR / k); x[g:] += 0.45 * x[:-g]           # 땅에서 한 번 튐
    x *= np.minimum(1, (n - np.arange(n)) / (0.012 * SR)); x = band(x, 170, None, 1)
    if far > 0: x = band(x, None, 7500 * (1 - far) ** 2 + 700, 1)
    return x / np.abs(x).max()


def tail(e, rng):
    """풍선 소리 하나 뒤에, 같은 소리가 줄의 먼 곳에서 계속 늦게 온다. 세기 = 표(points)"""
    sec = e["points"][-1][0]; n = round((sec + 0.1) * SR); x = np.zeros(n); rate = 150; tt = np.cumsum(rng.exponential(1 / rate, int(sec * rate * 1.3))); tt = tt[tt < sec]
    bank = [[pop_wave(rng, f, k) for k in np.geomspace(0.72, 1.35, 9)] for f in np.linspace(0.25, 0.86, 8)]; P = np.array(e["points"])
    for q in tt:
        g = bank[min(7, int(8 * (q / sec) ** 0.6 + rng.random() * 1.5))][rng.integers(0, 9)]; i = int(q * SR); k = min(len(g), n - i); x[i:i + k] += g[:k] * np.interp(q, P[:, 0], P[:, 1]) * rng.lognormal(0, 0.45) * rng.choice([-1, 1])
    return x / np.percentile(np.abs(x[: round(0.25 * SR)]), 99)


def kw(x):
    """귀에 들리는 크기(K 가중)용 거르기"""
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x)
    return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y)


def loudest(x, w=0.4):
    k = round(w * SR); c = np.r_[0, np.cumsum(kw(x) ** 2)]; p = (c[k:] - c[:-k]) / k if len(x) > k else np.array([np.mean(kw(x) ** 2)]); return 10 * np.log10(p.max() + 1e-15)


def main(src, timeline, wav, nar):
    v, _ = sf.read(nar, always_2d=True); v = v[:, 0] * 0.8 / np.abs(v[:, 0]).max(); k = round(0.4 * SR); q = kw(v) ** 2; q = np.array([q[i:i + k].mean() for i in range(0, len(q) - k, k)])
    voice = 10 * np.log10(np.median(q[q > q.max() * 1e-3]))                     # 말소리의 크기(0.4초 조각의 가운데 값) — 효과음 크기의 기준
    S = json.load(open(src)); tl = json.load(open(timeline)); fx, sr = sf.read(wav, always_2d=True); assert sr == SR
    n = len(fx); add = np.zeros(n); rep = []
    t = np.arange(n) / SR; duck = np.zeros(n)
    for s in tl["sentences"]:
        duck = np.maximum(duck, np.clip(np.minimum((t - s["start"] + 0.18) / 0.18, (s["end"] + 0.30 - t) / 0.30), 0, 1))
    for k, e in enumerate(S["events"]):
        rng = np.random.default_rng(1310 + e.get("seed", k)); kind = e["kind"]
        if kind == "thunder": x, _ = thunder(e, S["dist"], rng)
        elif kind == "pop": x = pop_wave(rng, e.get("far", 0))
        elif kind == "tail": x = tail(e, rng)
        else: raise SystemExit(f"모르는 소리: {kind}")
        x = x * db(voice + e["rel"] - loudest(x))                                     # 가장 큰 0.4초를 정한 크기로
        i = round(e["at"] * SR); m = min(len(x), n - i); y = x[:m].copy()
        if e.get("until"): j = round((e["until"] - e["at"]) * SR); f = round(e.get("fade", 0.6) * SR); q = np.clip((j - np.arange(m)) / f, 0, 1); y *= q * q * (3 - 2 * q)
        if e.get("swell"): P = np.array(e["swell"]); y *= db(np.interp(np.arange(m) / SR, P[:, 0], P[:, 1]))                       # 먼 곳의 꼬리를 쉼에서 들리게 올린다
        y *= db(-e.get("duck", 0) * duck[i:i + m]); add[i:i + m] += y
        on = np.flatnonzero(np.abs(y) > 0.05 * np.abs(y).max()); rep.append({"id": e["id"], "kind": kind, "from": round(e["at"] + on[0] / SR, 2), "to": round(e["at"] + on[-1] / SR, 2), "means": e["means"]})
    out = fx + add[:, None]; sf.write(wav, out.astype(np.float32), SR, subtype="FLOAT")
    sf.write(str(wav).replace("sfx.wav", "sfx-real.wav"), add.astype(np.float32), SR, subtype="FLOAT")
    for r in rep: print(f"  {r['from']:7.2f} ~ {r['to']:7.2f}  {r['id']:6s} {r['means']}")
    json.dump(rep, open(str(wav).replace("sfx.wav", "real-sound.json"), "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(*sys.argv[1:5])
