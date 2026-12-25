import { useEffect, useMemo, useState } from 'react';
import { encode } from 'uqr';
import { audio } from '../audio/engine';
import { Btn, Gem, Ico, IconBtn, Sheet, T } from '../ui/kit';
import { Pair } from './Boards';
import { NAMES, TEAMS, VILLAGES, choices, label, list, people } from './logic';
import type { Room } from './net';
import { SoundBox, SoundState } from './Sound';
import { VName, Village } from './Village';

export const inviteLink = (code: string) => `${location.origin}${location.pathname}?room=${code}`;
export function Qr({ text }: { text: string }) { const { data, size } = useMemo(() => encode(text, { ecc: 'M', border: 2 }), [text]); return <svg viewBox={`0 0 ${size} ${size}`} className="qr" role="img" aria-label="二维码 QR code" shapeRendering="crispEdges"><rect width={size} height={size} fill="#fff" /><path fill="#2a1650" d={data.flatMap((row, y) => row.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : '')).join('')} /></svg>; }
export function Invite({ code, onClose }: { code: string; onClose: () => void }) {
  const link = inviteLink(code), [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); audio.fx('chime'); setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); } };
  return <Sheet title={['邀请家人', 'Invite the family']} onClose={onClose}><div className="invite"><Qr text={link} /><p className="bigcode">{code.slice(0, 3)} {code.slice(3)}</p><input readOnly value={link} aria-label="邀请链接 Invitation link" onFocus={e => e.target.select()} />
    <div className="row">{'share' in navigator && <Btn v={['分享链接', 'Share link']} kind="gold" onClick={() => { navigator.share({ title: '独角兽圣诞派对 · Unicorn Christmas Party', text: `一起来玩！房间号 ${code} · Join our Christmas game! Room ${code}`, url: link }).catch(() => undefined); }} />}<Btn v={copied ? ['已复制！', 'Copied!'] : ['复制链接', 'Copy link']} onClick={() => void copy()} /></div>
    <p className="hint"><T v={['每位大人用自己的手机扫码或点链接。用 WhatsApp 或 FaceTime 视频看到彼此。', 'Every adult scans this or opens the link on their own phone. See each other on a WhatsApp or FaceTime call.']} /></p>
    <p className="hint"><T v={[`电视或大屏幕：打开网页，点「大屏幕」，输入 ${code}`, `TV or big screen: open the site, tap Big Screen and enter ${code}`]} /></p></div></Sheet>;
}

/** Anybody can name their own village. Everybody sees it at once, and it is fixed when the game starts. */
function Rename({ room }: { room: Room }) {
  const team = room.unit!.team, [open, setOpen] = useState(false), [name, setName] = useState(room.villages[team]), [busy, setBusy] = useState(false), [bad, setBad] = useState(false);
  useEffect(() => { if (!open) setName(room.villages[team]); }, [open, room.villages, team]);
  const save = async () => { setBusy(true); setBad(false); try { await room.rename(name); audio.fx('chime'); setOpen(false); } catch { setBad(true); } finally { setBusy(false); } };
  return <><button type="button" className="swapcap" onClick={() => { audio.fx('tap'); setOpen(true); }}><T row v={['给村庄改名', 'Rename our village']} /></button>
    {open && <Sheet title={['我们的村庄叫什么？', 'What is our village called?']} onClose={() => setOpen(false)}><form className="invite" onSubmit={e => { e.preventDefault(); void save(); }}><input value={name} maxLength={24} autoComplete="off" enterKeyHint="done" placeholder={VILLAGES[team]} aria-label="村庄名字 Village name" onChange={e => setName(e.target.value)} />{bad && <p className="hint problemnote" role="alert"><T v={['没有保存成功，请再试一次', 'Not saved. Please try again']} /></p>}
      <p className="hint"><T v={['中文、Deutsch、English 和表情都可以。游戏开始后不能再改', 'Chinese, German, English and emoji all work. It is fixed once the game starts']} /></p><div className="row"><Btn v={['用原来的名字', 'Original name']} onClick={() => setName(VILLAGES[team])} /><Btn v={['保存', 'Save']} kind="gold" className="big" type="submit" disabled={busy || !name.trim()} /></div></form></Sheet>}</>;
}

/** Which games are played this time: the host taps them on and off, everybody else sees the choice. */
function Games({ room }: { room: Room }) {
  const s = room.game!.settings, host = room.isHost, all = [...s.order, ...choices(s.duel).filter(x => !s.order.includes(x))].sort((a, b) => choices(s.duel).indexOf(a) - choices(s.duel).indexOf(b));
  return <section className="pickgames" role="group" aria-label="选择游戏 Choose the games"><h2><T row v={host ? ['玩哪几个游戏？', 'Which games?'] : ['今天玩这些', 'Today we play']} /></h2>
    <div>{all.filter(id => host || s.order.includes(id)).map(id => { const on = s.order.includes(id), face = <><Gem game={id} off={!on} /><T v={NAMES[id]} />{host && <i>{on && Ico.check}</i>}</>; return host ? <button type="button" key={id} aria-pressed={on} disabled={on && s.order.length < 2} className={on ? 'on' : ''} onClick={() => { audio.fx('select'); void room.host.toggle(id); }}>{face}</button> : <span key={id} className="on">{face}</span>; })}</div></section>;
}

