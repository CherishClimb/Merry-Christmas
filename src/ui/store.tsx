import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { load, reduce, save, totals, type Msg, type Session, type State } from '../engine/state';
import { audio } from '../audio/engine';

interface Store { st: State; ses: Session; total: Record<string, number>; send: (m: Msg) => void }
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [st, send] = useReducer(reduce, undefined, load);
  // Saved after every change, so closing the tab never loses a star.
  useEffect(() => { save(st); }, [st]);
  useEffect(() => { audio.setLevels(st.settings); }, [st.settings]);
  const ses = st.sessions[st.mode];
  const value = useMemo(() => ({ st, ses, total: totals(ses, st.players), send }), [st, ses]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx)!;
