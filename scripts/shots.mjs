// Visual check: node scripts/shots.mjs <outDir> <width> <height> [names] - needs `npm run dev -- --port 5199`.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [, , out, w = '390', h = '844', only] = process.argv; fs.mkdirSync(out, { recursive: true });
const N = Number(process.env.PLAYERS ?? 9);
const SCREENS = {
  home: 's.screen="home"', setup: 's.screen="setup"', menu: 's=play("sound",9);s=E.reduce(s,{t:"leaveResults"})', intro: 's=E.reduce(s,{t:"intro",game:"riddle"})',
  sound: 's=start("sound")', soundR: 's=reveal(start("sound"),3)', riddle: 's=start("riddle")', riddleR: 's=reveal(start("riddle"),2)', says: 's=start("says")', saysR: 's=reveal(start("says"),4)', hunt: 's=start("hunt")', likely: 's=start("likely")', likelyR: 's=reveal(start("likely"),1)',
  event: 's=toEvent("santa")', event2: 's=toEvent("golden")', results: 's=play("riddle",10)', ceremony: 's=play("riddle",10);s=E.reduce(s,{t:"leaveResults"});s.screen="ceremony"',
};
const ACT = {
  pause: ['sound', async p => { await p.click('[aria-label^="暂停"]'); await p.waitForTimeout(500); }], board: ['soundR', async p => { await p.click('[aria-label^="排行榜"]'); await p.waitForTimeout(500); }], boardD: ['riddleR', async p => { await p.click('[aria-label^="排行榜"]'); await p.click('text=By game'); await p.waitForTimeout(300); }],
  burst: ['soundR', async p => { await p.click('.next'); await p.waitForTimeout(1500); }], fly: ['riddleR', async p => { await p.click('.next'); await p.waitForTimeout(420); }], count: ['likely', async p => { await p.click('.btn-gold'); await p.waitForTimeout(250); }], edit: ['setup', async p => { await p.click('.person'); await p.waitForTimeout(400); }],
  show: ['ceremony', async p => p.waitForTimeout(11200)], podium: ['ceremony', async p => { await p.click('text=Skip animation'); await p.waitForTimeout(4200); }], awards: ['ceremony', async p => { await p.click('text=Skip animation'); await p.click('text=Give the awards'); await p.waitForTimeout(8000); }],
  finale: ['ceremony', async p => { await p.click('text=Skip animation'); await p.click('text=Give the awards'); await p.click('.dock .btn-gold'); await p.waitForTimeout(1800); }], resultsLate: ['results', async p => p.waitForTimeout(4500)],
};
const names = only ? only.split(',') : [...Object.keys(SCREENS), ...Object.keys(ACT)];
const b = await chromium.launch({ channel: 'chrome' }); const opt = { viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: +w < 900 }; const ctx = await b.newContext(opt);
const errors = [];
const one = async name => {
  const c = await b.newContext(opt), p = await c.newPage(); p.on('pageerror', e => errors.push(name + ': ' + e.message)); p.on('console', m => m.type() === 'error' && errors.push(name + ': ' + m.text()));
  p.setDefaultTimeout(6000); await p.goto('http://localhost:5199/');
  const base = ACT[name]?.[0] ?? name;
  const json = await p.evaluate(async ([code, N]) => {
    const E = await import('/src/engine/state.ts'); const names = ['奶奶 Oma', 'Mia', 'Leo', '小雨', 'Emma', '妈妈', 'Papa', 'Tante Lili', 'Onkel Max', '安安', 'Jonas', '爷爷']; const av = ['polarbear', 'babyunicorn', 'fox', 'rabbit', 'cat', 'unicorn', 'santa', 'squirrel', 'reindeer', 'panda', 'puppy', 'penguin'];
    let s = E.initialState(); s.players = names.slice(0, N).map((name, i) => ({ id: 'p' + i, name, avatar: av[i], age: i > 0 && i < 5 ? 'little' : 'family' })); s.settings = { ...s.settings, events: false };
    const R = () => s.sessions[s.mode].round, at = () => ({ round: R().id, index: R().index });
    const reveal = (x, k) => { s = E.reduce(x, { t: 'reveal', round: x.sessions[x.mode].round.id, index: x.sessions[x.mode].round.index }); s = E.reduce(s, { t: 'select', players: s.players.slice(1, 1 + k).map(p => p.id) }); return s; };
    const ans = i => { s = E.reduce(s, { t: 'reveal', ...at() }); s = E.reduce(s, { t: 'select', players: s.players.filter((_, k) => (i * i * 3 + k * k * 5 + i * k + k) % 7 < 3 - (k > 6)).map(p => p.id) }); s = E.reduce(s, { t: 'commit', ...at() }); };
    const play = (g, n) => { s = E.reduce(s, { t: 'start', game: g, seed: 5 }); for (let i = 0; i < n; i++) ans(i); if (!R().finished) s = E.reduce(s, { t: 'endRound' }); return s; };
    const start = g => { s = E.reduce(play('hunt', 6), { t: 'leaveResults' }); s = E.reduce(s, { t: 'start', game: g, seed: 11 }); for (let i = 0; i < 3; i++) ans(i); return s; };
    const toEvent = type => { s.settings.events = true; for (let k = 0; ; k++) { s.sessions = E.initialState().sessions; s = E.reduce(s, { t: 'start', game: 'sound', seed: k }); const e = Object.entries(R().events)[0]; if (e[1].type !== type) continue; for (let i = 0; i < +e[0]; i++) ans(i); return s; } };
    void reveal; void start; void toEvent; s = (0, eval)(`(E,s,reveal,play,start,toEvent)=>{${code};return s}`)(E, s, reveal, play, start, toEvent); return JSON.stringify(s);
  }, [SCREENS[base], N]);
  await p.addInitScript(j => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('unicorn-christmas-party:v1', j); } }, json); await p.goto('http://localhost:5199/'); await p.waitForSelector('.app'); await p.waitForTimeout(700);
  if (ACT[name]) await ACT[name][1](p).catch(e => errors.push(name + ': ' + e.message.split('\n')[0]));
  const over = await p.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('button,h1,h2,.pcard,.paper')) { if (e.closest('[hidden]')) continue; const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue; if (r.right > innerWidth + 1 || r.left < -1 || ((r.bottom > innerHeight + 1 || r.top < -1) && !e.closest('.sheet-body,.people,.board-in,.page'))) bad.push(`${e.className || e.tagName} ${Math.round(r.left)},${Math.round(r.top)}-${Math.round(r.right)},${Math.round(r.bottom)}`); } return bad; });
  if (over.length) errors.push(`${name}: outside view: ${over.slice(0, 4).join(' | ')}`);
  await p.screenshot({ path: `${out}/${name}.png` }); await c.close();
};
const q = [...names]; await Promise.all(Array.from({ length: 5 }, async () => { while (q.length) { const n = q.shift(); await one(n).catch(e => errors.push(n + ': ' + e.message.split('\n')[0])); } }));
// contact sheet
const cols = +w > +h ? 3 : 7, sw = Math.floor(1960 / cols); const pg = await ctx.newPage(); await pg.setViewportSize({ width: 1980, height: 1000 });
await pg.setContent(`<body style="margin:4px;background:#222;display:flex;flex-wrap:wrap;gap:4px;font:12px sans-serif;color:#fff">${names.filter(n => fs.existsSync(`${out}/${n}.png`)).map(n => `<div style="width:${sw - 6}px">${n}<img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(`${out}/${n}.png`).toString('base64')}"></div>`).join('')}`); await pg.waitForTimeout(400); await pg.screenshot({ path: `${out}/_sheet.png`, fullPage: true });
await b.close(); console.log(errors.length ? errors.join('\n') : 'no errors');
