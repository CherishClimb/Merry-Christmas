import type { CSSProperties } from 'react';
import { Unicorn } from '../art/Unicorn';
import { Gem, Ico, T } from '../ui/kit';
import { NAMES, type Game } from './logic';

const german = (id: string) => id === 'china' || id === 'sound';
/** The winding path of the evening: collected gemstones light up and the unicorn flies on to the next game. Upwards on a phone, from left to right on a big screen. */
export function Trail({ g, wide }: { g: Game; wide?: boolean }) {
  const n = g.order.length, spot = (i: number) => wide ? { x: n < 2 ? 50 : 9 + i * 82 / (n - 1), y: i % 2 ? 46 : 74 } : ({ x: i % 2 ? 71 : 26, y: n < 2 ? 50 : 86 - i * 74 / (n - 1) }), side = (i: number) => wide ? { x: spot(i).x, y: spot(i).y - 34 } : ({ x: spot(i).x + (i % 2 ? -36 : 36), y: spot(i).y + 7 });
  const path = g.order.map((_, i) => { const b = spot(i); if (!i) return `M${b.x} ${b.y}`; const a = spot(i - 1); if (wide) { const m = (a.x + b.x) / 2; return `C${m} ${a.y} ${m} ${b.y} ${b.x} ${b.y}`; } const out = a.x < 50 ? 28 : -28, h = (a.y - b.y) / 3; return `C${a.x + out} ${a.y + h * .4} ${b.x - out} ${b.y + h * 1.4} ${b.x} ${b.y}`; }).join(' ');
  const from = g.gi ? side(g.gi - 1) : { x: -20, y: 98 }, to = side(g.gi);
  return <div className="partymap"><h1 className="fest"><T v={g.gi === 0 ? ['圣诞大冒险，出发！', 'The Christmas adventure begins!'] : g.gi === n - 1 ? ['最后一站！', 'The last stop!'] : ['飞往下一站！', 'On to the next stop!']} /></h1>
    <div className="trail"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={path} /></svg>
      {g.order.map((id, i) => <div key={id} className={`node ${i < g.gi ? 'got' : ''} ${i === g.gi ? 'now can' : ''}`} style={{ left: `${spot(i).x}%`, top: `${spot(i).y}%` }}><Gem game={id} off={i >= g.gi} />{i < g.gi && <span className="tick">{Ico.check}</span>}<span className="label"><T de={german(id)} v={NAMES[id]} /></span></div>)}
      <div className="walker" style={{ left: `${to.x}%`, top: `${to.y}%`, '--x0': `${from.x}%`, '--y0': `${from.y}%` } as CSSProperties}><Unicorn mood="excited" /></div></div>
    <p className="hint"><T v={[`已收集 ${g.gi} / ${n} 颗魔法宝石`, `${g.gi} of ${n} magical gemstones collected`]} /></p></div>;
}
