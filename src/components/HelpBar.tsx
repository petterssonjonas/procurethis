/**
 * ProcureThis — HelpBar
 *
 * Compact keybind hints shown above the status bar.
 * Uses dimmed theme colors so it recedes visually.
 */
import { useTheme } from "../hooks/useTheme.ts";
import type { LayoutMode } from "../types.ts";

interface HelpBarProps {
  layoutMode: LayoutMode;
}

export function HelpBar({ layoutMode }: HelpBarProps) {
  const t = useTheme();

  const hint = (key: string, label: string) => (
    <>
      <text fg={t.textMuted} content={` ${key} `} />
      <text fg={t.textFaint} content={`${label} `} />
    </>
  );

  return (
    <box
      flexDirection="row"
      width="100%"
      height={1}
      backgroundColor={t.bg}
      gap={0}
    >
      {hint("[Tab]", "focus")}
      {hint("[a]", "add")}
      {hint("[d]", "del")}
      {hint("[t]", "time")}
      {hint("[l]", "layout")}
      {hint("[r]", "refresh")}
      {hint("[+/-]", "grid")}
      {hint("[^P]", "settings")}
      {hint("[q]", "quit")}
    </box>
  );
}
