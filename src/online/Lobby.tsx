import { useMemo, useState } from 'react';
import { encode } from 'uqr';
import { audio } from '../audio/engine';
import { Btn, Ico, IconBtn, Sheet, T } from '../ui/kit';
import { Pair } from './Boards';
import { TEAMS, chosenCaptain, label, list, needsCaptain, people, speakerOf } from './logic';
import type { Room } from './net';
import { TEAM, Village } from './Village';

export const inviteLink = (code: string) => `${location.origin}${location.pathname}?room=${code}`;
function Qr({ text }: { text: string }) { const { data, size } = useMemo(() => encode(text, { ecc: 'M', border: 2 }), [text]); return <svg viewBox={`0 0 ${size} ${size}`} className="qr" role="img" aria-label="二维码 QR code" shapeRendering="crispEdges"><rect width={size} height={size} fill="#fff" /><path fill="#2a1650" d={data.flatMap((row, y) => row.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : '')).join('')} /></svg>; }
export function Invite({ code, onClose }: { code: string; onClose: () => void }) {
  const link = inviteLink(code), [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); audio.fx('chime'); setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); } };
  return <Sheet title={['邀请家人', 'Invite the family']} onClose={onClose}><div className="invite"><Qr text={link} /><p className="bigcode">{code.slice(0, 3)} {code.slice(3)}</p><input readOnly value={link} aria-label="邀请链接 Invitation link" onFocus={e => e.target.select()} />
    <div className="row">{'share' in navigator && <Btn v={['分享链接', 'Share link']} kind="gold" onClick={() => { navigator.share({ title: '独角兽圣诞派对 · Unicorn Christmas Party', text: `一起来玩！房间号 ${code} · Join our Christmas game! Room ${code}`, url: link }).catch(() => undefined); }} />}<Btn v={copied ? ['已复制！', 'Copied!'] : ['复制链接', 'Copy link']} onClick={() => void copy()} /></div>
    <p className="hint"><T v={['每位大人用自己的手机扫码或点链接。用 WhatsApp 或 FaceTime 视频看到彼此。', 'Every adult scans this or opens the link on their own phone. See each other on a WhatsApp or FaceTime call.']} /></p></div></Sheet>;
}

export function Lobby({ room, onMenu }: { room: Room; onMenu: () => void }) {
  const [invite, setInvite] = useState(false), us = list(room.units), me = room.unit, ready = us.filter(u => u.ready || !room.online.has(u.id)), all = us.length >= 2 && us.filter(u => room.online.has(u.id)).every(u => u.ready), missing = TEAMS.filter(k => needsCaptain(room.units, k));
  return <main className="screen lobby">
    <header className="top"><IconBtn label={['菜单', 'Menu']} onClick={onMenu}>{Ico.menu}</IconBtn><button type="button" className="codepill" onClick={() => { audio.fx('tap'); setInvite(true); }}><small><T row v={['房间号', 'Room code']} /></small><strong>{room.code.slice(0, 3)} {room.code.slice(3)}</strong></button><IconBtn label={['邀请', 'Invite']} onClick={() => setInvite(true)}>{Ico.plus}</IconBtn></header>
    <div className="lobby-in"><div className="villages">{(me?.team === 'star' ? [...TEAMS].reverse() : TEAMS).map(k => { const t = us.filter(u => u.team === k), cap = chosenCaptain(room.units, k)?.id, own = me?.team === k, full = t.filter(u => room.online.has(u.id)).every(u => u.ready), sp = speakerOf(room.units, room.online, k)?.id; return <section key={k} className={`vcard v-${k}`}><Village team={k} level={t.length ? 1 + t.filter(u => u.ready).length : 0} /><h2 className="fest"><T v={TEAM[k].name} /></h2>
      <div className="members">{t.length > 1 && (!cap ? full ? <div className="pickcap"><T v={own ? ['家人到齐了吗？一起选一位队长！', 'Is your family complete? Choose your captain!'] : ['正在选队长……', 'Choosing their captain…']} />{own && <Btn v={['我来当队长', "I'll be captain"]} kind="gold" onClick={() => void room.lead(true)} />}</div> : <p className="hint"><T v={['全家都准备好后，一起选队长', 'Once everyone is ready, choose your captain together']} /></p> : own && cap !== room.me ? <button type="button" className="swapcap" onClick={() => { audio.fx('tap'); void room.lead(true); }}><T row v={['换我当队长', 'Make me captain instead']} /></button> : null)}
        {t.map(u => { const on = room.online.has(u.id); return <div key={u.id} className={`member ${u.ready ? 'ready' : ''} ${on ? '' : 'away'} ${u.id === room.me ? 'mine' : ''}`}><Pair u={u} off={!on} /><b>{label(u)}</b><span className="tags">{u.id === room.meta?.host && <i title="主持人 Host">{Ico.play}<T row v={['主持', 'Host']} /></i>}{u.id === cap && <i><T row v={['队长', 'Captain']} /></i>}{u.id === sp && <i>{Ico.sound}<T row v={['主音响', 'Speaker']} /></i>}</span><span className="state">{!on ? <T row v={['离线', 'Offline']} /> : u.ready ? <>{Ico.check}<T row v={['准备好了', 'Ready']} /></> : <T row v={['准备中', 'Getting ready']} />}</span></div>; })}
        {!t.length && <p className="hint"><T v={['等待村民到来……', 'Waiting for villagers…']} /></p>}</div></section>; })}</div>
      <p className="toast"><T v={[`${us.length} 部手机，${people(room.units).length} 位家人，${ready.filter(u => u.ready).length} 队准备好了`, `${us.length} phones, ${people(room.units).length} people, ${ready.filter(u => u.ready).length} ready`]} /></p></div>
    <div className="dock">{us.length < 2 ? <Btn v={['邀请家人', 'Invite the family']} kind="gold" className="big" onClick={() => setInvite(true)} /> : <div className="row"><Btn v={me?.ready ? ['已准备好', "I'm ready"] : ['准备好了', 'Ready!']} kind={me?.ready ? 'plain' : 'gold'} className={`big ${me?.ready ? 'isready' : ''}`} icon={me?.ready ? Ico.check : undefined} onClick={() => { audio.fx('chime'); void room.ready(!me?.ready); }} />{room.isHost && <Btn v={all ? ['开始游戏', 'Start the game'] : ['不等了，开始', 'Start anyway']} kind={all ? 'gold' : 'red'} className="big" disabled={all && missing.length > 0} onClick={() => void room.host.start()} />}</div>}
      {all && missing.length > 0 ? <p className="hint"><T v={[`${missing.map(k => TEAM[k].name[0]).join('、')}还没有选队长`, `${missing.map(k => TEAM[k].name[1]).join(' and ')} still ${missing.length > 1 ? 'need' : 'needs'} a captain`]} /></p> : !room.isHost && <p className="hint"><T v={all ? ['大家都准备好了，主持人马上开始！', 'Everyone is ready. The host can start now!'] : ['等主持人开始游戏', 'The host will start the game']} /></p>}</div>
    {invite && <Invite code={room.code} onClose={() => setInvite(false)} />}
  </main>;
}
