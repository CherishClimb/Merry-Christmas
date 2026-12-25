import { useEffect, useState } from 'react';
import type { Bi } from '../data/types';
import { AGES, AVATARS } from '../data/avatars';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { Btn, Ico, IconBtn, T } from '../ui/kit';
import { Ava } from './Ava';
import { AvatarSheet } from './AvatarSheet';
import { Pair } from './Boards';
import { saved, remember, type Profile } from './config';
import { TEAMS, VILLAGES, label, type Child, type Look, type Unit } from './logic';
import { NetError, createRoom, joinRoom, peek, watch, type NewUnit, type Room, type VillageNames } from './net';
import { Names, VName, Village } from './Village';

export const failText = (e: unknown): Bi => ({
  offline: ['连不上网络，请检查一下再试', 'No connection. Please check your internet and try again'], none: ['找不到这个房间，请检查六位数字', 'No room with this code. Please check the six digits'], full: ['房间已经满了', 'This room is full'],
  setup: ['在线服务还没有完全设置好（请检查 Firebase 的匿名登录和数据库规则）', 'The online service is not fully set up yet (check anonymous sign-in and database rules in Firebase)'], unknown: ['出了点小问题，请再试一次', 'Something went wrong. Please try again'],
} as Record<string, Bi>)[e instanceof NetError ? e.kind : 'unknown']!;

/** Name, village, how you look, and an optional little teammate. Nothing else is ever asked. */
export function ProfileForm({ first, taken = [], submit, busy, onDone, duel }: { first?: Profile; taken?: string[]; submit: Bi; busy: boolean; onDone: (u: NewUnit) => void; duel?: boolean }) {
  const free = AVATARS.filter(a => !taken.includes(a.id)); const init = first ?? saved().profile;
  const [name, setName] = useState(init?.name ?? ''), [me, setMe] = useState<Look>(() => ({ avatar: init?.avatar ?? free[Math.floor(Math.random() * free.length)]?.id ?? 'unicorn', ...(init?.photo ? { photo: init.photo } : {}), ...(init?.deco ? { deco: init.deco } : {}) })), avatar = me.avatar, [team, setTeam] = useState(init?.team ?? '');
  const [duo, setDuo] = useState<boolean | null>(init ? !!init.child : null), [child, setChild] = useState<Child>(init?.child ?? { name: '', avatar: free.filter(a => a.id !== avatar)[Math.floor(Math.random() * Math.max(1, free.length - 1))]?.id ?? 'babyunicorn', age: 'little' }), [pick, setPick] = useState<'me' | 'child' | null>(null);
  const ok = duel ? !!name.trim() : !!name.trim() && !!team && duo !== null && (!duo || !!child.name.trim());
  const go = () => { if (duel && ok) { const { avatar, deco } = me, old = saved().profile; remember({ profile: { team: '', ...old, name: name.trim(), avatar, deco } }); onDone({ name: name.trim(), ...me, team: team || 'snow' }); return; } if (!ok || !team) return; const u: NewUnit = { name: name.trim(), ...me, team, ...(duo ? { child: { ...child, name: child.name.trim() } } : {}) }; const { photo: _, ...mine } = u, { photo: __, ...kid } = u.child ?? {} as Child; void _; void __; remember({ profile: { ...mine, team, ...(u.child ? { child: kid } : {}) } }); // photos never stay on the device
     onDone(u); };
  return <form className="profile" onSubmit={e => { e.preventDefault(); go(); }}>
    <section className="paper"><h2><T v={['你叫什么名字？', "What's your name?"]} /></h2><div className="whorow"><button type="button" className="avpick" onClick={() => setPick('me')} aria-label="选择你的头像 Choose your avatar"><Ava of={me} team={team || undefined} /><i>{Ico.plus}</i></button><input value={name} maxLength={14} autoComplete="off" enterKeyHint="done" placeholder="奶奶 / Mama" aria-label="你的名字 Your name" onChange={e => setName(e.target.value)} /></div></section>
    {!duel && <section><h2 className="fest"><T v={['选择你的圣诞村庄', 'Choose your Christmas Village']} /></h2><div className="teampick" role="radiogroup" aria-label="村庄 Village">{TEAMS.map(k => <button type="button" key={k} role="radio" aria-checked={team === k} className={`v-${k} ${team === k ? 'on' : ''}`} onClick={() => { audio.fx('select'); setTeam(k); }}><Village team={k} level={team === k ? 4 : 2} /><VName team={k} />{team === k && <span className="tick">{Ico.check}</span>}</button>)}</div></section>}
    {!duel && <section className="paper"><h2><T v={['你和小朋友一起玩吗？', 'Are you playing with a child?']} /></h2><div className="duo" role="radiogroup" aria-label="一起玩 Playing together"><button type="button" role="radio" aria-checked={duo === false} className={duo === false ? 'on' : ''} onClick={() => { audio.fx('select'); setDuo(false); }}><Pair u={me} /><T v={['我自己', 'Just me']} /></button><button type="button" role="radio" aria-checked={duo === true} className={duo ? 'on' : ''} onClick={() => { audio.fx('select'); setDuo(true); }}><Pair u={{ ...me, child }} /><T v={['我和小朋友', 'With a little teammate']} /></button></div>
      {duo && <div className="childbox"><div className="whorow"><button type="button" className="avpick" onClick={() => setPick('child')} aria-label="选择小朋友的头像 Choose the child's avatar"><Ava of={child} team={team || undefined} /><i>{Ico.plus}</i></button><input value={child.name} maxLength={14} autoComplete="off" enterKeyHint="done" placeholder="小朋友的小名 / Nickname" aria-label="小朋友的小名 Child's nickname" onChange={e => setChild({ ...child, name: e.target.value })} /></div>
        <div className="ages two" role="radiogroup" aria-label="年龄 Age">{AGES.slice(0, 2).map(a => <button type="button" key={a.id} role="radio" aria-checked={child.age === a.id} className={child.age === a.id ? 'on' : ''} onClick={() => { audio.fx('tap'); setChild({ ...child, age: a.id }); }}><T v={a.name} /><b>{a.range}</b></button>)}</div>
        <p className="hint"><T v={['你们共用一部手机，一起回答。答对了，每人都得分', 'You share one phone and answer together. When you are right, you both get the points']} /></p></div>}</section>}
    <div className="dock"><Btn v={busy ? ['请稍等……', 'One moment…'] : submit} kind="gold" className="big" type="submit" disabled={!ok || busy} /></div>
    {pick && <AvatarSheet title={pick === 'me' ? ['你的头像', 'Your picture'] : ['小朋友的头像', "The child's picture"]} look={pick === 'me' ? me : child} team={team || undefined} taken={[...taken, pick === 'me' ? (duo ? child.avatar : '') : avatar]} onChange={l => pick === 'me' ? setMe(l) : setChild({ name: child.name, age: child.age, ...l })} onClose={() => setPick(null)} />}
  </form>;
}

