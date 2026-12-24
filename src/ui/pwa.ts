import { useRegisterSW } from 'virtual:pwa-register/react';
import { useEffect, useState } from 'react';

/**
 * New versions install themselves (see public/refresh.js). A phone that comes back
 * to the welcome screen also looks for one; nothing is checked during a game.
 */
export function usePwa() {
  const [reg, setReg] = useState<ServiceWorkerRegistration>();
  const { offlineReady: [offline] } = useRegisterSW({ onRegisteredSW: (_, r) => setReg(r) });
  const [show, setShow] = useState(true);
  useEffect(() => { if (!offline) return; const id = setTimeout(() => setShow(false), 6000); return () => clearTimeout(id); }, [offline]);
  useEffect(() => { if (!reg) return; const look = () => { if (!document.hidden) reg.update().catch(() => {}); }; document.addEventListener('visibilitychange', look); return () => document.removeEventListener('visibilitychange', look); }, [reg]);
  return { offline: offline && show };
}
