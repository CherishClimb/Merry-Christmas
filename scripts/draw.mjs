// Step 1 of the artwork: draws the vector originals to PNG. Step 2 is scripts/paint.py, which paints them in watercolour.
// Usage: npm run dev -- --port 5199   then   node scripts/draw.mjs <outDir> <NotoColorEmoji.ttf>
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ channel: 'chrome' });
const page = async (w, h, scale) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale })).newPage(); await p.goto('http://localhost:5199/gallery.html'); await p.waitForFunction('window.show'); return p; };
const snap = async (p, kind, id, hide = 0, name = id) => { await p.evaluate(([k, i, h]) => window.show(k, i, h), [kind, id, hide]); await p.screenshot({ path: `${out}/${kind}-${name}.png`, omitBackground: true }); };
const s = await page(1600, 1000, 1.2), sq = await page(280, 280, 1), v = await page(320, 200, 2), ids = await sq.evaluate('window.ids');
// scenes under the open sky are drawn without their sky: the painted night takes its place. The number says how many layers that is.
for (const [id, sky] of Object.entries({ village: 9, cottage: 0, tower: 5, library: 0, forest: 6, workshop: 0, living: 0, castle: 5, stage: 3 })) await snap(s, 'scene', id, sky);
for (const id of ids.pic) await snap(sq, 'pic', id); for (const id of ids.av) await snap(sq, 'av', id);
const wr = await page(640, 640, 1); await snap(wr, 'wreath', 'x');
for (const t of ['snow', 'star']) for (let n = 0; n < 6; n++) await snap(v, 'village', `${t}-${n}`, 10);
// the symbols of the question bank, from the open Noto Color Emoji font
const font = process.argv[3]; if (font) {
  const bank = [...new Set(['china-questions', 'soundbank'].flatMap(f => [...fs.readFileSync(`src/online/${f}.ts`, 'utf8').matchAll(/\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/gu)].map(m => m[0])))];
  const e = await (await b.newContext({ viewport: { width: 280, height: 280 } })).newPage(); await e.setContent(`<style>@font-face{font-family:N;src:url(data:font/ttf;base64,${fs.readFileSync(font).toString('base64')})}body{margin:0;background:transparent;display:grid;place-items:center;height:280px;font:200px/1 N}</style><b></b>`);
  for (const x of bank) { await e.evaluate(async c => { document.querySelector('b').textContent = c; await document.fonts.load('200px N', c); }, x); await e.screenshot({ path: `${out}/emo-${[...x].map(c => c.codePointAt(0).toString(16)).join('-')}.png`, omitBackground: true }); } console.log(bank.length, 'symbols');
}
await b.close(); console.log('drawn', ids.pic.length, 'pictures,', ids.av.length, 'avatars');
