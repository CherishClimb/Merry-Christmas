import { useState } from 'react';
import type { GameId } from '../data/types';
import { GAME_IDS } from '../data/games';
import { audio } from '../audio/engine';
import { Volumes } from '../ui/HostMenu';
import { Btn, Confirm, Gem, Ico, IconBtn, Sheet, T, join } from '../ui/kit';
import { Badge, Pair } from './Boards';
import { ProfileForm } from './Entry';
import { Invite } from './Lobby';
import { NAMES, captainOf, chosenCaptain, label, list, other, speakerOf, tally, type Settings, people } from './logic';
import type { Room } from './net';

const Switch = ({ on, set, v }: { on: boolean; set: (b: boolean) => void; v: readonly [string, string] }) => <div className="setrow"><T v={v} /><button type="button" className={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={join(v)} onClick={() => { audio.fx('tap'); set(!on); }}><i>{on ? Ico.check : null}</i></button></div>;
const Step = ({ value, by, min, max, unit, name, set }: { value: number; by: number; min: number; max: number; unit?: string; name: string; set: (n: number) => void }) => <span className="stepper"><IconBtn label={[`减少${name}`, `Less ${name}`]} onClick={() => set(Math.max(min, value - by))}>{Ico.minus}</IconBtn><b>{value}{unit && <small>{unit}</small>}</b><IconBtn label={[`增加${name}`, `More ${name}`]} onClick={() => set(Math.min(max, value + by))}>{Ico.plus}</IconBtn></span>;

function GameSettings({ room }: { room: Room }) {
  const g = room.game!, s = g.settings, save = (p: Partial<Settings>) => void room.host.settings({ ...s, ...p }), locked = g.phase !== 'lobby', off = GAME_IDS.filter(x => !s.order.includes(x));
  const move = (i: number, d: number) => { const o = [...s.order], [x] = o.splice(i, 1); o.splice(i + d, 0, x!); save({ order: o }); };
  const row = (id: GameId, i: number) => <li key={id} className={i < 0 ? 'dropped' : ''}><div className="setrow"><span className="gname"><Gem game={id} off={i < 0} /><T v={NAMES[id]} /></span>{!locked && <span className="ord">{i > 0 && <IconBtn label={['上移', 'Move up']} onClick={() => move(i, -1)} className="upd">{Ico.back}</IconBtn>}{(i < 0 || s.order.length > 1) && <IconBtn label={i < 0 ? ['加入', 'Add'] : ['移除', 'Leave out']} onClick={() => save({ order: i < 0 ? [...s.order, id] : s.order.filter(x => x !== id) })}>{i < 0 ? Ico.plus : Ico.close}</IconBtn>}</span>}</div>
    {i >= 0 && <div className="setrow nums"><Step name="题数 questions" value={s.n[id]} by={1} min={1} max={20} unit=" 题 Q" set={n => save({ n: { ...s.n, [id]: n } })} /><Step name="时间 time" value={s.t[id]} by={5} min={10} max={120} unit=" 秒 s" set={n => save({ t: { ...s.t, [id]: n } })} /></div>}</li>;
  return <div className="gset"><ol>{s.order.map(row)}{!locked && off.map(id => row(id, -1))}</ol>{locked && <p className="hint"><T v={['新的题数和时间从下一局开始', 'Changes apply from the next game']} /></p>}
    <Switch v={['自动进入下一题', 'Move on automatically']} on={s.auto} set={auto => save({ auto })} /><Switch v={['寻宝创意投票', 'Creativity vote in Treasure Hunt']} on={s.creative} set={creative => save({ creative })} /><Switch v={['最后一局双倍分', 'Double points in the last game']} on={s.double} set={double => save({ double })} /><Switch v={['背景音乐', 'Background music']} on={s.music} set={music => save({ music })} /><Switch v={['音效', 'Sound effects']} on={s.sfx} set={sfx => save({ sfx })} /></div>;
}

/** Everyone gets sound and room controls; the host can also run and repair the party. */
export function RoomMenu({ room, onClose, onLeave }: { room: Room; onClose: () => void; onLeave: () => void }) {
  const [tab, setTab] = useState<'main' | 'settings' | 'people' | 'edit'>('main'), [ask, setAsk] = useState<{ v: readonly [string, string]; text: readonly [string, string]; yes: readonly [string, string]; go: () => void } | null>(null), [invite, setInvite] = useState(false), [busy, setBusy] = useState(false);
  const g = room.game!, me = room.unit!, host = room.isHost, us = list(room.units), scores = tally(g, room.units).one, live = ['intro', 'ask', 'vote', 'reveal', 'board'].includes(g.phase), mySpeaker = speakerOf(room.units, room.online, me.team)?.id === room.me, capOf = (t: typeof me.team) => (g.phase === 'lobby' ? chosenCaptain(room.units, t) : captainOf(room.units, room.online, t))?.id, myCaptain = capOf(me.team) === room.me;
  if (invite) return <Invite code={room.code} onClose={() => setInvite(false)} />;
  const title = ({ main: [`房间 ${room.code}`, `Room ${room.code}`], settings: ['游戏设置', 'Game settings'], people: ['玩家和分数', 'Players and scores'], edit: ['修改我的资料', 'Edit my details'] } as const)[tab];
  return <><Sheet title={title} onClose={tab === 'main' ? onClose : () => setTab('main')}>
    {tab === 'main' && <div className="hostmenu">
      {host && <div className="menugrid">{live && (g.paused ? <Btn v={['继续游戏', 'Resume']} kind="gold" icon={Ico.play} onClick={() => { void room.host.resume(); onClose(); }} /> : <Btn v={['暂停', 'Pause']} kind="gold" icon={Ico.pause} onClick={() => { void room.host.pause(); onClose(); }} />)}<Btn v={['游戏设置', 'Settings']} onClick={() => setTab('settings')} /><Btn v={['玩家和分数', 'Players, scores']} onClick={() => setTab('people')} />
        {live && g.phase !== 'board' && <Btn v={['提前结束本局', 'End this game']} onClick={() => setAsk({ v: ['提前结束这一局？', 'End this game early?'], text: ['已经得到的分数会保留。', 'Everyone keeps their points.'], yes: ['结束', 'End it'], go: () => { void room.host.endRound(); onClose(); } })} />}{live && <Btn v={['直接颁奖', 'Go to awards']} onClick={() => setAsk({ v: ['现在就颁奖？', 'Go to the awards now?'], text: ['剩下的游戏会跳过。', 'The remaining games are skipped.'], yes: ['颁奖', 'Awards'], go: () => { void room.host.endGame(); onClose(); } })} />}</div>}
      <Switch v={['我是我们家的队长', 'I am our family captain']} on={myCaptain} set={on => void room.lead(on)} /><p className="hint"><T v={['「独角兽说」和「寻宝」由队长打勾。其他人只管玩！', 'The captain ticks who did it in Unicorn Says and Treasure Hunt. Everyone else just plays!']} /></p>
      <Switch v={['这部手机是主音响', 'This phone is the main speaker']} on={mySpeaker} set={on => void (on ? room.speaker(true) : room.speaker(false))} /><p className="hint"><T v={['每家一部主音响播放音乐和神秘声音，避免回声。其他手机点铃铛也能听。', 'One phone per family plays music and mystery sounds, so there is no echo. Others can still tap the bell.']} /></p>
      <Volumes /><div className="menugrid"><Btn v={['邀请家人', 'Invite']} onClick={() => setInvite(true)} />{g.phase === 'lobby' && <Btn v={['修改我的资料', 'Edit my details']} onClick={() => setTab('edit')} />}<Btn v={['离开', 'Leave']} icon={Ico.back} onClick={onLeave} />
        {host && <Btn v={['删除房间', 'Delete room']} kind="red" onClick={() => setAsk({ v: ['删除房间和所有数据？', 'Delete the room and all its data?'], text: ['所有人都会离开，分数无法恢复。', 'Everyone leaves and the scores cannot be restored.'], yes: ['删除', 'Delete'], go: () => void room.host.destroy() })} />}</div></div>}
    {tab === 'settings' && <GameSettings room={room} />}
    {tab === 'edit' && <ProfileForm first={me} busy={busy} submit={['保存', 'Save']} onDone={u => { setBusy(true); void room.edit(u).finally(() => { setBusy(false); setTab('main'); }); }} />}
    {tab === 'people' && <div className="folk">{us.map(u => { const on = room.online.has(u.id), cap = capOf(u.team) === u.id; return <article key={u.id}><div className="setrow"><Pair u={u} off={!on} /><b>{label(u)}</b><Badge team={u.team} /></div>
      {people({ [u.id]: u }).map(p => <div key={p.id} className="setrow"><b>{p.name}</b><span className="stepper"><IconBtn label={[`减分 ${p.name}`, `Take points from ${p.name}`]} onClick={() => void room.host.fix(p.id, -50)}>{Ico.minus}</IconBtn><b>{scores[p.id]?.total ?? 0}</b><IconBtn label={[`加分 ${p.name}`, `Give points to ${p.name}`]} onClick={() => void room.host.fix(p.id, 50)}>{Ico.plus}</IconBtn></span></div>)}
      <div className="row"><Btn v={['换村庄', 'Switch village']} className="small" onClick={() => void room.host.team(u.id, other(u.team))} />{!cap && <Btn v={['当队长', 'Make captain']} className="small" onClick={() => void room.host.captain(u.id)} />}{u.id !== room.me && <>{on && <Btn v={['当主持人', 'Make host']} className="small" onClick={() => setAsk({ v: ['交出主持权？', 'Hand over as host?'], text: [`${u.name} 会成为新的主持人。`, `${u.name} becomes the new host.`], yes: ['交给他们', 'Hand over'], go: () => { void room.host.transfer(u.id); onClose(); } })} />}<Btn v={['移除', 'Remove']} className="small" onClick={() => setAsk({ v: ['移除这位玩家？', 'Remove this player?'], text: [`${label(u)} 和他们的分数会离开排行榜。`, `${label(u)} and their points leave the leaderboard.`], yes: ['移除', 'Remove'], go: () => void room.host.kick(u.id) })} /></>}</div></article>; })}</div>}
  </Sheet>{ask && <Confirm title={ask.v} text={ask.text} yes={ask.yes} onNo={() => setAsk(null)} onYes={() => { const go = ask.go; setAsk(null); go(); }} />}</>;
}
