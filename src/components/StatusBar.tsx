/**
 * ProcureThis — StatusBar
 *
 * Bottom bar showing app name, layout mode, card count, display currency,
 * and a live clock with subtle blinking colon animation.
 */
import { useState, useEffect } from "react";
import { useTheme } from "../hooks/useTheme.ts";
import type { LayoutMode } from "../types.ts";

interface StatusBarProps {
  layoutMode: LayoutMode;
  cardCount: number;
  message: string | null;
  currency?: string;
}

export function StatusBar({ layoutMode, cardCount, message, currency }: StatusBarProps) {
  const t = useTheme();
  const [time, setTime] = useState(new Date());
  const [colonBlink, setColonBlink] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
      setColonBlink((c) => !c);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const layoutLabel = layoutMode.toUpperCase();

  const timeStr = time.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  // Blink the colons in the time
  const displayTime = colonBlink ? timeStr : timeStr.replace(/:/g, " ");

  return (
    <box
      flexDirection="row"
      justifyContent="space-between"
      width="100%"
      height={1}
      backgroundColor={t.bgElevated}
    >
      <box flexDirection="row" gap={1}>
        <text fg={t.accent} attributes={1} content=" ProcureThis " />
        <text fg={t.border} content="│" />
        <text fg={t.textSecondary} content={` ${layoutLabel} `} />
        <text fg={t.border} content="│" />
        <text fg={t.textSecondary} content={` ${cardCount} card${cardCount !== 1 ? "s" : ""} `} />
        {currency && (
          <>
            <text fg={t.border} content="│" />
            <text fg={t.up} attributes={1} content={` ${currency} `} />
          </>
        )}
        {message && (
          <>
            <text fg={t.border} content="│" />
            <text fg={t.warning} content={` ${message} `} />
          </>
        )}
      </box>
      <box flexDirection="row">
        <text fg={t.textMuted} content={`${displayTime} `} />
      </box>
    </box>
  );
}
