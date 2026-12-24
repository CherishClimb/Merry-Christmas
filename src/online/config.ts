/** Accepts the firebaseConfig snippet from the Firebase console exactly as copied, or JSON. */
export interface FirebaseConfig { apiKey: string; authDomain?: string; databaseURL: string; projectId?: string; appId?: string }
export function parseConfig(raw: string | undefined): FirebaseConfig | null {
  const out: Record<string, string> = {};
  for (const m of (raw ?? '').matchAll(/["']?(apiKey|authDomain|databaseURL|projectId|appId)["']?\s*:\s*["']([^"']+)["']/g)) out[m[1]!] = m[2]!;
  return out.apiKey && out.databaseURL && !out.apiKey.startsWith('YOUR_') ? out as unknown as FirebaseConfig : null;
}
export const EMULATOR = import.meta.env.VITE_FIREBASE_EMULATOR === '1';
/** Test builds only: lets the end-to-end test look at the room. */
export const TEST = EMULATOR || import.meta.env.VITE_TEST_ROOM === '1';
export const CONFIG: FirebaseConfig | null = EMULATOR ? { apiKey: 'demo', databaseURL: 'http://127.0.0.1:9000?ns=demo-party-default-rtdb', projectId: 'demo-party' } : parseConfig(import.meta.env.VITE_FIREBASE_CONFIG as string | undefined);

const KEY = 'unicorn-online:v1';
export interface Saved { code?: string; active?: boolean; tv?: boolean; screen?: { team?: 'snow' | 'star' }; at?: number; profile?: Profile }
export interface Profile { name: string; avatar: string; deco?: 'santa' | 'antlers' | 'elf'; photo?: string; team: 'snow' | 'star' | ''; child?: { name: string; avatar: string; deco?: 'santa' | 'antlers' | 'elf'; photo?: string; age?: 'little' | 'explorer' | 'family' } }
export const saved = (): Saved => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Saved; } catch { return {}; } };
export const remember = (s: Partial<Saved>) => { try { localStorage.setItem(KEY, JSON.stringify({ ...saved(), ...s, at: Date.now() })); } catch { /* private mode */ } };
const PLAYED = 'unicorn-online:played';
/** Questions this phone has already hosted, in any room, so that a new room does not start again with the same ones. */
export const played = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem(PLAYED) ?? '{}') as Record<string, boolean>; } catch { return {}; } };
export const rememberPlayed = (change: Record<string, true | null>) => { try { localStorage.setItem(PLAYED, JSON.stringify(Object.fromEntries(Object.entries({ ...played(), ...change }).filter(([, v]) => v)))); } catch { /* private mode */ } };
/** A room this phone was in within the last day. */
export const lastRoom = () => { const s = saved(); return s.code && Date.now() - (s.at ?? 0) < 86_400_000 ? s : null; };
export const roomInLink = () => /[?&#]room=(\d{6})/.exec(location.search + location.hash)?.[1] ?? null;
/** A link that opens this device as a big screen instead of a player. */
export const tvInLink = () => /[?&#]tv=(\d{6})/.exec(location.search + location.hash)?.[1] ?? null;
