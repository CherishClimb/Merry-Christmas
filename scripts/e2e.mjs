// End-to-end check of the production build, served from a sub-directory like GitHub Pages.
// Usage: npm run build && npm run e2e            (or: node scripts/e2e.mjs https://live.url/)
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const DIST = process.env.DIST ?? 'dist'; let URL_ = process.argv[2], server;
if (!URL_) { server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); let f = u.startsWith('/Merry-Christmas/') ? path.join(DIST, u.slice(17) || 'index.html') : ''; if (!f || !fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'text/plain' }); fs.createReadStream(f).pipe(r); }); await new Promise(o => server.listen(0, o)); URL_ = `http://localhost:${server.address().port}/Merry-Christmas/`; }
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=user-gesture-required'] }); const out = [], ok = (n, c, x = '') => { out.push([c, n]); console.log(c ? 'PASS' : 'FAIL', n, x); };
const page = async (more = {}) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, ...more }); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('response', r => r.status() >= 400 && p.errs.push(r.status() + ' ' + r.url())); p.setDefaultTimeout(9000); await p.goto(URL_); await p.waitForSelector('.home'); return [c, p]; };
const tap = (p, s) => p.locator(s).first().evaluate(e => e.click()); const by = async (p, t) => { if (t === 'Our family' || t === 'Quick Play') await tap(p, 'button:has-text("Local Game")'); await p.locator('button', { hasText: t }).first().evaluate(e => e.click()); };
const state = p => p.evaluate(() => JSON.parse(localStorage.getItem('unicorn-christmas-party:v1')));
const sums = s => { const o = Object.fromEntries(s.players.map(p => [p.id, 0])); for (const e of s.sessions[s.mode].ledger) for (const k in e.deltas) o[k] += e.deltas[k]; return o; };
const seed = (p, n) => p.evaluate(n => { const s = JSON.parse(localStorage.getItem('unicorn-christmas-party:v1')); s.players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: ['奶奶', 'Mia', 'Jörg', '小雨', 'Emma', '妈妈', 'Papa', 'Lili', 'Max'][i], avatar: ['panda', 'fox', 'santa', 'rabbit', 'cat', 'unicorn', 'elf', 'squirrel', 'reindeer'][i], age: i < 4 ? 'little' : 'family' })); s.settings.count = 5; localStorage.setItem('unicorn-christmas-party:v1', JSON.stringify(s)); }, n);
const bilingual = p => p.evaluate(() => [...document.querySelectorAll('.t')].filter(t => !t.children[0]?.textContent.trim() || !t.children[1]?.textContent.trim()).length + [...document.querySelectorAll('button')].filter(e => !e.querySelector('.t') && !e.getAttribute('aria-label') && !e.closest('.pgrid,.opts,.people')).map(e => e.outerHTML.slice(0, 80)).length);

