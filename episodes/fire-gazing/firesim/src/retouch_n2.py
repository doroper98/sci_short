"""night2 바닥판 손질: 담요를 뚫고 나온 어깨·장작 끝을 같은 천(같은 나무)의 옆자리로 덮는다. 모든 빛 층에 같은 자리바꿈을 하므로 불빛에 따라 자연스럽게 밝아진다.
  python retouch_n2.py <plates/night2_1080> <새 폴더>"""
import sys, glob, os
import numpy as np
from scipy.ndimage import map_coordinates
src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True)
H, W = 1920, 1080; Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def ell(cx, cy, rx, ry, f=.35): return 1 - sm((np.hypot((X - cx) / rx, (Y - cy) / ry) - 1) / f)
ops = []   # (mask, 가져올 x, 가져올 y)
def clone(m, dx, dy): ops.append((m, X + dx, Y + dy))
clone(ell(309, 950, 16, 13), -38, 6)
clone(ell(766, 981, 20, 14), 44, 1)
clone(ell(83, 894, 14, 10), -34, -1)
clone(ell(1004, 924, 15, 8), -38, 1)
clone(ell(316, 1340, 7, 14), -18, 0)
clone(ell(245, 1347, 8, 8), 20, 0)
# 왼쪽 담요를 뚫은 장작 조각: 왼쪽 천을 접힌 선(x 368)까지 잇고, 접힌 선을 조금 어둡게
box = sm((X - 342) / 5) * sm((369 - X) / 2) * sm((Y - 1238) / 8) * sm((1364 - Y) / 8); clone(box, -32, 0)
clone(sm((X - 366) / 2) * sm((376 - X) / 3) * sm((Y - 1238) / 8) * sm((1364 - Y) / 8), 9, 0)
fold = 1 - .35 * np.exp(-((X - 368) / 4.) ** 2) * sm((Y - 1238) / 12) * sm((1364 - Y) / 12)
# 오른쪽 장작 단면을 가로지른 천 띠: 같은 나이테에서 오른쪽 자리로. 가운데는 옆으로 민다
cx, cy, rx, ry = 713., 1332., 47., 82.; u, v = (X - cx) / rx, (Y - cy) / ry; rho = np.maximum(np.hypot(u, v), 1e-4)
m = sm((X - 689) / 4) * sm((726 - X) / 4) * (1 - sm((rho - .97) / .05))
ac = lambda q: np.arccos(np.clip(q / rho, -1, 1)); hi, lo, th = ac(-.55), ac(.24), ac(u)
q = np.clip((hi - th) / np.maximum(hi - lo, 1e-3), 0, 1); t2 = ac(.32) * (1 - q) + np.radians(24) * q
r2 = np.minimum(rho, .84 + .25 * (rho - .84)); ops.append((m, cx + r2 * np.cos(t2) * rx, cy + np.where(v < 0, -1, 1) * r2 * np.sin(t2) * ry))
ops.append((m * (1 - sm((rho - .5) / .12)), cx + (u + .75 - .35 * np.clip((u + .5) / .7, 0, 1)) * rx, Y))
for f in sorted(glob.glob(src + '/*.npy')):
    n = os.path.basename(f)
    if n == 'pos.npy':
        if not os.path.exists(f'{dst}/{n}'): os.symlink(os.path.abspath(f), f'{dst}/{n}')
        continue
    a = np.load(f).astype(np.float32); b = a.copy()
    for m, sx, sy in ops:
        i = np.nonzero(m > 1e-3); w = m[i][:, None]
        c = np.stack([map_coordinates(a[..., q], [sy[i], sx[i]], order=1, mode='nearest') for q in range(3)], -1); b[i] = b[i] * (1 - w) + c * w
    b *= fold[..., None]
    np.save(f'{dst}/{n}', b.astype(np.float16))
print('ok')
