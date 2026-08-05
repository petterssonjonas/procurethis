/**
 * ProcureThis — React hook for theme
 */
import { useSyncExternalStore } from "react";
import { getTheme, subscribeTheme } from "../theme.ts";

export function useTheme() {
  return useSyncExternalStore(subscribeTheme, getTheme, getTheme);
}