export function Entry({ mode, code: given, onRoom, onBack }: { mode: 'create' | 'duel' | 'join' | 'tv'; code?: string; onRoom: (r: Room) => void; onBack: () => void }) {
  const creating = mode === 'create' || mode === 'duel', [code, setCode] = useState(given ?? ''), [seen, setSeen] = useState<{ away: Unit[]; taken: string[]; villages: VillageNames; duel: boolean } | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<Bi | null>(null);
  const work = async (f: () => Promise<Room | void>) => { setBusy(true); setError(null); try { const r = await f(); if (r) onRoom(r); } catch (e) { setError(failText(e)); } finally { setBusy(false); } };
  const look = (c: string) => work(async () => { if (mode === 'tv') return watch(c); const p = await peek(c); const mine = Object.values(p.units).find(u => u.uid === p.uid); if (mine) return joinRoom(c, { claim: mine.id }); if (p.duel && Object.keys(p.units).length > 1 && !p.away.size) throw new NetError('full'); setSeen({ away: Object.values(p.units).filter(u => p.away.has(u.id)), taken: Object.values(p.units).flatMap(u => [u.avatar, u.child?.avatar ?? '']), villages: p.villages, duel: p.duel }); });
  useEffect(() => { if (!creating && given) void look(given); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const form = creating || seen, duel = mode === 'duel' || !!seen?.duel;
  return <Names.Provider value={seen?.villages ?? VILLAGES}><main className="screen entry">
    <header className="top"><IconBtn label={['返回', 'Back']} onClick={onBack}>{Ico.back}</IconBtn><h1 className="fest"><T v={mode === 'create' ? ['创建游戏', 'Create Game'] : mode === 'duel' ? ['两人对战', 'Duel for Two'] : seen ? [`加入房间 ${code}`, `Join room ${code}`] : mode === 'tv' ? ['大屏幕', 'Big Screen'] : ['加入游戏', 'Join Game']} /></h1><span className="iconbtn ghosted" /></header>
    <div className="entry-in">
      {error && <p className="paper problem" role="alert"><T v={error} /></p>}
      {!form && <form className="codeform" onSubmit={e => { e.preventDefault(); if (code.length === 6) void look(code); }}><div className="hosty"><Unicorn mood={busy ? 'thinking' : 'excited'} /></div><section className="paper"><h2><T v={['输入六位房间号', 'Enter the six-digit room code']} /></h2><input className="codeinput" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={6} value={code} placeholder="••••••" aria-label="房间号 Room code" onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />{mode === 'tv' && <p className="hint"><T v={['这台设备只显示比赛，不占玩家名额', 'This device only shows the game. It takes no player place']} /></p>}</section><Btn v={busy ? ['正在寻找……', 'Looking…'] : ['找到房间', 'Find the room']} kind="gold" className="big" type="submit" disabled={code.length !== 6 || busy} /></form>}
      {form && seen && seen.away.length > 0 && <section className="paper back"><h2><T v={['你已经在房间里了吗？', 'Were you already playing?']} /></h2><p className="hint"><T v={['点一下自己，分数都还在', 'Tap yourself. Your points are safe']} /></p><div className="backlist">{seen.away.map(u => <button type="button" key={u.id} className="chip" disabled={busy} onClick={() => { audio.fx('select'); void work(() => joinRoom(code, { claim: u.id })); }}><Pair u={u} /><b>{label(u)}</b></button>)}</div></section>}
      {form && duel && <p className="paper duelnote"><T v={creating ? ['一人一部手机，一对一比赛。先创建房间，再邀请对手', 'One phone each, one against one. Create the room, then invite your opponent'] : ['这是一场两人对战，准备好了吗？', 'This is a duel for two. Are you ready?']} /></p>}
      {form && <ProfileForm duel={duel} taken={seen?.taken} busy={busy} submit={creating ? ['创建房间', 'Create the room'] : duel ? ['接受挑战', 'Accept the challenge'] : ['加入派对', 'Join the party']} onDone={u => void work(() => mode !== 'join' ? createRoom(mode === 'duel' ? { ...u, team: 'snow' } : u, mode === 'duel') : joinRoom(code, { unit: u }))} />}
    </div>
  </main></Names.Provider>;
}
