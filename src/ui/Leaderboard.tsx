import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Bi } from '../data/types';
import { GAMES } from '../data/games';
import { ranks, roundTotals, totals, type Player } from '../engine/state';
import { Avatar } from '../art/Avatars';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { useStore } from './store';
import { Btn, Crown, Gem, Ico, IconBtn, Num, Star, T, join } from './kit';

type Score = Record<string, number>;
const order = (players: Player[], s: Score) => [...players].sort((a, b) => s[b.id]! - s[a.id]!);

/** Ranked rows that glide to their new places when `after` replaces `before`. */
export function RankList({ before, after, delay = 600, gained, moves, detail, compact, winners = [], tight }: { before: Score; after: Score; delay?: number; gained?: Score; moves?: boolean; detail?: boolean; compact?: boolean; winners?: string[]; tight?: boolean }) {
  const { st, ses } = useStore(); const players = st.players;
  const [now, setNow] = useState(before); const [settled, setSettled] = useState(false);
  const box = useRef<HTMLDivElement>(null); const [cols, setCols] = useState(1);
  useEffect(() => { const id = setTimeout(() => { setNow(after); setSettled(true); }, delay); return () => clearTimeout(id); }, [after, delay]);
  useLayoutEffect(() => {
    const f = () => { const w = box.current?.clientWidth ?? 360; setCols(w > 620 && (innerHeight < 620 || players.length > 6) ? 2 : 1); };
    f(); addEventListener('resize', f); return () => removeEventListener('resize', f);
  }, [players.length]);
  const rank = ranks(now), rankBefore = ranks(before), rankAfter = ranks(after), pos = order(players, now).map(p => p.id);
  const per = useMemo(() => detail ? GAMES.map(g => totals(ses, players, g.id)) : [], [detail, ses, players]);
  const rowH = detail ? 60 : compact || tight ? 46 : 56, rows = Math.ceil(players.length / cols);
  return <div ref={box} className={`ranklist ${compact ? 'compact' : ''}`} style={{ height: rows * rowH }} role="list">
    {players.map(p => {
      const i = pos.indexOf(p.id), col = Math.floor(i / rows), row = i % rows, up = rankBefore[p.id]! - rankAfter[p.id]!, won = winners.includes(p.id);
      return <div key={p.id} role="listitem" className={`rankrow r${rank[p.id]} ${won ? 'won' : ''} ${settled && up > 0 ? 'rose' : ''}`} style={{ height: rowH - 6, width: `calc(${100 / cols}% - ${cols > 1 ? 6 : 0}px)`, transform: `translate(calc(${col * 100}% + ${col * 12}px), ${row * rowH}px)`, zIndex: won ? 2 : 1 }}>
        <b className="rk">{rank[p.id]}</b>
        <span className="rav"><Avatar id={p.avatar} />{rank[p.id] === 1 && now[p.id]! > 0 && <Crown />}
          {won && !settled && <span className="fly" aria-hidden="true">{[0, 1, 2, 3, 4].map(k => <i key={k} style={{ '--a': `${-150 + k * 30}deg`, animationDelay: `${k * 70}ms` } as CSSProperties}><Star /></i>)}</span>}</span>
        <span className="rwho">
          <span className="rname">{p.name}{settled && moves && up !== 0 && <em className={up > 0 ? 'up' : 'down'}>{up > 0 ? '▲' : '▼'}{Math.abs(up)}</em>}{compact && settled && up > 0 && <em className="over"><T row v={['超越！', 'Moved up!']} /></em>}</span>
          {detail && <span className="rdetail">{per.map((s, k) => <i key={k} title={join(GAMES[k]!.name)}><Gem game={GAMES[k]!.id} />{s[p.id]}</i>)}</span>}
        </span>
        {!detail && gained && gained[p.id]! > 0 && <span className="rgain">+{gained[p.id]}</span>}
        <span className="rtotal"><Num to={now[p.id]!} /><Star /></span>
      </div>;
    })}
  </div>;
}

