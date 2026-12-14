// node extras/semi-flow-3d/render.mjs --stills 5 12 20 ... [--out DIR]
// node extras/semi-flow-3d/render.mjs --video [--procs 4] [--out DIR]
import path from 'node:path'; import fs from 'node:fs'; import {fileURLToPath, pathToFileURL} from 'node:url'; import {spawn} from 'node:child_process';
import * as THREE from 'three';
import {createRenderer} from './soft3d.mjs';
import * as W from './world.mjs';
import {drawOverlay} from './overlay.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const {createCanvas, GlobalFonts} = await import(pathToFileURL(path.join(root, 'pipeline/render/node_modules/@napi-rs/canvas/index.js')));
for (const w of ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold']) {
  GlobalFonts.registerFromPath(`/usr/share/fonts/opentype/inter/Inter-${w}.otf`, 'Inter');
  GlobalFonts.registerFromPath(`/usr/share/fonts/opentype/inter/InterDisplay-${w}.otf`, 'InterDisplay');
}
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('--out', path.join(root, 'outputs', 'semi-flow-3d')));
const WD = 1080, HT = 1920, FPS = 30, NF = Math.round(W.DURATION * FPS);
fs.mkdirSync(OUT, {recursive: true});

function makeFrame() {
  const R = createRenderer(WD, HT, 2), {W: worlds, A} = W.build(), cam = new THREE.PerspectiveCamera(35, WD / HT, 0.05, 300);
  const cv = createCanvas(WD, HT), c = cv.getContext('2d');
  // background: dark radial
  const bg = createCanvas(WD, HT), b = bg.getContext('2d');
  const g = b.createRadialGradient(540, 900, 80, 540, 900, 1250); g.addColorStop(0, '#24272e'); g.addColorStop(1, '#07080a');
  b.fillStyle = g; b.fillRect(0, 0, WD, HT);
  const ctx = {main: worlds.main};
  return t => {
    c.drawImage(bg, 0, 0);
    const which = W.camera(t, cam), list = W.apply(t, A, ctx);
    worlds.main.updateMatrixWorld(true); worlds.block.updateMatrixWorld(true);
    const img = c.getImageData(0, 0, WD, HT); R.composite(img.data, R.render(which === 'main' ? worlds.main : worlds.block, cam)); c.putImageData(img, 0, 0);
    // soft vignette + flash on the matched cuts
    const fl = Math.max(0, 1 - Math.abs(t - W.CUT_IN) / 0.18) + Math.max(0, 1 - Math.abs(t - W.CUT_OUT) / 0.18);
    if (fl > 0) { c.fillStyle = `rgba(255,214,160,${0.35 * fl})`; c.fillRect(0, 0, WD, HT); }
    drawOverlay(c, t, list, R.project, cam);
    return {cv, c};
  };
}

if (process.argv.includes('--chunk')) {          // worker: frames [a,b) → raw RGBA → ffmpeg segment
  const [a, b] = arg('--chunk').split(':').map(Number), seg = arg('--seg');
  const frame = makeFrame();
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${WD}x${HT}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-threads', '1', seg], {stdio: ['pipe', 'inherit', 'inherit']});
  for (let f = a; f < b; f++) {
    const {c} = frame(f / FPS); const buf = Buffer.from(c.getImageData(0, 0, WD, HT).data.buffer);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - a) % 30 === 0) console.log(`[${a}] ${f}/${b}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
} else if (process.argv.includes('--video')) {
  const P = Number(arg('--procs', 4)), per = Math.ceil(NF / P), segs = [];
  const runs = Array.from({length: P}, (_, k) => { const a = k * per, b = Math.min(NF, a + per), seg = path.join(OUT, `seg${k}.mp4`); segs.push(seg);
    return new Promise((res, rej) => spawn(process.execPath, [fileURLToPath(import.meta.url), '--chunk', `${a}:${b}`, '--seg', seg], {stdio: 'inherit'}).on('close', code => code ? rej(new Error('chunk ' + k)) : res())); });
  await Promise.all(runs);
  fs.writeFileSync(path.join(OUT, 'list.txt'), segs.map(s => `file '${s}'`).join('\n'));
  const final = path.join(OUT, arg('--name', 'semi-process-flow-en.mp4'));
  await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(OUT, 'list.txt'), '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', final], {stdio: 'inherit'}).on('close', c => c ? rej(new Error('concat')) : res()));
  console.log('wrote', final);
} else {
  const ts = process.argv.slice(process.argv.indexOf('--stills') + 1).filter(x => /^[0-9.]+$/.test(x)).map(Number);
  const frame = makeFrame(); fs.mkdirSync(path.join(OUT, 'stills'), {recursive: true});
  for (const t of ts) { const t0 = Date.now(); const {cv} = frame(t); const f = path.join(OUT, 'stills', `t${t.toFixed(1).padStart(4, '0')}.jpg`); fs.writeFileSync(f, await cv.encode('jpeg', 88)); console.log(f, Date.now() - t0, 'ms'); }
}
