// 구운 3D 프레임(outputs/<slug>/gl/NNNNN.jpg + NNNNN.json)을 읽는다. 없으면 tools/bake.mjs 를 먼저 돌린다.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), {loadImage} = createRequire(path.resolve(here, '../../pipeline/render/index.mjs'))('@napi-rs/canvas');
export const DIR = process.env.GL_DIR || path.resolve(here, '../../outputs/towed-array-sonar-remake/gl'), FPS = 30;
export const name = t => path.join(DIR, String(Math.round(t * FPS)).padStart(5, '0'));
let last = null;
export async function shot(t) { const f = name(t); if (last?.f === f) return last; if (!fs.existsSync(f + '.json')) throw new Error(`3D 프레임이 없습니다: ${f} — node episodes/towed-array-sonar-remake/tools/bake.mjs`); last = {f, img: await loadImage(fs.readFileSync(f + '.jpg')), Q: JSON.parse(fs.readFileSync(f + '.json', 'utf8'))}; return last; }
