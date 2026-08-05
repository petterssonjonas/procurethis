/**
 * ProcureThis — React hook for settings store
 */
import { useSyncExternalStore } from "react";
import { settings } from "../settings.ts";

export function useSettings() {
  return useSyncExternalStore(
    (cb) => settings.subscribe(cb),
    () => settings.getSettings(),
    () => settings.getSettings(),
  );
}
