import { useEffect, useEffectEvent, useRef } from 'react';

type Callback = (event: MouseEvent | TouchEvent) => void;

export function useClickAway<T extends HTMLElement>(cb: Callback) {
  const ref = useRef<T>(null);
  const onClickAway = useEffectEvent(cb);

  useEffect(() => {
    const handler = (e: MouseEvent | TouchEvent) => {
      const element = ref.current;
      if (element && !element.contains(e.target as Node)) {
        onClickAway(e);
      }
    };

    document.addEventListener('mousedown', handler);
    document.addEventListener('touchstart', handler);

    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('touchstart', handler);
    };
  }, []);

  return ref;
}
