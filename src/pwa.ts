import { useEffect, useRef, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function isStandalonePwa(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || window.matchMedia('(display-mode: window-controls-overlay)').matches
    || Boolean((navigator as any).standalone);
}

export function usePwa() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [standalone, setStandalone] = useState(isStandalonePwa);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const reloadingRef = useRef(false);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
      setCanInstall(true);
    };
    const updateStandalone = () => setStandalone(isStandalonePwa());
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const overlayQuery = window.matchMedia('(display-mode: window-controls-overlay)');

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    standaloneQuery.addEventListener?.('change', updateStandalone);
    overlayQuery.addEventListener?.('change', updateStandalone);

    let cancelled = false;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        if (cancelled) return;
        registrationRef.current = registration;
        if (registration.waiting) setUpdateAvailable(true);
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateAvailable(true);
            }
          });
        });
      }).catch(() => undefined);

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!reloadingRef.current) return;
        window.location.reload();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      standaloneQuery.removeEventListener?.('change', updateStandalone);
      overlayQuery.removeEventListener?.('change', updateStandalone);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    if (!installEvent) return false;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    setInstallEvent(null);
    setCanInstall(false);
    return choice.outcome === 'accepted';
  };

  const applyUpdate = () => {
    const worker = registrationRef.current?.waiting;
    if (!worker) {
      window.location.reload();
      return;
    }
    reloadingRef.current = true;
    setUpdating(true);
    setUpdateAvailable(false);
    worker.postMessage({ type: 'SKIP_WAITING' });
  };

  return { canInstall, install, updateAvailable, applyUpdate, updating, standalone };
}
