import { useEffect, useMemo, useState } from 'react';
import { GAMES } from '../data/games';
import { giveAwards } from '../engine/awards';
import { Avatar } from '../art/Avatars';
import { Picture } from '../art/Pictures';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { makeCard } from '../card/card';
import { useStore } from './store';
import { Btn, Gem, Ico, Star, T } from './kit';
import { Podium, RankList } from './Leaderboard';

export const Medal = ({ id }: { id: string }) => <Picture id={({ champion: 'star', brain: 'book', listener: 'bell', reflexes: 'thunder', hunter: 'map', comedian: 'laugh', friend: 'rainbow', magicstar: 'moon', heart: 'heart', explorer: 'footprints', snowflake: 'snowflake', helper: 'present' } as Record<string, string>)[id] ?? 'star'} />;
export const Sleigh = () => <svg viewBox="0 0 520 150" className="sleigh" aria-hidden="true"><path d="M96 86 C200 60 320 60 440 74" stroke="#a3512a" strokeWidth="4" fill="none" />
  {[440, 350, 260].map((x, i) => <g key={x} transform={`translate(${x} ${38 + i * 3})`}><g className="gallop" style={{ animationDelay: `${i * -.2}s` }}><ellipse cx="6" cy="46" rx="30" ry="16" fill="#a9693a" /><path d="M-14 54 l-14 26 M-4 60 l-2 26 M20 58 l8 26 M28 52 l20 20" stroke="#8a5533" strokeWidth="7" strokeLinecap="round" /><path d="M26 42 L40 10 54 22 40 50z" fill="#a9693a" /><g transform="translate(18 -34) scale(.62)"><Picture bare id="reindeer" /></g></g></g>)}
  <path d="M8 62 C4 100 20 122 60 122 H120 C150 122 158 96 150 78 C142 92 120 92 100 86 C92 60 60 84 40 76 C30 72 28 56 8 62z" fill="#d7263d" /><path d="M0 138 H150 C176 138 176 112 160 114" stroke="#ffd25e" strokeWidth="7" fill="none" strokeLinecap="round" /><path d="M14 80 C20 104 40 112 62 112 H122" stroke="#ffd25e" strokeWidth="4" fill="none" /><g transform="translate(66 -2) scale(.88)"><Picture bare id="santa" /></g><path d="M22 74 C10 20 66 22 60 78z" fill="#8a5533" /><path d="M32 32 q8 -12 18 0" stroke="#ffd25e" strokeWidth="5" fill="none" /></svg>;

