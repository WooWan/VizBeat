import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { MultitrackPlayer, Snapshot } from './types';

export function shallowEqual<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) {
    return false;
  }

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!Object.is(a[i], b[i])) return false;
    }
    return true;
  }

  const keysA = Object.keys(a as Record<string, unknown>);
  const keysB = Object.keys(b as Record<string, unknown>);
  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (
      !Object.prototype.hasOwnProperty.call(b, key) ||
      !Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
    ) {
      return false;
    }
  }
  return true;
}

const identity = <T>(snapshot: T): T => snapshot;

function createMemoizedGetter<Id extends string, T>(
  player: MultitrackPlayer<Id>,
  selector: (snapshot: Snapshot<Id>) => T,
  isEqual: (a: T, b: T) => boolean
): () => T {
  let hasMemo = false;
  let memoizedSnapshot: Snapshot<Id>;
  let memoizedSelection: T;

  return () => {
    const nextSnapshot = player.getSnapshot();
    if (hasMemo && Object.is(memoizedSnapshot, nextSnapshot)) {
      return memoizedSelection;
    }

    const nextSelection = selector(nextSnapshot);
    if (hasMemo && isEqual(memoizedSelection, nextSelection)) {
      memoizedSnapshot = nextSnapshot;
      return memoizedSelection;
    }

    hasMemo = true;
    memoizedSnapshot = nextSnapshot;
    memoizedSelection = nextSelection;
    return nextSelection;
  };
}

export function useMultitrack<Id extends string, T = Snapshot<Id>>(
  player: MultitrackPlayer<Id>,
  selector: (snapshot: Snapshot<Id>) => T = identity as (snapshot: Snapshot<Id>) => T,
  isEqual: (a: T, b: T) => boolean = Object.is
): T {
  const subscribe = useCallback((onStoreChange: () => void) => player.subscribe(onStoreChange), [player]);
  const getSelection = useMemo(() => createMemoizedGetter(player, selector, isEqual), [player, selector, isEqual]);

  return useSyncExternalStore(subscribe, getSelection, getSelection);
}