const PLACE: Bi[] = [['冠军', 'First'], ['亚军', 'Second'], ['季军', 'Third']];
export function Podium({ score, step }: { score: Score; step: number }) {
  const { st } = useStore(); const rank = ranks(score), top = order(st.players, score).slice(0, 3);
  const slots = [top[1], top[0], top[2]];
  return <div className="podium">{slots.map((p, i) => {
    if (!p) return <div key={i} />;
    const r = rank[p.id]!, place = [2, 1, 3][i]!, shown = step >= 4 - place;
    return <div key={p.id} className={`pod pod${r} ${shown ? 'in' : ''}`}><div className="podman">{r === 1 && score[p.id]! > 0 && <Crown />}<Avatar id={p.avatar} /><b>{p.name}</b><span className="pscore">{score[p.id]}<Star /></span></div>
      <div className="podblock"><strong>{r}</strong><T v={PLACE[r - 1] ?? PLACE[2]!} /></div></div>;
  })}</div>;
}

/** Full-screen Christmas Champions board. With `reveal` it plays the award-ceremony entrance. */
export function Board({ reveal, onClose, closeLabel, onUndo, title, children }: { reveal?: boolean; onClose: () => void; closeLabel: Bi; onUndo?: () => void; title?: Bi; children?: React.ReactNode }) {
  const { st, ses, total } = useStore(); const r = ses.round;
  const before = reveal && r ? r.before : total;
  const gained = useMemo(() => r ? roundTotals(ses, st.players, r.id) : undefined, [ses, r, st.players]);
  const [step, setStep] = useState(reveal ? 0 : 3), [detail, setDetail] = useState(false);
  useEffect(() => {
    if (!reveal) return; audio.fx('bell');
    const ids = [900, 1700, 2600].map((t, i) => setTimeout(() => { setStep(i + 1); audio.fx(i === 2 ? 'fanfare' : 'chime'); if (i === 2) setTimeout(() => audio.fx('applause'), 900); }, t));
    return () => ids.forEach(clearTimeout);
  }, [reveal]);
  return <div className="board" role="region" aria-label="圣诞冠军榜 Christmas Champions">
    <div className="board-in"><h1 className="fest"><T v={title ?? ['圣诞冠军榜', 'Christmas Champions']} /></h1>
      <Podium score={total} step={step} />
      <div className="frame"><RankList before={before} after={total} delay={reveal ? 3000 : 0} gained={gained} moves={!!r && Object.values(r.before).some(v => v > 0)} detail={detail} tight={st.players.length > 8} /></div>
      {children}
      <p className="cheer"><T v={['每一颗星星都让圣诞更亮！', 'Every single star makes Christmas brighter!']} /></p></div>
    <div className="dock"><Btn v={detail ? ['显示总分', 'Totals'] : ['各游戏得分', 'By game']} onClick={() => setDetail(d => !d)} aria-pressed={detail} />{onUndo && <Btn v={['撤销', 'Undo']} icon={Ico.undo} onClick={onUndo} />}<Btn v={closeLabel} kind="gold" onClick={onClose} /></div>
  </div>;
}

export interface BurstInfo { key: number; before: Score; after: Score; winners: string[]; points: number; magic: boolean }
/** Short celebration after each scored question. Tap anywhere to move on. */
export function Burst({ info, onDone }: { info: BurstInfo; onDone: () => void }) {
  const done = useRef(onDone); done.current = onDone;
  const a = ranks(info.before), b = ranks(info.after), overtook = info.winners.some(id => b[id]! < a[id]!);
  useEffect(() => {
    audio.fx(info.magic ? 'gem' : 'chime');
    const t1 = setTimeout(() => overtook && audio.fx('overtake'), 950), t2 = setTimeout(() => done.current(), info.magic ? 4200 : 2700);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [info, overtook]);
  return <div className={`veil burst ${info.magic ? 'magic' : ''}`} onClick={onDone} role="status">
    {info.magic && <div className="magicbow" aria-hidden="true" />}
    <div className="burst-in"><div className="burst-top"><Unicorn mood={info.magic ? 'laughing' : 'celebrating'} /><div className="plus">+{info.points}<Star /></div></div>
      {info.magic && <h2 className="fest"><T v={['独角兽魔法！', 'Unicorn Magic!']} /></h2>}
      <RankList compact before={info.before} after={info.after} winners={info.winners} delay={650} /><small><T row v={['轻点继续', 'Tap to continue']} /></small></div></div>;
}
export { IconBtn };
