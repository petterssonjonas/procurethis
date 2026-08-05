/**
 * ProcureThis — Main App Component
 *
 * Orchestrates: keyboard handling, palette navigation, settings panel
 * (Ctrl+P), layout switching, theme management, and currency conversion.
 */
import { useState, useCallback, useEffect, useMemo } from "react";
import { useKeyboard, useRenderer } from "@opentui/react";
import { Dashboard } from "./components/Dashboard.tsx";
import { StatusBar } from "./components/StatusBar.tsx";
import { HelpBar } from "./components/HelpBar.tsx";
import { CommandPalette, type PaletteMode, type PaletteAction } from "./components/CommandPalette.tsx";
import { SettingsPanel, buildSettingItems } from "./components/SettingsPanel.tsx";
import { store } from "./store.ts";
import { settings } from "./settings.ts";
import { useSettings } from "./hooks/useSettings.ts";
import { useTheme } from "./hooks/useTheme.ts";
import { setTheme } from "./theme.ts";
import { currency, type CurrencyCode } from "./currency.ts";
import { fuzzySearch } from "./fuzzy.ts";
import type { LayoutMode } from "./types.ts";
import { COMMODITIES } from "./commodities.ts";
import { TIMEFRAMES } from "./types.ts";

export function App() {
  const renderer = useRenderer();
  const s = useSettings();
  const t = useTheme();

  const [focusedIndex, setFocusedIndex] = useState(0);
  const [paletteMode, setPaletteMode] = useState<PaletteMode>(null);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsIndex, setSettingsIndex] = useState(0);
  const [settingsQuery, setSettingsQuery] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const cards = store.getCards();
  const cardCount = cards.length;
  const focusedCommodityId = cards[focusedIndex]?.commodityId ?? null;

  // Sync theme when settings change
  useEffect(() => {
    setTheme(s.theme);
  }, [s.theme]);

  // Build settings items for keyboard nav
  const settingItems = useMemo(() => {
    const all = buildSettingItems(s);
    if (!settingsQuery.trim()) return all;
    const results = fuzzySearch(settingsQuery, all, (item) => [
      item.label, item.description, item.category, ...item.keywords,
    ]);
    return results.map((r) => r.item);
  }, [s, settingsQuery]);

  /** Flash a transient message. */
  const flash = useCallback((msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 2000);
  }, []);

  /** Count items in palette. */
  const getPaletteCount = useCallback((): number => {
    if (paletteMode === "add") {
      const onDashboard = new Set(store.getCards().map((c: { commodityId: string }) => c.commodityId));
      return COMMODITIES.filter((c) => !onDashboard.has(c.id)).length;
    }
    if (paletteMode === "remove") return store.getCards().length;
    if (paletteMode === "layout") return 3;
    if (paletteMode === "timeframe") return TIMEFRAMES.length;
    return 0;
  }, [paletteMode]);

  /** Handle palette action. */
  const handlePaletteAction = useCallback((action: PaletteAction) => {
    switch (action.type) {
      case "add":
        store.addCard(action.commodityId);
        flash("Added");
        break;
      case "remove":
        store.removeCard(action.commodityId);
        flash("Removed");
        break;
      case "layout":
        settings.update({ layoutMode: action.mode });
        flash(`Layout: ${action.mode.toUpperCase()}`);
        break;
      case "timeframe":
        if (focusedCommodityId) {
          store.setTimeframe(focusedCommodityId, action.timeframe);
          flash(`Timeframe: ${action.timeframe}`);
        }
        break;
    }
    setPaletteMode(null);
  }, [focusedCommodityId, flash]);

  /** Execute palette selection. */
  const executePaletteSelection = useCallback(() => {
    if (paletteMode === "add") {
      const onDashboard = new Set(store.getCards().map((c) => c.commodityId));
      const available = COMMODITIES.filter((c) => !onDashboard.has(c.id));
      const item = available[paletteIndex];
      if (item) handlePaletteAction({ type: "add", commodityId: item.id });
    } else if (paletteMode === "remove") {
      const item = store.getCards()[paletteIndex];
      if (item) handlePaletteAction({ type: "remove", commodityId: item.commodityId });
    } else if (paletteMode === "layout") {
      const layouts: LayoutMode[] = ["grid", "grow", "full"];
      const mode = layouts[paletteIndex];
      if (mode) handlePaletteAction({ type: "layout", mode });
    } else if (paletteMode === "timeframe") {
      const tf = TIMEFRAMES[paletteIndex];
      if (tf) handlePaletteAction({ type: "timeframe", timeframe: tf });
    }
  }, [paletteMode, paletteIndex, handlePaletteAction]);

  // ── Global keyboard handler ──
  useKeyboard((key) => {
    // Ctrl+P toggles settings (highest priority)
    if (key.ctrl && key.name === "p") {
      setSettingsOpen((prev) => !prev);
      setSettingsQuery("");
      setSettingsIndex(0);
      setPaletteMode(null);
      return;
    }

    // ── Settings panel keyboard ──
    if (settingsOpen) {
      if (key.name === "escape") {
        setSettingsOpen(false);
        setSettingsQuery("");
        return;
      }
      if (key.name === "up" || key.name === "k") {
        setSettingsIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (key.name === "down" || key.name === "j") {
        setSettingsIndex((i) => Math.min(settingItems.length - 1, i + 1));
        return;
      }
      if (key.name === "return" || key.name === "space") {
        const item = settingItems[settingsIndex];
        if (item) item.onActivate();
        return;
      }
      if (key.name === "backspace") {
        setSettingsQuery((q) => q.slice(0, -1));
        setSettingsIndex(0);
        return;
      }
      // Printable chars go to search
      const ch = key.sequence;
      if (ch && ch.length === 1 && /[a-z0-9 ]/i.test(ch)) {
        setSettingsQuery((q) => q + ch.toLowerCase());
        setSettingsIndex(0);
        return;
      }
      return; // swallow all other keys while settings open
    }

    // ── Palette keyboard ──
    if (paletteMode !== null) {
      if (key.name === "escape" || key.ctrl) {
        setPaletteMode(null);
        return;
      }
      if (key.name === "up" || key.name === "k") {
        setPaletteIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (key.name === "down" || key.name === "j") {
        setPaletteIndex((i) => Math.min(getPaletteCount() - 1, i + 1));
        return;
      }
      if (key.name === "return") {
        executePaletteSelection();
        return;
      }
      return;
    }

    // ── Dashboard shortcuts ──
    switch (key.name) {
      case "q":
        renderer.destroy();
        break;
      case "tab":
        if (cardCount > 0) setFocusedIndex((i) => (i + 1) % cardCount);
        break;
      case "a":
        setPaletteMode("add");
        setPaletteIndex(0);
        break;
      case "d":
        setPaletteMode("remove");
        setPaletteIndex(0);
        break;
      case "l":
        setPaletteMode("layout");
        setPaletteIndex(0);
        break;
      case "t":
        setPaletteMode("timeframe");
        setPaletteIndex(0);
        break;
      case "r":
        store.refreshAll();
        flash("Refreshing...");
        break;
      case "+":
      case "=":
        settings.update({ grid: { ...s.grid, cols: Math.min(8, s.grid.cols + 1) } });
        flash(`Grid: ${s.grid.cols + 1}x${s.grid.rows}`);
        break;
      case "-":
      case "_":
        settings.update({ grid: { ...s.grid, cols: Math.max(1, s.grid.cols - 1) } });
        flash(`Grid: ${Math.max(1, s.grid.cols - 1)}x${s.grid.rows}`);
        break;
      case ">":
      case ".":
        settings.update({ grid: { ...s.grid, rows: Math.min(8, s.grid.rows + 1) } });
        flash(`Grid: ${s.grid.cols}x${s.grid.rows + 1}`);
        break;
      case "<":
      case ",":
        settings.update({ grid: { ...s.grid, rows: Math.max(1, s.grid.rows - 1) } });
        flash(`Grid: ${s.grid.cols}x${Math.max(1, s.grid.rows - 1)}`);
        break;
    }
  });

  // Clamp focused index when cards change
  useEffect(() => {
    if (focusedIndex >= cardCount) {
      setFocusedIndex(Math.max(0, cardCount - 1));
    }
  }, [cardCount, focusedIndex]);

  // Fetch currency rates on mount
  useEffect(() => {
    currency.fetchRates();
  }, []);

  return (
    <box flexDirection="column" width="100%" height="100%" backgroundColor={t.bg}>
      {/* Dashboard */}
      <box flexGrow={1} flexDirection="column">
        <Dashboard
          layoutMode={s.layoutMode}
          gridCols={s.grid.cols}
          gridRows={s.grid.rows}
          focusedIndex={focusedIndex}
          timeframe={s.defaultTimeframe}
        />
      </box>

      {/* Help bar */}
      {s.showHelpBar && <HelpBar layoutMode={s.layoutMode} />}

      {/* Status bar */}
      {s.showStatusBar && (
        <StatusBar
          layoutMode={s.layoutMode}
          cardCount={cardCount}
          message={message}
          currency={s.displayCurrency}
        />
      )}

      {/* Command palette */}
      <CommandPalette
        mode={paletteMode}
        selectedIndex={paletteIndex}
        onClose={() => setPaletteMode(null)}
        onSelect={handlePaletteAction}
      />

      {/* Settings panel (Ctrl+P) */}
      {settingsOpen && (
        <SettingsPanel
          query={settingsQuery}
          selectedIndex={settingsIndex}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </box>
  );
}
