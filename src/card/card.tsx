import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import type { Given } from '../engine/awards';
import { Avatar } from '../art/Avatars';
import { Scene } from '../art/Scenes';
import { Unicorn } from '../art/Unicorn';

const W = 1200;
const ZH = '"ZCOOL KuaiLe",Fredoka,"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif', READ = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif', EN = 'Fredoka,"PingFang SC","Microsoft YaHei",sans-serif';

/** Renders a React SVG to an image through a data URL: nothing leaves the device. */
async function paint(node: React.ReactElement, w: number, h: number): Promise<HTMLImageElement> {
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.append(host); const root = createRoot(host);
  try {
    flushSync(() => root.render(node)); const svg = host.querySelector('svg')!; svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h)); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    await img.decode(); return img;
  } finally { root.unmount(); host.remove(); }
}
function fit(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, size: number, font: string, weight = 400) {
  let s = size; do { g.font = `${weight} ${s}px ${font}`; s -= 1; } while (s > 12 && g.measureText(text).width > max); g.fillText(text, x, y);
}
const round = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };

export async function makeCard(awards: Given[], total: Record<string, number>): Promise<Blob> {
  const n = awards.length, cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), rowH = 250, top = 560, H = Math.max(1600, top + rows * rowH + 420), year = new Date().getFullYear();
  const names = awards.map(a => a.player.name).join('');
  await Promise.allSettled([document.fonts.load(`60px "ZCOOL KuaiLe"`, '圣诞快乐独角兽派对' + names), document.fonts.load('600 60px Fredoka', 'Merry Christmas')]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const [bg, uni, ...avs] = await Promise.all([paint(<Scene id="village" />, W, H), paint(<Unicorn mood="celebrating" still />, 420, 480), ...awards.map(a => paint(<Avatar id={a.player.avatar} />, 260, 260))]);
  g.drawImage(bg!, 0, 0, W, H);
  const veil = g.createLinearGradient(0, 0, 0, H); veil.addColorStop(0, 'rgba(10,14,60,.35)'); veil.addColorStop(.5, 'rgba(16,18,74,.42)'); veil.addColorStop(1, 'rgba(16,18,74,.05)'); g.fillStyle = veil; g.fillRect(0, 0, W, H);
  // golden double border
  g.lineWidth = 10; g.strokeStyle = '#f0c46c'; round(g, 28, 28, W - 56, H - 56, 46); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#fff0c0'; round(g, 46, 46, W - 92, H - 92, 34); g.stroke();
  g.fillStyle = '#ffe08a'; for (const [x, y] of [[74, 74], [W - 74, 74], [74, H - 74], [W - 74, H - 74]] as const) star(g, x, y, 20);
  for (let i = 0; i < 90; i++) { g.globalAlpha = .4 + (i % 5) * .11; g.fillStyle = '#fff'; g.beginPath(); g.arc((i * 397) % W, (i * 733) % H, 1.6 + (i % 4) * 1.3, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.drawImage(uni!, 86, 84, 392, 448);
  g.textAlign = 'center'; g.shadowColor = 'rgba(6,8,40,.7)'; g.shadowBlur = 14; g.shadowOffsetY = 4; const tx = 800;
  g.fillStyle = '#ffe08a'; fit(g, `圣诞 ${year}`, tx, 190, 620, 104, ZH); g.fillStyle = '#fff'; fit(g, `Christmas ${year}`, tx, 276, 620, 72, EN, 600);
  g.fillStyle = '#ffd9e6'; fit(g, '独角兽圣诞派对', tx, 372, 600, 54, ZH); fit(g, 'Unicorn Christmas Party', tx, 428, 600, 42, EN, 500);
  const cw = (W - 140) / cols;
  awards.forEach((a, i) => {
    const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols, x = 70 + (W - 140 - inRow * cw) / 2 + (i % cols) * cw, y = top + r * rowH, cx = x + cw / 2;
    g.shadowBlur = 18; g.fillStyle = 'rgba(255,250,240,.95)'; round(g, x + 10, y + 34, cw - 20, rowH - 48, 30); g.fill(); g.shadowBlur = 0; g.shadowOffsetY = 0; g.lineWidth = 3; g.strokeStyle = '#eeb84c'; round(g, x + 17, y + 41, cw - 34, rowH - 62, 24); g.stroke();
    g.drawImage(avs[i]!, x + 26, y + 56, 124, 124); const lx = x + 158, lw = cw - 186; g.textAlign = 'left';
    g.fillStyle = '#3b2150'; fit(g, a.player.name, lx, y + 96, lw, 38, READ, 700); g.fillStyle = '#e0951c'; star(g, lx + 16, y + 126, 17); g.fillStyle = '#8a4b0c'; g.font = `600 36px ${EN}`; g.fillText(String(total[a.player.id] ?? 0), lx + 42, y + 139);
    g.textAlign = 'center'; g.fillStyle = '#b3182f'; fit(g, a.award.name[0], cx + (cw > 400 ? 0 : 62), y + 176, cw > 400 ? cw - 60 : lw, 30, READ, 700); g.fillStyle = '#5b4668'; fit(g, a.award.name[1], cx, y + 214, cw - 50, 25, EN, 500);
  });
  const by = H - 250; g.fillStyle = 'rgba(28,24,88,.72)'; round(g, 110, by - 62, W - 220, 206, 40); g.fill();
  g.textAlign = 'center'; g.fillStyle = '#ffe9ad'; fit(g, '最美好的圣诞魔法，就是我们在一起。', W / 2, by + 6, W - 290, 50, ZH); g.fillStyle = '#fff'; fit(g, 'The greatest Christmas magic is being together.', W / 2, by + 62, W - 290, 38, EN, 500); g.fillStyle = '#ffd9e6'; fit(g, '圣诞快乐！ Merry Christmas!', W / 2, by + 114, W - 290, 34, ZH);
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png'));
}