export function Lobby({ room, onMenu }: { room: Room; onMenu: () => void }) {
  const [invite, setInvite] = useState(false), us = list(room.units), me = room.unit, duel = room.duel, ready = us.filter(u => u.ready || !room.online.has(u.id)), all = us.length >= 2 && us.filter(u => room.online.has(u.id)).every(u => u.ready);
  return <main className="screen lobby">
    <header className="top"><IconBtn label={['菜单', 'Menu']} onClick={onMenu}>{Ico.menu}</IconBtn><button type="button" className="codepill" onClick={() => { audio.fx('tap'); setInvite(true); }}><small><T row v={['房间号', 'Room code']} /></small><strong>{room.code.slice(0, 3)} {room.code.slice(3)}</strong></button><IconBtn label={['邀请', 'Invite']} onClick={() => setInvite(true)}>{Ico.plus}</IconBtn></header>
    <div className={`lobby-in ${duel ? 'duel' : ''}`}><Games room={room} /><div className="villages">{(me?.team === 'star' ? [...TEAMS].reverse() : TEAMS).map(k => { const t = us.filter(u => u.team === k), own = me?.team === k, sp = room.audioOf(k)?.slice(2); return <section key={k} className={`vcard v-${k}`}><Village team={k} level={t.length ? 1 + t.filter(u => u.ready).length : 0} />{!duel && <h2 className="fest"><VName team={k} /></h2>}{own && !duel && <Rename room={room} />}
      <div className="members">{t.map(u => { const on = room.online.has(u.id); return <div key={u.id} className={`member ${u.ready ? 'ready' : ''} ${on ? '' : 'away'} ${u.id === room.me ? 'mine' : ''}`}><Pair u={u} off={!on} /><b>{label(u)}</b><span className="tags">{u.id === room.meta?.host && <i title="主持人 Host">{Ico.play}<T row v={['主持', 'Host']} /></i>}{u.id === sp && <i>{Ico.sound}<T row v={['声音', 'Sound']} /></i>}</span><span className="state">{!on ? <T row v={['离线', 'Offline']} /> : u.ready ? <>{Ico.check}<T row v={['准备好了', 'Ready']} /></> : <T row v={['准备中', 'Getting ready']} />}</span></div>; })}
        {!t.length && <p className="hint"><T v={duel ? ['等待对手……', 'Waiting for your opponent…'] : ['等待村民到来……', 'Waiting for villagers…']} /></p>}{t.length > 0 && <SoundState room={room} team={k} />}{own && !duel && <SoundBox room={room} />}</div></section>; })}</div>
      <p className="toast"><T v={duel ? us.length < 2 ? ['对手扫码，或者点「加入游戏」输入房间号', 'Your opponent scans the code, or taps Join Game and types it'] : ['坐在一起玩？把一部手机调成静音', 'In the same room? Mute one phone'] : [`${us.length} 部手机，${people(room.units).length} 位家人，${ready.filter(u => u.ready).length} 队准备好了`, `${us.length} phones, ${people(room.units).length} people, ${ready.filter(u => u.ready).length} ready`]} /></p></div>
    <div className="dock">{us.length < 2 ? <Btn v={duel ? ['邀请对手', 'Invite your opponent'] : ['邀请家人', 'Invite the family']} kind="gold" className="big" onClick={() => setInvite(true)} /> : <div className="row"><Btn v={me?.ready ? ['已准备好', "I'm ready"] : ['准备好了', 'Ready!']} kind={me?.ready ? 'plain' : 'gold'} className={`big ${me?.ready ? 'isready' : ''}`} icon={me?.ready ? Ico.check : undefined} onClick={() => { audio.fx('chime'); void room.ready(!me?.ready); }} />{room.isHost && <Btn v={all ? ['开始游戏', 'Start the game'] : ['不等了，开始', 'Start anyway']} kind={all ? 'gold' : 'red'} className="big" onClick={() => void room.host.start()} />}</div>}
      {!room.isHost && <p className="hint"><T v={all ? ['大家都准备好了，主持人马上开始！', 'Everyone is ready. The host can start now!'] : ['等主持人开始游戏', 'The host will start the game']} /></p>}</div>
    {invite && <Invite code={room.code} onClose={() => setInvite(false)} />}
  </main>;
}
