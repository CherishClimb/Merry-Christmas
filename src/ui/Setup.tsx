import { useState } from 'react';
import { AGES, AVATARS } from '../data/avatars';
import type { Player } from '../engine/state';
import { Avatar } from '../art/Avatars';
import { useStore } from './store';
import { Btn, Confirm, Ico, IconBtn, Sheet, T } from './kit';
import { audio } from '../audio/engine';

const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function Editor({ p, isNew, taken, onSave, onRemove, onClose }: { p: Player; isNew: boolean; taken: string[]; onSave: (p: Player) => void; onRemove: () => void; onClose: () => void }) {
  const [d, setD] = useState(p); const name = d.name.trim();
  return <Sheet title={isNew ? ['添加玩家', 'Add a player'] : ['修改玩家', 'Edit player']} onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); if (name) onSave({ ...d, name }); }}>
      <div className="ed-top"><Avatar id={d.avatar} /><label><T v={['名字', 'Name']} /><input value={d.name} maxLength={14} autoFocus={isNew} autoComplete="off" enterKeyHint="done" onChange={e => setD({ ...d, name: e.target.value })} /></label></div>
      <div className="ages" role="radiogroup" aria-label="年龄 Age">{AGES.map(a => <button type="button" key={a.id} role="radio" aria-checked={d.age === a.id} className={d.age === a.id ? 'on' : ''} onClick={() => { audio.fx('tap'); setD({ ...d, age: a.id }); }}><T v={a.name} /><b>{a.range}</b></button>)}</div>
      <div className="avgrid" role="radiogroup" aria-label="头像 Avatar">{AVATARS.map(a => <button type="button" key={a.id} role="radio" aria-checked={d.avatar === a.id} className={`${d.avatar === a.id ? 'on' : ''} ${taken.includes(a.id) ? 'taken' : ''}`} onClick={() => { audio.fx('select'); setD({ ...d, avatar: a.id }); }}><Avatar id={a.id} /><T v={a.name} /></button>)}</div>
      <p className="trait"><T row v={AVATARS.find(a => a.id === d.avatar)!.trait} /></p>
      <div className="row sticky">{!isNew && <Btn v={['移除', 'Remove']} onClick={onRemove} />}<Btn v={['保存', 'Save']} kind="gold" type="submit" disabled={!name} /></div>
    </form></Sheet>;
}

export function Setup({ onReady, onBack }: { onReady: () => void; onBack: () => void }) {
  const { st, ses, send } = useStore(); const [edit, setEdit] = useState<{ p: Player; isNew: boolean } | null>(null); const [removing, setRemoving] = useState<Player | null>(null);
  const ps = st.players, set = (players: Player[]) => send({ t: 'players', players });
  const playing = [st.sessions.adventure, st.sessions.quick].some(s => s.ledger.length > 0 || s.round);
  const add = () => { const free = AVATARS.find(a => !ps.some(p => p.avatar === a.id)) ?? AVATARS[0]!; setEdit({ p: { id: newId(), name: '', avatar: free.id, age: 'family' }, isNew: true }); };
  const remove = (p: Player) => { set(ps.filter(x => x.id !== p.id)); setEdit(null); setRemoving(null); };
  void ses;
  return <main className="screen setup">
    <header className="top"><IconBtn label={['返回', 'Back']} onClick={onBack}>{Ico.back}</IconBtn><h1 className="fest"><T v={['谁来参加派对？', "Who's at the party?"]} /></h1><span className="iconbtn ghosted" /></header>
    <div className="people">
      {ps.map(p => <button type="button" key={p.id} className="person" onClick={() => { audio.fx('tap'); setEdit({ p, isNew: false }); }} aria-label={`修改 Edit ${p.name}`}><Avatar id={p.avatar} /><b>{p.name}</b><T v={AGES.find(a => a.id === p.age)!.name} /></button>)}
      {ps.length < 12 && <button type="button" className="person addp" onClick={() => { audio.fx('tap'); add(); }}><span className="addring">{Ico.plus}</span><T v={['添加玩家', 'Add player']} /></button>}
    </div>
    <div className="dock"><p className="hint"><T v={ps.length < 2 ? ['至少需要 2 位玩家，最多 12 位', 'You need 2 to 12 players'] : [`${ps.length} 位玩家准备好了，名单会自动保存`, `${ps.length} players ready. Your family is saved for next time`]} /></p><Btn v={['开始派对', "Let's party"]} kind="gold" className="big" disabled={ps.length < 2} onClick={onReady} /></div>
    {edit && <Editor p={edit.p} isNew={edit.isNew} taken={ps.filter(x => x.id !== edit.p.id).map(x => x.avatar)} onClose={() => setEdit(null)}
      onRemove={() => playing ? setRemoving(edit.p) : remove(edit.p)} onSave={p => { audio.fx('chime'); set(edit.isNew ? [...ps, p] : ps.map(x => x.id === p.id ? p : x)); setEdit(null); }} />}
    {removing && <Confirm title={['移除这位玩家？', 'Remove this player?']} text={[`${removing.name} 的星星也会离开排行榜。`, `${removing.name}'s stars will leave the leaderboard too.`]} yes={['移除', 'Remove']} onYes={() => remove(removing)} onNo={() => setRemoving(null)} />}
  </main>;
}
