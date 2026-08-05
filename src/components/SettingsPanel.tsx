/**
 * ProcureThis — SettingsPanel
 *
 * Searchable settings overlay (Ctrl+P). Fully controlled by App.tsx:
 * NO <input> or <scrollbox> elements that steal keyboard focus.
 * All navigation is handled by App's global useKeyboard handler.
 *
 * Features:
 * - fzf-style fuzzy search (App passes the query; we just filter)
 * - Toggle/cycle with Space, Enter, or mouse click
 * - Greyed backdrop dims the dashboard
 * - App updates live in background
 */
import { useMemo } from "react";
import { settings } from "../settings.ts";
import { useSettings } from "../hooks/useSettings.ts";
import { useTheme } from "../hooks/useTheme.ts";
import { CURRENCIES } from "../currency.ts";
import { fuzzySearch } from "../fuzzy.ts";
import type { AppSettings } from "../types.ts";

export interface SettingItem {
  id: string;
  category: string;
  label: string;
  description: string;
  value: string;
  keywords: string[];
  onActivate: () => void;
}

/** Build the full list of setting items (App calls this for keyboard nav). */
export function buildSettingItems(s: AppSettings): SettingItem[] {
  return [
    {
      id: "currency",
      category: "Display",
      label: "Display Currency",
      description: "Currency for all prices",
      value: s.displayCurrency,
      keywords: ["currency", "money", "fx", "exchange", "eur", "usd", "sek", "gbp", "yen"],
      onActivate: () => {
        const codes = CURRENCIES.map((c) => c.code);
        const idx = codes.indexOf(s.displayCurrency as never);
        const next = codes[(idx + 1) % codes.length];
        settings.setCurrency(next);
      },
    },
    {
      id: "theme",
      category: "Display",
      label: "Color Theme",
      description: "UI color scheme",
      value: s.theme,
      keywords: ["theme", "color", "dark", "light", "cyberpunk"],
      onActivate: () => {
        settings.cycle("theme", ["dark", "light", "cyberpunk"]);
      },
    },
    {
      id: "chartColors",
      category: "Display",
      label: "Chart Colors",
      description: "Up/down chart color scheme",
      value: s.chartColors,
      keywords: ["chart", "color", "green", "blue", "orange", "mono"],
      onActivate: () => {
        settings.cycle("chartColors", ["green-red", "blue-orange", "monochrome"]);
      },
    },
    {
      id: "layoutMode",
      category: "Layout",
      label: "Layout Mode",
      description: "How cards arrange on screen",
      value: s.layoutMode.toUpperCase(),
      keywords: ["layout", "grid", "grow", "full", "arrange", "card"],
      onActivate: () => {
        settings.cycle("layoutMode", ["grid", "grow", "full"]);
      },
    },
    {
      id: "gridCols",
      category: "Layout",
      label: "Grid Columns",
      description: "Columns in grid mode",
      value: String(s.grid.cols),
      keywords: ["grid", "column", "cols", "width", "layout"],
      onActivate: () => {
        settings.update({ grid: { ...s.grid, cols: (s.grid.cols % 8) + 1 } });
      },
    },
    {
      id: "gridRows",
      category: "Layout",
      label: "Grid Rows",
      description: "Rows in grid mode",
      value: String(s.grid.rows),
      keywords: ["grid", "row", "height", "layout"],
      onActivate: () => {
        settings.update({ grid: { ...s.grid, rows: (s.grid.rows % 8) + 1 } });
      },
    },
    {
      id: "refreshInterval",
      category: "Data",
      label: "Refresh Interval",
      description: "How often prices update",
      value: `${s.refreshInterval}s`,
      keywords: ["refresh", "interval", "update", "poll", "seconds"],
      onActivate: () => {
        const intervals = [15, 30, 60, 120, 300, 600];
        const idx = intervals.indexOf(s.refreshInterval);
        const next = intervals[(idx + 1) % intervals.length];
        settings.update({ refreshInterval: next });
      },
    },
    {
      id: "defaultTimeframe",
      category: "Data",
      label: "Default Timeframe",
      description: "Chart span for new cards",
      value: s.defaultTimeframe,
      keywords: ["timeframe", "chart", "span", "range", "1d", "1y"],
      onActivate: () => {
        const tfs = ["1m", "5m", "15m", "1h", "4h", "1D", "1W", "1M", "3M", "6M", "1Y", "5Y", "10Y", "20Y"];
        const idx = tfs.indexOf(s.defaultTimeframe);
        const next = tfs[(idx + 1) % tfs.length] as AppSettings["defaultTimeframe"];
        settings.update({ defaultTimeframe: next });
      },
    },
    {
      id: "showHelpBar",
      category: "UI",
      label: "Show Help Bar",
      description: "Keybind hints at bottom",
      value: s.showHelpBar ? "ON" : "OFF",
      keywords: ["help", "bar", "hint", "keybind", "toggle"],
      onActivate: () => settings.toggle("showHelpBar"),
    },
    {
      id: "showStatusBar",
      category: "UI",
      label: "Show Status Bar",
      description: "Status bar at bottom",
      value: s.showStatusBar ? "ON" : "OFF",
      keywords: ["status", "bar", "clock", "toggle"],
      onActivate: () => settings.toggle("showStatusBar"),
    },
    {
      id: "animateChanges",
      category: "UI",
      label: "Animate Changes",
      description: "Flash price updates",
      value: s.animateChanges ? "ON" : "OFF",
      keywords: ["animate", "flash", "animation", "transition"],
      onActivate: () => settings.toggle("animateChanges"),
    },
    {
      id: "closeSettings",
      category: "Actions",
      label: "Close Settings",
      description: "Return to dashboard",
      value: "Esc",
      keywords: ["close", "exit", "done", "back", "return"],
      onActivate: () => {},
    },
  ];
}

