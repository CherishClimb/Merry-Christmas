// Turns the chosen Wikimedia Commons originals into small local WebP files, china-photos.ts and CREDITS.md.
// Usage: node scripts/photos.mjs <folder with downloaded pictures> <list.json ...>   (only needed when photos change)
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import { chromium } from 'playwright-core';
const [, , dir, ...lists] = process.argv, all = lists.flatMap(f => JSON.parse(fs.readFileSync(f)));
// question id, country, Commons title, [Chinese, German] caption
const PICKS = [
  ['01', 'DE', 'Schwebebahn G15.jpg', '伍珀塔尔的空中列车，下面就是那条河', 'Die Wuppertaler Schwebebahn über dem Fluss'],
  ['02', 'DE', 'Oktopus-Orakel Paul mit Schuh.JPG', '章鱼Paul和一只足球鞋', 'Krake Paul mit einem Fußballschuh'],
  ['04', 'CN', 'Giant panda, Chongqing Zoo, China.JPG', '重庆动物园的大熊猫', 'Großer Panda im Zoo Chongqing'],
  ['04', 'DE', 'Panda-Zwillinge Leni und Lotti.jpg', '柏林的双胞胎Leni和Lotti', 'Die Berliner Zwillinge Leni und Lotti'],
  ['06', 'DE', 'Flamingos im Morgenrot.jpg', 'Zwillbrocker Venn的野生火烈鸟', 'Freie Flamingos im Zwillbrocker Venn'],
  ['07', 'DE', 'Wild boars in a park in Berlin-Spandau 03.jpg', '柏林公园里的野猪', 'Wildschweine in einem Berliner Park'],
  ['09', 'CN', 'Plateau pika of the Tibetan Plateau.jpg', '青藏高原上的高原鼠兔', 'Pfeifhasen im Hochland von Tibet'],
  ['10', 'CN', 'Giant panda, Chongqing Zoo, China.JPG', '重庆动物园的大熊猫', 'Ein Großer Panda im Zoo Chongqing'],
  ['11', 'DE', 'Spaghetti eis.jpg', '意面冰淇淋', 'Spaghettieis'],
  ['13', 'CN', 'Biang Biang Noodles at Qintangyizhan, Tianzhu, Beijing (20200412133323).jpg', '一碗Biangbiang面', 'Eine Schüssel Biangbiang-Nudeln'],
  ['14', 'DE', 'Schokoladenbrunnen im Imhoff-Schokoladenmuseum.JPG', '科隆巧克力博物馆的巧克力喷泉', 'Der Schokoladenbrunnen in Köln'],
  ['15', 'CN', 'Bronze head from Sanxingdui.JPG', '三星堆的青铜头像原件（不是冰淇淋）', 'Der echte Bronzekopf aus Sanxingdui (nicht das Eis)'],
  ['16', 'CN', 'Harbin Ice and Snow World 2010.jpg', '哈尔滨冰雪大世界', 'Die Eis- und Schneewelt in Harbin'],
  ['17', 'CN', 'Optics Valley Suspended Monorail (6).jpg', '武汉光谷空轨', 'Die Hängebahn in Wuhan'],
  ['17', 'DE', 'Schwebebahn ueber Strasse.jpg', '伍珀塔尔空中列车', 'Die Schwebebahn in Wuppertal'],
  ['18', 'CN', 'A train of Chongqing Rail Transit Line 2 coming through a residential building at Liziba.jpg', '重庆李子坝站', 'Die Station Liziba in Chongqing'],
  ['19', 'CN', '20260518-Scheepslift van de Drieklovendam (55309807268).jpg', '三峡升船机', 'Das Schiffshebewerk an der Drei-Schluchten-Talsperre'],
  ['19', 'DE', 'Schiffshebewerk Niederfinow 2024 Klemm.jpg', 'Niederfinow升船机', 'Das Schiffshebewerk Niederfinow'],
  ['20', 'DE', 'Magdeburg Kanalbrücke aerial view 13.jpg', '马格德堡水桥', 'Die Kanalbrücke bei Magdeburg'],
  ['21', 'DE', 'Schwebefähre Rendsburg NIK 2853.JPG', 'Rendsburg的悬空渡轮', 'Die Schwebefähre in Rendsburg'],
  ['22', 'CN', 'Panda Train "Anyi" at Chongqingxi Railway Station 20251121.jpg', '熊猫专列“安逸号”', 'Der Panda-Zug „Anyi“'],
  ['23', 'DE', 'Engste Straße der Welt.jpg', 'Reutlingen的Spreuerhofstraße', 'Die Spreuerhofstraße in Reutlingen'],
  ['24', 'CN', 'Guangzhou Circle 3.jpg', '广州圆大厦', 'Der Guangzhou Circle'],
  ['25', 'CN', 'Upside-down house at Foreigners Street, Chongqing.JPG', '重庆的一座倒立屋', 'Ein Haus, das kopfsteht, in Chongqing'],
  ['25', 'DE', 'Trassenheide- Das auf dem Kopf stehende Haus - geo.hlipp.de - 29856.jpg', 'Trassenheide的倒立屋', 'Das Haus auf dem Kopf in Trassenheide'],
  ['26', 'CN', 'Tientsin Eye, Yongle Bridge.jpg', '永乐桥上的天津之眼', 'Das „Auge von Tianjin“ auf der Yongle-Brücke'],
  ['27', 'DE', 'Kulturinsel 051014 1.JPG', 'Einsiedel文化岛的树屋', 'Baumhäuser auf der Kulturinsel Einsiedel'],
  ['28', 'DE', 'Happy Rizzi House Mai 2014.jpg', '不伦瑞克的Happy Rizzi House', 'Das Happy Rizzi House in Braunschweig'],
  ['29', 'DE', 'Bräutigamseiche Sept 2014b.jpg', '新郎橡树，梯子通向树上的信箱', 'Die Bräutigamseiche: Die Leiter führt zum Briefkasten'],
  ['32', 'CN', 'Bronze printing plate for an advertisement.jpg', '刘家功夫针铺的广告铜版，上面有白兔', 'Die Druckplatte der Werbung mit dem weißen Hasen'],
  ['35', 'DE', 'Sealife Oberhausen 2.jpg', 'Oberhausen的水族馆', 'Das Aquarium in Oberhausen'],
  ['37', 'CN', 'Steelbaoshan Cheung Chau.jpg', '长洲的包山', 'Der Brötchenturm auf Cheung Chau'],
  ['38', 'DE', 'Gengenbacher Rathaus als Adventskalenderhaus.jpg', 'Gengenbach市政厅的降临节日历', 'Der Adventskalender am Rathaus Gengenbach'],
];
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage(), rows = {}, credits = [];
for (const [id, land, title, zh, de] of PICKS) {
  const m = all.find(x => x.title === `File:${title}`), src = `${dir}/${createHash('md5').update(`File:${title}`).digest('hex').slice(0, 10)}.img`; if (!m || !fs.existsSync(src)) { console.log('missing', id, title); continue; }
  const r = await p.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const W = 900, H = 675, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = Math.max(W / i.width, H / i.height), draw = s => x.drawImage(i, (W - i.width * s) / 2, (H - i.height * s) / 2, i.width * s, i.height * s);
    // Tall and very wide pictures stay whole, on a blurred copy of themselves.
    const ratio = i.width / i.height; if (ratio < 1.1 || ratio > 1.7) { x.filter = 'blur(26px) brightness(.7)'; draw(k * 1.12); x.filter = 'none'; draw(Math.min(W / i.width, H / i.height)); } else draw(k); let q = .8, u; do { u = c.toDataURL('image/webp', q); q -= .08; } while (u.length > 120000 && q > .4); return { u, w: i.width, h: i.height }; }, `data:image/jpeg;base64,${fs.readFileSync(src).toString('base64')}`);
  const both = PICKS.filter(x => x[0] === id).length > 1, f = `q${id}${both ? land.toLowerCase() : ''}.webp`, buf = Buffer.from(r.u.split(',')[1], 'base64'); fs.writeFileSync(`public/photos/${f}`, buf);
  const by = m.by.replace(/^User:\s*\(WT-shared\)\s*|\s+at .*$|\s*\(talk\).*$/g, '').replace(/^user:/i, '').trim();
  (rows[id] ??= []).push({ land, f, alt: [zh, de], by, lic: m.lic, url: m.page }); credits.push(`| ${id} | ${f} | [${title.replace(/\|/g, '')}](${m.page}) | ${by} | ${m.lic} |`); console.log(f, r.w, r.h, Math.round(buf.length / 1024) + ' kB', by, m.lic);
}
fs.writeFileSync('src/online/china-photos.ts', `import type { Photo } from './china-questions';\n\n/** Photos shown with the answer, by question id. Files live in public/photos; written by scripts/photos.mjs. */\nexport const PHOTOS: Record<string, Photo[]> = {\n${Object.keys(rows).sort().map(id => `  '${id}': [\n${rows[id].map(r => `    ${JSON.stringify(r)},\n`).join('')}  ],\n`).join('')}};\n`);
fs.writeFileSync('public/photos/CREDITS.md', `# Photos of "China oder Deutschland?"\n\nAll pictures are real photographs from Wikimedia Commons. They were scaled down to 900 x 675 and saved as WebP; tall or wide ones stand on a blurred copy of themselves. Versions of CC BY-SA pictures stay under the same licence.\n\n| Question | File | Original | Author | Licence |\n| --- | --- | --- | --- | --- |\n${credits.join('\n')}\n`); await b.close();
