import { isEqual } from 'es-toolkit';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { MultitrackPlayer, Snapshot } from './types';

const identity = <T>(snapshot: T): T => snapshot;

function createMemoizedGetter<Id extends string, T>(
  player: MultitrackPlayer<Id>,
  selector: (snapshot: Snapshot<Id>) => T,
  equals: (a: T, b: T) => boolean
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
    if (hasMemo && equals(memoizedSelection, nextSelection)) {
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
  equals: (a: T, b: T) => boolean = isEqual
): T {
  const subscribe = useCallback((onStoreChange: () => void) => player.subscribe(onStoreChange), [player]);
  const getSelection = useMemo(() => createMemoizedGetter(player, selector, equals), [player, selector, equals]);

  return useSyncExternalStore(subscribe, getSelection, getSelection);
}
