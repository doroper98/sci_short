"""불 소리를 sfx.wav 에 더한다. 화면의 불꽃과 같은 사건표에서 만든 소리(firesim/src/mix.py … firesnd.npz: 알갱이 P, 바탕 B)를
plan.mjs 의 불 창(영상 시각 a~b ↔ 불 시각 sim)대로 잘라 놓는다. 창 사이는 0.06 초로 잇는다. s12 의 '소리 끔' 동안은 소리가 없다.
  python fire_sound.py <firesnd.npz> <plan.json> <sfx.wav>"""
import json, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

snd, planf, out = sys.argv[1:4]
Z = np.load(snd); SR = 48000
up = lambda x: resample_poly(x.astype(np.float64), 160, 147, axis=0)
P, B = up(Z['P']), up(Z['B']); pl = json.load(open(planf))
y, sr = sf.read(out, dtype='float64', always_2d=True); assert sr == SR
F = int(.06 * SR); fire = np.zeros_like(y)
for q in pl['win']:
    a, b = q['a'], q['b']; h = .03
    i0 = max(0, round((a - h) * SR)); i1 = min(len(y), round((b + h) * SR)); s0 = round((q['sim'] - a) * SR) + i0
    k = np.arange(i0, i1); src = k - i0 + s0; ok = (src >= 0) & (src < len(P)); g = np.ones(len(k)) * q['level']
    if i0 > 0: g *= np.clip((k - i0) / F, 0, 1)
    if i1 < len(y): g *= np.clip((i1 - k) / F, 0, 1)
    for m0, m1 in q.get('mute', []): g *= 1 - np.clip((k / SR - m0) / .12 + .5, 0, 1) * np.clip((m1 - k / SR) / .12 + .5, 0, 1)
    v = np.zeros((len(k), 2)); near = 1.25 if q.get('near') else 1.0; bed = 1.25 if q.get('near') else 1.0
    gp = gb = 1.0
    if 'swell' in q:                                      # 마지막 말 뒤: 바탕과 튐을 서서히 키운다(dB)
        w = q['swell']; u = np.clip((k[ok] / SR - w['a']) / (w['b'] - w['a']), 0, 1)[:, None]; u = u * u * (3 - 2 * u); gp, gb = 10 ** (w['pop'] * u / 20), 10 ** (w['bed'] * u / 20)
    v[ok] = P[src[ok]] * near * gp + B[src[ok]] * bed * pl.get('bed', 1.0) * gb
    fire[i0:i1] += v * g[:, None]
for q in pl.get('beds', []):   # 튐 없이 바탕 소리만
    i0, i1 = round(q['a'] * SR), round(q['b'] * SR); s0 = round(q['sim'] * SR); k = np.arange(i1 - i0); g = np.clip(k / (.5 * SR), 0, 1) * np.clip((i1 - i0 - k) / (.3 * SR), 0, 1) * q['level']
    fire[i0:i1] += B[s0:s0 + i1 - i0] * g[:, None]
for e in pl.get('extra', []):   # 창과 상관없는 '타닥' 하나
    m = int(.35 * SR); j = round(e['t'] * SR) - int(.02 * SR); s = round(e['sim'] * SR) - int(.02 * SR); fire[j:j + m] += P[s:s + m] * e['level'] * np.minimum(1, np.linspace(5, 0, m))[:, None]
fire = np.tanh(fire / .98) * .98
f = int(.25 * SR); fire[-f:] *= np.linspace(1, 0, f)[:, None]
sf.write(out.replace('sfx.wav', 'fire.wav'), fire.astype(np.float32), SR, subtype='FLOAT')
y = y + fire; sf.write(out, y.astype(np.float32), SR, subtype='FLOAT')
print('fire_sound: peak %.2f  rms %.1f dB' % (abs(fire).max(), 20 * np.log10(np.sqrt((fire ** 2).mean()))))
