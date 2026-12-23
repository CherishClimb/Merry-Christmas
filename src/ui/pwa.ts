import { useRegisterSW } from 'virtual:pwa-register/react';
import { useEffect, useState } from 'react';

/**
 * A new version waits in the background and is only applied when the host taps
 * the notice on the welcome screen, so an update can never interrupt a game.
 */
export function usePwa() {
  const { offlineReady: [offline], needRefresh: [update], updateServiceWorker } = useRegisterSW();
  const [show, setShow] = useState(true);
  useEffect(() => { if (!offline) return; const id = setTimeout(() => setShow(false), 6000); return () => clearTimeout(id); }, [offline]);
  return { offline: offline && show, update, apply: () => { void updateServiceWorker(true); } };
}
