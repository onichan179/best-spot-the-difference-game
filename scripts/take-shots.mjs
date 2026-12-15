// Retakes the 4 screenshots by really playing TWIN HARBOR in headless
// Chromium: (1) Harbor Dawn mid-hunt — three differences ringed on both
// pictures, five still hiding, counter up top; (2) the Bookshop, hard
// mode, with a golden hint ring pulsing; (3) the scene map with all six
// hand-painted scenes; (4) the Festival Rooftops clear screen with stars.
// Clicks go through the game's own guess path at the real diff centres.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire('/home/hatch/workspace/shot-tools/package.json');
const { chromium } = require('playwright-core');

const here = new URL('.', import.meta.url).pathname;
const shotsDir = here + '../screenshots';
mkdirSync(shotsDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
await page.goto('file://' + here + '../game/index.html');
await page.waitForTimeout(800);

// 1 — Harbor Dawn: click three real differences on the twin picture,
// leave five hiding, keep the clock healthy
const first = await page.evaluate(() => {
  const T = window.TWIN;
  T.setTime(118);
  return T.scenes[0].diffs.slice(0, 3).map(d => ({ x: d.x, y: d.y, id: d.id }));
});
for (const d of first) {
  const box = await page.locator('#viewB').boundingBox();
  await page.mouse.click(box.x + d.x / 640 * box.width, box.y + d.y / 480 * box.height);
  await page.waitForTimeout(420);
}
const after1 = await page.evaluate(() => ({
  found: window.TWIN.state.found.size,
  left: document.getElementById('left').textContent,
  score: window.TWIN.state.score,
}));
console.log('shot1 state', after1);
if (after1.found !== 3) throw new Error('expected 3 found, got ' + after1.found);
await page.waitForTimeout(500);
await page.screenshot({ path: shotsDir + '/1-harbor-hunt.jpg', type: 'jpeg', quality: 86 });
console.log('1-harbor-hunt');

// 2 — The Bookshop (hard): four found, then a hint ring on a fifth
await page.evaluate(() => {
  const T = window.TWIN;
  T.startScene(4, true);
  T.setTime(96);
  T.findNext(4);
});
await page.waitForTimeout(600);
await page.evaluate(() => window.TWIN.useHint());
await page.waitForTimeout(450);
const after2 = await page.evaluate(() => ({
  found: window.TWIN.state.found.size,
  left: document.getElementById('left').textContent,
  hintRings: document.querySelectorAll('.hintring').length,
}));
console.log('shot2 state', after2);
if (after2.found !== 4 || after2.hintRings < 1) throw new Error('bookshop shot state wrong');
await page.screenshot({ path: shotsDir + '/2-bookshop-hint.jpg', type: 'jpeg', quality: 86 });
console.log('2-bookshop-hint');

// 3 — scene map: all six scenes with their real painted thumbnails
await page.evaluate(() => window.TWIN.showMap());
await page.waitForTimeout(700);
await page.screenshot({ path: shotsDir + '/3-scene-map.jpg', type: 'jpeg', quality: 86 });
console.log('3-scene-map');

// 4 — Festival Rooftops cleared: find all ten through the guess path,
// stars + confetti + next-scene card
await page.evaluate(() => {
  const T = window.TWIN;
  T.startScene(5, true);
  T.setTime(74);
  T.findNext(10);
});
await page.waitForTimeout(1400);
const after4 = await page.evaluate(() => ({
  found: window.TWIN.state.found.size,
  endShown: document.getElementById('ovEnd').classList.contains('show'),
  title: document.getElementById('endTitle').textContent,
}));
console.log('shot4 state', after4);
if (after4.found !== 10 || !after4.endShown) throw new Error('festival clear state wrong');
await page.screenshot({ path: shotsDir + '/4-festival-cleared.jpg', type: 'jpeg', quality: 86 });
console.log('4-festival-cleared');

await browser.close();