async function adventure() {
  const [c, p] = await page({ acceptDownloads: true }); let untranslated = 0;
  await by(p, 'Create Game'); await p.waitForSelector('.notice .confirm, .profile'); if (await p.locator('.profile').count()) { ok('with Firebase the room form opens', true); await p.locator('header.top button').first().click(); } else { ok('without Firebase the online rooms explain themselves', (await p.locator('.notice').textContent()).includes('Local Game')); await by(p, '返回'); }
  await by(p, 'Our family'); for (const n of ['奶奶', 'Mia', 'Jörg']) { await by(p, 'Add player'); await p.fill('input:not([type=range])', n); await by(p, 'Save'); } ok('add players through the form', (await state(p)).players.length === 3);
  await p.reload(); await p.waitForSelector('.setup'); ok('family list survives reload', (await p.locator('.person:not(.addp)').count()) === 3); await seed(p, 9); await p.reload(); await by(p, "Let's party");
  const games = []; let reloads = 0, events = 0, steps = 0, scored = 0, wrong = 0;
  while (steps++ < 400) {
    const s = await state(p), se = s.sessions[s.mode], r = se.round; untranslated += await bilingual(p);
    if (s.screen === 'menu') { await by(p, "Let's go!"); }
    else if (s.screen === 'intro') await by(p, 'Start game');
    else if (s.screen === 'results') { games.push(r.game); await p.waitForSelector('.board'); await by(p, 'Continue'); }
    else if (s.screen === 'ceremony') break;
    else if (await p.locator('.burst').count()) await tap(p, '.burst');
    else if (r.phase === 'event') { events++; if (await p.locator('.giftbtn').count()) await tap(p, '.giftbtn'); const x = p.locator('.event .btn-gold'); await x.evaluate(e => { e.click(); e.click(); }); }
    else if (r.phase === 'ask') { await tap(p, '.ask .btn-gold'); await p.waitForSelector('.pgrid', { timeout: 6000 }); }
    else {
      const before = sums(s), cards = p.locator('.pcard'); await cards.nth(1).evaluate(e => e.click()); await cards.nth(4).evaluate(e => e.click());
      if (reloads < 2 && r.index === 2) { reloads++; await p.reload(); await p.waitForSelector('.pgrid'); if (await p.locator('.pcard.on').count() !== 2) ok('selection survives reload', false); }
      await p.locator('.next').evaluate(e => { e.click(); e.click(); e.click(); }); await p.waitForTimeout(30); scored++; const a = sums(await state(p)); const pts = { sound: 2, riddle: 3, says: 1, hunt: 2, likely: 2 }[r.game] * (r.events[r.index]?.type === 'golden' ? 2 : 1);
      if (a.p1 - before.p1 !== pts || a.p4 - before.p4 !== pts || a.p0 !== before.p0) wrong++, ok('score step', false, JSON.stringify([r.game, before, a, pts]));
    }
    await p.waitForTimeout(25);
  }
  const s = await state(p); ok('all five games played in order', games.join() === 'sound,riddle,says,hunt,likely', games.join()); ok('five gems unlock the ceremony', s.screen === 'ceremony' && s.sessions.adventure.gems.length === 5); const led = s.sessions.adventure.ledger; ok('every question scored exactly once', scored === 25 && led.filter(e => e.kind === 'answer').length === 25 && new Set(led.map(e => e.id)).size === led.length && wrong === 0, `${scored} questions, ${events} surprises`);
  ok('every label is bilingual', untranslated === 0, String(untranslated));
  await by(p, 'Skip animation'); await by(p, 'Give the awards'); await p.waitForTimeout(300); ok('nine awards', (await p.locator('.award').count()) === 9); await by(p, 'Continue'); await by(p, 'Make memory card'); await p.waitForSelector('.cardwrap img', { timeout: 25000 });
  const [d] = await Promise.all([p.waitForEvent('download'), by(p, 'Save picture')]); await d.saveAs('.shots/card.png'); const png = fs.readFileSync('.shots/card.png'); ok('memory card PNG downloads', png.readUInt32BE(0) === 0x89504e47 && png.length > 200000, `${png.readUInt32BE(16)}x${png.readUInt32BE(20)} ${Math.round(png.length / 1024)} KB ${d.suggestedFilename()}`);
  ok('no page errors (adventure)', !p.errs.length, p.errs.slice(0, 3).join(' | ')); await c.close();
}
async function quick() {
  const [c, p] = await page(); await seed(p, 9); await p.reload(); await by(p, 'Quick Play'); await p.locator('.node').nth(1).evaluate(e => e.click()); await by(p, 'Start game'); await tap(p, '.ask .btn-gold.big');
  await by(p, 'Everyone'); await tap(p, '.next'); let t = sums(await state(p)); ok('Everyone gives all nine players 3', Object.values(t).every(x => x === 3)); await tap(p, '.burst');
  await by(p, 'Undo last'); await p.waitForSelector('.pgrid'); t = sums(await state(p)); ok('Undo removes the points and reopens the question', Object.values(t).every(x => x === 0) && (await p.locator('.pcard.on').count()) === 9);
  const fit = await p.evaluate(() => { const g = document.querySelector('.pgrid').getBoundingClientRect(), n = document.querySelector('.next').getBoundingClientRect(); return n.bottom <= innerHeight && g.top > 0; }); ok('nine players and Next fit on a phone without scrolling', fit);
  await by(p, 'Nobody'); ok('Nobody moves on without points', Object.values(sums(await state(p))).every(x => x === 0) && (await state(p)).sessions.quick.round.index === 1);
  await tap(p, '[aria-label^="暂停和菜单"]'); await by(p, 'Correct scores'); await tap(p, '[aria-label^="减一"]'); await tap(p, '[aria-label^="加一"]'); await tap(p, '[aria-label^="加一"]'); ok('manual corrections, never negative', sums(await state(p)).p0 === 2); await by(p, 'Done');
  await by(p, 'End round early'); await p.locator('.confirm .btn-red').evaluate(e => e.click()); await p.waitForSelector('.board'); ok('end round early shows the board', (await state(p)).screen === 'results'); await by(p, 'Continue'); await by(p, 'Fresh scores'); await p.locator('.confirm .btn-red').evaluate(e => e.click()); ok('fresh scoreboard', (await state(p)).sessions.quick.ledger.length === 0);
  ok('no page errors (quick play)', !p.errs.length, p.errs.slice(0, 3).join(' | ')); await c.close();
}
async function offline() {
  const [c, p] = await page(); await seed(p, 2); const m = await p.evaluate(async () => { const l = document.querySelector('link[rel=manifest]').href; const j = await (await fetch(l)).json(); const reg = await navigator.serviceWorker.ready; const icons = await Promise.all(j.icons.map(async i => (await fetch(new URL(i.src, l))).ok)); return { scope: reg.scope, start: new URL(j.start_url, l).href, icons: icons.every(Boolean) }; });
  ok('service worker and manifest scoped to the sub-directory', m.scope === URL_ && m.start === URL_ && m.icons, m.scope); await p.waitForFunction(async () => (await navigator.serviceWorker.getRegistration()).active?.state === 'activated');
  await c.setOffline(true); await p.reload(); await p.waitForSelector('.home'); ok('opens offline', true);
  const ids = fs.readdirSync('public/sounds').filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4));
  const a = await p.evaluate(async ids => { const x = new OfflineAudioContext(1, 1, 44100); return Promise.all(ids.map(async i => { try { const d = await x.decodeAudioData(await (await fetch(`./sounds/${i}.mp3`)).arrayBuffer()); let s = 0; const ch = d.getChannelData(0); for (const v of ch) s += v * v; return [i, d.duration, Math.sqrt(s / ch.length)]; } catch (e) { return [i, 0, 0]; } })); }, ids);
  const bad = a.filter(([, d, r]) => d < 1.5 || r < .008); ok(`all ${ids.length} recordings decode offline and are audible`, !bad.length, bad.map(String).join(' '));
  await p.mouse.click(30, 300); await by(p, 'Quick Play'); await p.locator('.node').first().evaluate(e => e.click()); await p.locator('button', { hasText: 'Start game' }).click({ force: true }); await p.locator('.magicbell').click({ force: true }); await p.waitForSelector('.ringing'); ok('mystery sound starts offline', true); await p.waitForSelector('.magicbell:not(.ringing)', { timeout: 14000 }); ok('mystery sound finishes', !(await p.locator('text=did not load').count()));
  const fonts = await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('20px "LXGW WenKai"', '圣诞') && document.fonts.check('20px Alegreya'); }); ok('bundled fonts work offline', fonts); await c.close();
}
const res = await Promise.allSettled([adventure(), quick(), offline()]); res.forEach((r, i) => r.status === 'rejected' && ok(['adventure', 'quick', 'offline'][i] + ' finished', false, r.reason.message.split('\n').slice(0, 3).join(' ')));
await b.close(); server?.close(); const f = out.filter(o => !o[0]).length; console.log(`${out.length - f} passed, ${f} failed`); process.exit(f ? 1 : 0);
