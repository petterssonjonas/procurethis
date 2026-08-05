/**
 * ProcureThis — React store bridge hook
 *
 * useSyncExternalStore-based hook to subscribe to the data store.
 */
import { useSyncExternalStore, useCallback } from "react";
import { store, type CardState } from "../store.ts";

/** Subscribe to all card states. */
export function useCards(): CardState[] {
  return useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store.getCards(),
    () => store.getCards(),
  );
}

/** Subscribe to a single card by commodity ID. */
export function useCard(commodityId: string): CardState | undefined {
  const cards = useCards();
  return cards.find((c) => c.commodityId === commodityId);
}

/** Force a re-render when the store updates (for non-card state). */
export function useStoreTick(): number {
  return useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => Date.now(),
    () => 0,
  );
}