/** Five glowing gems, flight, rainbow, lights, sleigh, then podium, awards and goodbye. */
export function Ceremony({ onExit }: { onExit: () => void }) {
  const { st, ses, total, send } = useStore(); const [act, setAct] = useState(0); const awards = useMemo(() => giveAwards(ses, st.players), [ses, st.players]);
  const [shown, setShown] = useState(0); const zero = useMemo(() => Object.fromEntries(st.players.map(p => [p.id, 0])), [st.players]); const [step, setStep] = useState(0);
  useEffect(() => { send({ t: 'ceremonySeen' }); }, [send]);
  useEffect(() => { // acts 0-5 play by themselves
    if (act === 0) audio.fx('gem'); if (act === 1) audio.fx('whoosh'); if (act === 2) audio.fx('sparkle'); if (act === 3) audio.fx('chime'); if (act === 4) audio.fx('bell'); if (act === 5) audio.fx('fanfare');
    if (act < 6) { const id = setTimeout(() => setAct(act + 1), [3200, 2600, 2400, 2200, 5200, 2200][act]); return () => clearTimeout(id); }
    if (act === 6) { const ids = [600, 1500, 2500].map((t, i) => setTimeout(() => { setStep(i + 1); audio.fx(i === 2 ? 'fanfare' : 'chime'); if (i === 2) setTimeout(() => audio.fx('applause'), 1200); }, t)); return () => ids.forEach(clearTimeout); }
  }, [act]);
  useEffect(() => { if (act !== 7 || shown >= awards.length) return; const id = setTimeout(() => { setShown(shown + 1); audio.fx('chime'); }, shown ? 750 : 300); return () => clearTimeout(id); }, [act, shown, awards.length]);
  const [card, setCard] = useState<{ url: string; blob: Blob } | 'busy' | 'error' | null>(null);
  const make = async () => { setCard('busy'); try { const blob = await makeCard(awards, total); setCard({ url: URL.createObjectURL(blob), blob }); audio.fx('gem'); } catch { setCard('error'); } };
  const file = card && typeof card === 'object' ? new File([card.blob], `unicorn-christmas-${new Date().getFullYear()}.png`, { type: 'image/png' }) : null;
  const canShare = !!file && !!navigator.canShare?.({ files: [file] });
  const download = () => { if (!file || !card || typeof card !== 'object') return; const a = document.createElement('a'); a.href = card.url; a.download = file.name; document.body.append(a); a.click(); a.remove(); };
  return <main className={`screen ceremony act${act}`}>
    {act < 6 && <div className="show" aria-live="polite">
      <div className="gemring">{GAMES.map((g, i) => <span key={g.id} style={{ '--i': i } as React.CSSProperties}><Gem game={g.id} /></span>)}</div>
      <div className="flyer"><Unicorn mood={act < 1 ? 'excited' : 'celebrating'} /></div>
      {act >= 4 && <Sleigh />}
      <h2 className="fest showline" key={act}><T v={([['五颗宝石一起发光！', 'All five gemstones are glowing!'], ['独角兽飞上天空！', 'The unicorn takes flight!'], ['彩虹出现在雪村上空', 'A rainbow over the snowy village'], ['圣诞彩灯全都亮了', 'Christmas lights everywhere'], ['看，圣诞老人来了！', 'Look, here comes Santa!'], ['冠军即将揭晓……', 'And the champions are…']] as const)[act]!} /></h2>
      <Btn v={['跳过动画', 'Skip animation']} kind="ghost" onClick={() => setAct(6)} /></div>}
    {act === 6 && <><div className="page"><h1 className="fest"><T v={['圣诞冠军榜', 'Christmas Champions']} /></h1><Podium score={total} step={step} /><div className="frame"><RankList before={zero} after={total} delay={2600} detail={false} tight={st.players.length > 8} /></div></div><div className="dock"><Btn v={['颁发奖项', 'Give the awards']} kind="gold" className="big" onClick={() => setAct(7)} /></div></>}
    {act === 7 && <><div className="page"><h1 className="fest"><T v={['每个人都有奖！', 'An award for everyone!']} /></h1><div className="awards">{awards.map((a, i) => <article key={a.player.id} className={`award paper ${i < shown ? 'in' : ''}`}><span className="aw-av"><Avatar id={a.player.avatar} /><i><Medal id={a.award.id} /></i></span><div><b>{a.player.name}</b><h3><T v={a.award.name} /></h3><small><T v={a.award.note} /></small></div></article>)}</div></div><div className="dock"><Btn v={['继续', 'Continue']} kind="gold" className="big" onClick={() => { setAct(8); audio.fx('gem'); }} /></div></>}
    {act >= 8 && <><div className="page finale"><Unicorn mood="celebrating" /><h1 className="fest"><T v={['最美好的圣诞魔法，就是我们在一起。', 'The greatest Christmas magic is being together.']} /></h1><div className="everyone">{st.players.map((p, i) => <figure key={p.id} style={{ animationDelay: `${i * .12}s` }}><Avatar id={p.avatar} /><figcaption>{p.name}</figcaption></figure>)}</div>
      {card && typeof card === 'object' && <div className="cardwrap"><img src={card.url} alt="圣诞家庭纪念卡 Family Christmas memory card" /></div>}{card === 'error' && <p className="paper"><T v={['纪念卡没有生成成功，请再试一次。', 'The memory card could not be made. Please try again.']} /></p>}</div>
      <div className="dock"><div className="row">{card && typeof card === 'object' ? <><Btn v={['保存图片', 'Save picture']} kind="gold" onClick={download} />{canShare && <Btn v={['分享', 'Share']} onClick={() => { navigator.share({ files: [file!], title: 'Unicorn Christmas Party' }).catch(() => undefined); }} />}</> : <Btn v={card === 'busy' ? ['正在绘制……', 'Painting…'] : ['制作纪念卡', 'Make memory card']} kind="gold" icon={<Star />} disabled={card === 'busy'} onClick={() => { void make(); }} />}<Btn v={['返回首页', 'Home']} icon={Ico.back} onClick={onExit} /></div></div></>}
  </main>;
}
