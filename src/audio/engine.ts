import { SOUND_FILE, SOUND_GAIN } from '../data/sounds';
import { SONGS, chord, freq, parse } from './songs';

type Fx = 'tap' | 'select' | 'deselect' | 'sparkle' | 'chime' | 'tick' | 'go' | 'bell' | 'reveal' | 'fanfare' | 'boing' | 'gift' | 'applause' | 'whoosh' | 'overtake' | 'gem';
export interface Levels { master: number; music: number; sfx: number; mystery: number }

const base = import.meta.env.BASE_URL;
const url = (id: string) => `${base}sounds/${SOUND_FILE[id] ?? id}.mp3`;

/** One shared audio graph: music, effects and mystery sounds each have their own volume. */
class PartyAudio {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private music!: GainNode; private duck!: GainNode; private sfx!: GainNode; private mystery!: GainNode; private meter!: AnalyserNode; private wave = new Uint8Array(256); private verb!: ConvolverNode;
  private levels: Levels = { master: .9, music: .45, sfx: .8, mystery: 1 };
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private current: AudioBufferSourceNode | null = null;
  private playToken = 0;
  private timer = 0; private song = 0; private queue: { at: number; run: (t: number) => void }[] = []; private songEnd = 0;
  private lastFx = new Map<Fx, number>();

  /** Must be called from a tap: phones only allow sound after one. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const c = this.ctx = new Ctx();
      const g = (to: AudioNode) => { const n = c.createGain(); n.connect(to); return n; };
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(c.destination);
      this.master = g(comp); this.duck = g(this.master); this.music = g(this.duck); this.sfx = g(this.master); this.mystery = g(this.master); this.meter = c.createAnalyser(); this.meter.fftSize = 256; this.mystery.connect(this.meter);
      this.verb = c.createConvolver(); this.verb.buffer = this.impulse(c); const wet = c.createGain(); wet.gain.value = .32; this.verb.connect(wet); wet.connect(this.duck);
      this.setLevels(this.levels);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { this.stopMystery(); void c.suspend(); } else void c.resume();
      });
    }
    if (this.ctx.state !== 'running') void this.ctx.resume();
    if (!this.timer) { this.songEnd = this.ctx.currentTime + .3; this.timer = window.setInterval(() => this.schedule(), 200); }
  }
  /** False until the first tap on this phone. */
  get ready() { return this.ctx?.state === 'running'; }
  preload(id: string) { if (this.ctx) void this.buffer(id).catch(() => undefined); }
  setLevels(l: Levels) {
    this.levels = l;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(l.master, t, .03);
    this.music.gain.setTargetAtTime(l.music * .55, t, .05);
    this.sfx.gain.setTargetAtTime(l.sfx * .7, t, .03);
    this.mystery.gain.setTargetAtTime(l.mystery * 1.1, t, .03);
  }
  private impulse(c: AudioContext) {
    const n = Math.floor(c.sampleRate * 1.8), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    return b;
  }

