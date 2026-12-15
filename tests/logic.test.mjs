// Logic tests for TWIN HARBOR: load the shipped scene data the same way
// the browser does, then prove every scene is fair and complete — enough
// differences, all inside the picture, no two zones swallowing each
// other, every painter runs in both twins, and the game files reference
// nothing outside game/ (offline promise).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const here = new URL('.', import.meta.url).pathname;
const root = join(here, '..');
let pass = 0, fail = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra ?? ''); }
}

// load scenes.js in a bare sandbox (it attaches to globalThis)
const sandbox = { console };
vm.createContext(sandbox);
vm.runInContext(readFileSync(join(root, 'game/src/scenes.js'), 'utf8'), sandbox);
const SCENES = sandbox.TWIN_SCENES;
check('six scenes ship', Array.isArray(SCENES) && SCENES.length === 6);
check('difficulty ramps 8,8,9,9,10,10',
  SCENES.map(s => s.diffs.length).join(',') === '8,8,9,9,10,10',
  SCENES.map(s => s.diffs.length).join(','));
check('54 differences in total',
  SCENES.reduce((n, s) => n + s.diffs.length, 0) === 54);
check('every scene has a clock between 2:00 and 3:30',
  SCENES.every(s => s.time >= 120 && s.time <= 210));

for (const s of SCENES) {
  const ids = new Set(s.diffs.map(d => d.id));
  check(s.id + ': diff ids unique', ids.size === s.diffs.length);
  check(s.id + ': every diff inside the 640x480 picture with a sane radius',
    s.diffs.every(d => d.x > 0 && d.x < 640 && d.y > 0 && d.y < 480 && d.r >= 30 && d.r <= 60));
  check(s.id + ': every diff has a player-facing label',
    s.diffs.every(d => typeof d.label === 'string' && d.label.length > 8));
  // zones may touch (a train window inside the carriage) but no centre may
  // sit deep inside another zone, or the nearest-pick rule gets ambiguous
  let ambiguous = null;
  for (const a of s.diffs) for (const b of s.diffs) {
    if (a === b) continue;
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (dist < Math.min(a.r, b.r) * 0.45) ambiguous = a.id + '/' + b.id;
  }
  check(s.id + ': no diff centre buried in another zone', !ambiguous, ambiguous);
}

// every painter must run headless in both twins against a stub 2d context
function stubCtx() {
  const grad = { addColorStop() {} };
  const base = {
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {},
    ellipse() {}, fill() {}, stroke() {}, fillRect() {}, roundRect() {},
    quadraticCurveTo() {}, save() {}, restore() {}, translate() {}, rotate() {},
    clearRect() {}, drawImage() {},
  };
  return new Proxy(base, {
    get: (t, k) => (k in t ? t[k] : undefined),
    set: () => true,
  });
}
for (const s of SCENES) {
  let ok = true, err = '';
  try { s.draw(stubCtx(), false); s.draw(stubCtx(), true); }
  catch (e) { ok = false; err = e.message; }
  check(s.id + ': painter runs for original and twin', ok, err);
}

// offline promise: no external URLs, no fetch/XHR in the shipped game
function walk(dir) {
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const gameFiles = walk(join(root, 'game'));
check('game/ is a handful of static files', gameFiles.length >= 4 && gameFiles.length <= 12,
  gameFiles.length + ' files');
let external = [];
for (const f of gameFiles) {
  const text = readFileSync(f, 'utf8');
  if (/https?:\/\//.test(text)) external.push(f + ' (url)');
  if (/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(text)) external.push(f + ' (network)');
}
check('game makes no network requests and loads nothing external',
  external.length === 0, external.join('; '));
const index = readFileSync(join(root, 'game/index.html'), 'utf8');
check('index loads the three local modules in order',
  index.indexOf('src/scenes.js') < index.indexOf('src/audio.js') &&
  index.indexOf('src/audio.js') < index.indexOf('src/game.js'));
check('index shows a still-hiding counter', index.includes('STILL HIDING'));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