interface SettingsPanelProps {
  query: string;
  selectedIndex: number;
  onClose: () => void;
}

export function SettingsPanel({ query, selectedIndex, onClose }: SettingsPanelProps) {
  const s = useSettings();
  const t = useTheme();
  const allItems = useMemo(() => buildSettingItems(s), [s]);

  // Filter by fuzzy search
  const filteredItems = useMemo(() => {
    if (!query.trim()) return allItems;
    const results = fuzzySearch(query, allItems, (item) => [
      item.label,
      item.description,
      item.category,
      ...item.keywords,
    ]);
    return results.map((r) => r.item);
  }, [query, allItems]);

  // Group by category
  const grouped = useMemo(() => {
    const groups: Record<string, SettingItem[]> = {};
    for (const item of filteredItems) {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    }
    return groups;
  }, [filteredItems]);

  // Flatten for global index lookup
  const flatList = useMemo(() => {
    const flat: SettingItem[] = [];
    for (const cat of Object.keys(grouped)) {
      flat.push(...grouped[cat]);
    }
    return flat;
  }, [grouped]);

  const selectedItem = flatList[selectedIndex];

  let renderIdx = 0;

  return (
    <>
      {/* Greyed backdrop */}
      <box
        position="absolute"
        top={0}
        left={0}
        width="100%"
        height="100%"
        backgroundColor={t.bgBackdrop}
        opacity={0.65}
        onMouseDown={onClose}
      />

      {/* Panel */}
      <box
        position="absolute"
        left="8%"
        top="6%"
        width="84%"
        height="88%"
        backgroundColor={t.bgOverlay}
        border={true}
        borderStyle="rounded"
        borderColor={t.borderFocused}
        padding={1}
        flexDirection="column"
        title={` ${"⚙"} Settings (Ctrl+P) `}
        titleColor={t.borderFocused}
      >
        {/* Search bar (manual render — no <input> to avoid focus stealing) */}
        <box
          flexDirection="row"
          gap={1}
          marginBottom={1}
          backgroundColor={t.bgElevated}
          paddingX={1}
          height={3}
        >
          <text fg={t.borderFocused} content=">" attributes={1} />
          <text fg={t.textPrimary} content={query} attributes={1} />
          <text fg={t.borderFocused} content="_" />
          {!query && (
            <text fg={t.textFaint} content="Search settings... (currency, theme, layout, grid...)" />
          )}
        </box>

        {/* Settings list */}
        <box flexDirection="column" flexGrow={1}>
          {Object.entries(grouped).map(([category, items]) => (
            <box key={category} flexDirection="column" marginBottom={1}>
              <text fg={t.textMuted} attributes={1} content={` ${category.toUpperCase()} `} />
              {items.map((item) => {
                const idx = renderIdx++;
                const isSelected = idx === selectedIndex;
                return (
                  <box
                    key={item.id}
                    flexDirection="row"
                    gap={2}
                    backgroundColor={isSelected ? t.accentDim : undefined}
                    paddingX={1}
                    height={1}
                    onMouseDown={() => {
                      if (item.id === "closeSettings") {
                        onClose();
                      } else {
                        item.onActivate();
                      }
                    }}
                  >
                    <text
                      fg={isSelected ? t.borderFocused : t.textFaint}
                      content={isSelected ? "▸" : " "}
                    />
                    <text
                      fg={isSelected ? t.textPrimary : t.textSecondary}
                      content={item.label.padEnd(22)}
                    />
                    <text fg={t.textMuted} content={item.description.padEnd(30)} />
                    <box flexGrow={1} alignItems="flex-end">
                      <text
                        fg={
                          item.value === "ON" ? t.up
                          : item.value === "OFF" ? t.down
                          : t.warning
                        }
                        content={`[${item.value}]`}
                      />
                    </box>
                  </box>
                );
              })}
            </box>
          ))}
          {filteredItems.length === 0 && (
            <box padding={2} justifyContent="center" alignItems="center">
              <text fg={t.textMuted} content={`No settings match "${query}"`} />
            </box>
          )}
        </box>

        {/* Footer */}
        <box marginTop={1} flexDirection="row" justifyContent="space-between">
          <text fg={t.textFaint} content=" Type to search · ↑↓ navigate · Space/Enter toggle · Click to activate " />
          <text fg={t.textFaint} content=" Esc to close " />
        </box>
      </box>
    </>
  );
}
