// 아재개그 — 사용자가 준 제품 사진 두 장(새우깡 봉지, 고래밥 상자). 바탕만 지운 원본 그대로이고, 모양·글자·색은 고치지 않는다.
// 사진은 저장소에 넣지 않는다(공개 저장소). 작업 폴더의 outputs/dad-joke/photos/ 에 두고(git 이 무시하는 자리), 다른 자리면 DAD_JOKE_PHOTOS 로 알려 준다.
// 사진이 없으면 렌더를 멈춘다 — 빠진 채로 완성본이 나가지 않게.
import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module'; import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), {loadImage} = createRequire(path.resolve(here, '../../pipeline/render/index.mjs'))('@napi-rs/canvas');
const dir = process.env.DAD_JOKE_PHOTOS || path.resolve(here, '../../outputs/dad-joke/photos');
const get = f => { const p = path.join(dir, f); if (!fs.existsSync(p)) throw new Error(`제품 사진이 없습니다: ${p} — 사용자가 준 사진을 바탕만 지워 여기에 두거나 DAD_JOKE_PHOTOS 로 폴더를 알려 주세요(저장소에는 넣지 않음)`); return loadImage(fs.readFileSync(p)); };
export const PHOTO = {shrimp: await get('shrimp-snack.png'), whale: await get('whale-snack.png')};
/** 사진 한 장: 아랫변 가운데 (x, y), 높이 h, 커짐 q. 가로세로 비율은 그대로 */
export function photo(stage, im, x, y, h, q = 1) {
  if (q <= 0.01) return; const c = stage.ctx, H = h * q, w = H * im.width / im.height;
  c.save(); c.fillStyle = 'rgba(0,0,0,0.42)'; c.filter = 'blur(14px)'; c.beginPath(); c.ellipse(x, y - 6, w * 0.5, 17, 0, 0, 6.2832); c.fill(); c.filter = 'none';
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(im, x - w / 2, y - H, w, H); c.restore();
}

// 비의 매니저 물음에 사진을 띄우는 판(A)은 DAD_JOKE_RAIN_PHOTO 에 사진 파일을 줄 때만 만들어진다. 주지 않으면 구름만 나오는 판(B)이다.
export const RAIN = process.env.DAD_JOKE_RAIN_PHOTO ? await loadImage(fs.readFileSync(process.env.DAD_JOKE_RAIN_PHOTO)) : null;
/** 액자에 넣은 사진 한 장: 가운데 (x, y), 너비 w, 밝기 a. 사진은 손대지 않는다 */
export function framed(stage, im, x, y, w, a = 1) {
  if (a <= 0.01) return; const c = stage.ctx, h = w * im.height / im.width, b = 12;
  c.save(); c.globalAlpha = a; c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 34; c.shadowOffsetY = 12; c.fillStyle = '#E9E3D6'; c.fillRect(x - w / 2 - b, y - h / 2 - b, w + 2 * b, h + 2 * b); c.shadowColor = 'transparent';
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(im, x - w / 2, y - h / 2, w, h); c.restore();
}