  // ---- Music -------------------------------------------------------------
  private schedule() {
    const c = this.ctx!; if (c.state !== 'running') return;
    const now = c.currentTime;
    if (now > this.songEnd - 1 && !this.queue.length) this.compose(Math.max(now + .4, this.songEnd + 1.6));
    while (this.queue.length && this.queue[0]!.at < now + .6) { const q = this.queue.shift()!; if (q.at > now - .1) q.run(Math.max(q.at, now)); }
  }
  private compose(start: number) {
    const s = SONGS[this.song++ % SONGS.length]!, beat = 60 / s.bpm, ev: { at: number; run: (t: number) => void }[] = [];
    let end = start;
    // Two verses: gentle piano first, then music box an octave higher.
    for (let verse = 0; verse < 2; verse++) {
      const t0 = end; let t = t0;
      for (const { n, b } of parse(s.melody)) { if (n !== 'R') { const f = freq(n), len = b * beat; ev.push({ at: t, run: x => verse ? this.box(f * 2, x, len, .1) : this.piano(f, x, len, .2) }); } t += b * beat; }
      end = t; t = t0;
      for (const { n, b } of parse(s.chords)) {
        if (n !== 'R') {
          const notes = chord(n), pattern = s.beatsPerBar === 3 ? [0, 1, 2] : [0, 2, 1, 2];
          for (let i = 0; i < b; i++) {
            const semi = notes[pattern[i % pattern.length]!]! - (i % s.beatsPerBar === 0 ? 12 : 0), f = 261.63 * 2 ** ((semi - 12) / 12);
            ev.push({ at: t + i * beat, run: x => this.piano(f, x, beat * 1.4, .085) });
            if (s.bpm > 110 && i % 2 === 0) ev.push({ at: t + i * beat, run: x => this.shake(x, .018, this.music) });
          }
          for (const k of notes) ev.push({ at: t, run: x => this.pad(130.81 * 2 ** (k / 12), x, b * beat, .016) });
        }
        t += b * beat;
      }
    }
    this.queue = ev.sort((a, b) => a.at - b.at); this.songEnd = end;
  }
  private tone(type: OscillatorType, f: number, t: number, a: number, peak: number, dur: number, out: AudioNode, wet = false) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dur);
    o.connect(g); g.connect(out); if (wet) g.connect(this.verb);
    o.start(t); o.stop(t + a + dur + .05); return o;
  }
  private piano(f: number, t: number, len: number, v: number) {
    const d = Math.max(.7, len * 1.6);
    this.tone('triangle', f, t, .008, v, d, this.music, true); this.tone('sine', f * 2, t, .006, v * .28, d * .6, this.music); this.tone('sine', f * 3.01, t, .004, v * .1, d * .3, this.music);
  }
  private box(f: number, t: number, len: number, v: number) {
    this.tone('sine', f, t, .003, v, Math.max(1, len * 2), this.music, true); this.tone('sine', f * 2.76, t, .002, v * .3, .5, this.music, true); this.tone('sine', f * 5.4, t, .002, v * .1, .18, this.music);
  }
  private pad(f: number, t: number, len: number, v: number) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * 2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.5, len / 3)); g.gain.linearRampToValueAtTime(0, t + len + .2);
    o.connect(g); g.connect(this.music); g.connect(this.verb); o.start(t); o.stop(t + len + .3);
  }

  // ---- Effects -----------------------------------------------------------
  private bellTone(f: number, t: number, v: number, d = 1.4) { for (const [m, a, l] of [[1, 1, 1], [2, .5, .7], [2.99, .3, .5], [4.2, .16, .3]] as const) this.tone('sine', f * m, t, .003, v * a, d * l, this.sfx, m === 1); }
  private noise(t: number, dur: number, v: number, type: BiquadFilterType, f0: number, f1: number, out: AudioNode) {
    const c = this.ctx!, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; fl.type = type; fl.Q.value = 1.2;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * .25); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t);
  }
  private shake(t: number, v: number, out: AudioNode) { for (const f of [5200, 6700, 8100]) this.tone('sine', f * (.98 + Math.random() * .04), t, .002, v, .16, out); }

  fx(name: Fx) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + .01;
    if (t - (this.lastFx.get(name) ?? -9) < .07) return; // never stack the same sound
    this.lastFx.set(name, t);
    const run = (fs: number[], step: number, v: number, d = .9) => fs.forEach((f, i) => this.bellTone(f, t + i * step, v, d));
    switch (name) {
      case 'tap': this.tone('sine', 620, t, .003, .16, .09, this.sfx); break;
      case 'select': run([784, 1175], .06, .13, .5); break;
      case 'deselect': run([587, 440], .06, .08, .3); break;
      case 'sparkle': run([1568, 1976, 2349, 3136], .055, .06, .7); break;
      case 'chime': run([1047, 1319, 1568, 2093], .08, .11, 1); this.shake(t + .1, .03, this.sfx); break;
      case 'tick': this.tone('triangle', 880, t, .002, .3, .1, this.sfx); this.tone('sine', 1760, t, .002, .1, .06, this.sfx); break;
      case 'go': run([1047, 1568], .02, .2, 1); break;
      case 'bell': [0, .42, .84].forEach(d => { this.bellTone(659, t + d, .28, 2); this.shake(t + d, .05, this.sfx); }); break;
      case 'reveal': this.noise(t, .5, .1, 'bandpass', 500, 5000, this.sfx); run([523, 659, 784, 1047], .07, .13); break;
      case 'overtake': run([784, 988, 1175, 1568, 1976], .06, .12, .8); break;
      case 'gem': run([523, 784, 1047, 1319, 1568, 2093, 2637], .11, .13, 1.6); break;
      case 'boing': { const o = this.tone('triangle', 180, t, .005, .35, .5, this.sfx); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + .12); o.frequency.exponentialRampToValueAtTime(210, t + .26); o.frequency.exponentialRampToValueAtTime(430, t + .4); break; }
      case 'whoosh': this.noise(t, .8, .22, 'bandpass', 300, 3200, this.sfx); break;
      case 'gift': this.sample('present', .5, 1.6); run([1047, 1319, 1568], .1, .1); break;
      case 'applause': this.sample('applause', .55, 4); break;
      case 'fanfare': ([[523, 0, .16], [523, .18, .1], [523, .3, .1], [698, .42, .4], [659, .84, .16], [698, 1.02, .16], [784, 1.2, 1]] as const).forEach(([f, d, l]) => { for (const m of [1, 1.26, 1.5]) { this.tone('triangle', f * m, t + d, .015, .13, l + .25, this.sfx, true); this.tone('sawtooth', f * m, t + d, .03, .022, l + .1, this.sfx); } }); break;
    }
  }
  private sample(id: string, v: number, dur: number) {
    void this.buffer(id).then(b => { const c = this.ctx!, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur); s.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + dur); }).catch(() => undefined);
  }

  // ---- Mystery sounds ----------------------------------------------------
  private buffer(id: string) {
    let p = this.buffers.get(id);
    if (!p) {
      p = fetch(url(id)).then(r => { if (!r.ok) throw new Error(`sound ${id}: ${r.status}`); return r.arrayBuffer(); }).then(a => this.ctx!.decodeAudioData(a));
      p.catch(() => this.buffers.delete(id)); this.buffers.set(id, p);
    }
    return p;
  }
  /** Loaded and ready to play without a delay? Rejects when the recording cannot be loaded. */
  async load(id: string) { this.unlock(); if (!this.ctx) throw new Error('no audio'); await this.buffer(id); }
  /** How loud the mystery sound is right now, 0 to 1. */
  level() { if (!this.ctx || !this.current) return 0; this.meter.getByteTimeDomainData(this.wave); let m = 0; for (const v of this.wave) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 90); }
  /** Plays from the start every time; resolves when finished or replaced. Music fades out meanwhile. `max` seconds at most, with a gentle end. */
  async playMystery(id: string, max = 60): Promise<void> {
    this.unlock(); if (!this.ctx) throw new Error('no audio');
    this.stopMystery(); const token = ++this.playToken;
    const c = this.ctx; this.duck.gain.setTargetAtTime(0, c.currentTime, .06);
    try {
      const b = await this.buffer(id);
      if (token !== this.playToken) return;
      const s = c.createBufferSource(); s.buffer = b; const v = c.createGain(), vol = SOUND_GAIN[id] ?? 1, t = c.currentTime + .12; v.gain.setValueAtTime(vol, t); s.connect(v); v.connect(this.mystery); this.current = s;
      await new Promise<void>(res => { s.onended = () => res(); s.start(t); if (b.duration > max) { v.gain.setValueAtTime(vol, t + max - .7); v.gain.linearRampToValueAtTime(0, t + max); s.stop(t + max); } });
    } finally { if (token === this.playToken) { this.current = null; this.duck.gain.setTargetAtTime(1, c.currentTime + .4, .5); } }
  }
  stopMystery() { this.playToken++; if (this.current) { try { this.current.stop(); } catch { /* already ended */ } this.current = null; } if (this.ctx) this.duck.gain.setTargetAtTime(1, this.ctx.currentTime + .3, .5); }

  // ---- Optional device voice --------------------------------------------
  canSpeak() { return 'speechSynthesis' in window; }
  speak(zh: string, en: string) {
    if (!this.canSpeak()) return;
    const S = window.speechSynthesis; S.cancel(); if (this.ctx) this.duck.gain.setTargetAtTime(.15, this.ctx.currentTime, .1);
    [[zh, 'zh-CN'], [en, 'en-GB']].forEach(([text, lang], i) => {
      const u = new SpeechSynthesisUtterance(text); u.lang = lang!; u.rate = .92; u.pitch = 1.25; u.volume = this.levels.master;
      const v = S.getVoices().find(x => x.lang.replace('_', '-').startsWith(lang!.slice(0, 2))); if (v) u.voice = v;
      if (i) u.onend = u.onerror = () => { if (this.ctx) this.duck.gain.setTargetAtTime(1, this.ctx.currentTime, .4); };
      S.speak(u);
    });
  }
  hush() { if (this.canSpeak()) window.speechSynthesis.cancel(); }
}
export const audio = new PartyAudio();
