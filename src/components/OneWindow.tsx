import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { isDataKey, setWritesAllowed } from '../lib/storage.ts';
import { windowLock } from '../lib/windowLock.ts';
import { OtherWindow } from './OtherWindow.tsx';

type State = 'waiting' | 'here' | 'elsewhere';

export const OneWindow = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<State>('waiting');
  const current = useRef<State>('waiting');
  const taking = useRef(false);
  const focusMain = useRef(false);

  const change = useCallback((next: State) => {
    current.current = next;
    setState(next);
  }, []);

  const moveAway = useCallback(() => {
    if (current.current !== 'here') return;
    windowLock.release();
    setWritesAllowed(false);
    change('elsewhere');
  }, [change]);

  useEffect(() => {
    let gone = false;
    windowLock.claim(moveAway).then(got => {
      if (gone) {
        windowLock.release();
        return;
      }
      setWritesAllowed(got);
      change(got ? 'here' : 'elsewhere');
    }, (error: unknown) => {
      console.error(error);
      if (gone) return;
      setWritesAllowed(true);
      change('here');
    });
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === localStorage && isDataKey(event.key)) moveAway();
    };
    const onPageHide = (event: PageTransitionEvent) => {
      if (event.persisted) windowLock.release();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      gone = true;
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      windowLock.release();
    };
  }, [change, moveAway]);

  useEffect(() => {
    if (state !== 'here' || !focusMain.current) return;
    focusMain.current = false;
    const main = document.querySelector('main');
    if (!main) return;
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  }, [state]);

  const takeHere = async () => {
    if (taking.current) return;
    taking.current = true;
    try {
      if (await windowLock.take(moveAway)) {
        setWritesAllowed(true);
        focusMain.current = true;
        change('here');
      }
    } catch (e) {
      console.error(e);
    } finally {
      taking.current = false;
    }
  };

  if (state === 'waiting') return <main className="app" />;
  if (state === 'elsewhere') return <OtherWindow onUseHere={takeHere} />;
  return <>{children}</>;
};
