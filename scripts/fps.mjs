// Frame rate on the welcome screen with a 4x slower CPU: node scripts/fps.mjs [url]
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(process.argv[2] ?? 'http://localhost:5199/'); await p.waitForTimeout(2500);
const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
console.log('fps', await p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; const d = performance.now() - t; d < 4000 ? requestAnimationFrame(f) : r(Math.round(n / d * 1000)); }; f(); }))); await b.close();
