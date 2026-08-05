/**
 * ProcureThis — CommandPalette
 *
 * Overlay panel for add/remove/layout/timeframe. The "add" mode features
 * fzf-style fuzzy search. Fully controlled by App.tsx — no focus-stealing
 * elements. All keyboard handled globally.
 */
import { useState, useMemo } from "react";
import { COMMODITIES } from "../commodities.ts";
import { store } from "../store.ts";
import { useTheme } from "../hooks/useTheme.ts";
import type { Commodity, LayoutMode, Timeframe } from "../types.ts";
import { TIMEFRAMES } from "../types.ts";
import { fuzzySearch } from "../fuzzy.ts";

export type PaletteMode = "add" | "layout" | "timeframe" | "remove" | null;

interface CommandPaletteProps {
  mode: PaletteMode;
  selectedIndex: number;
  onClose: () => void;
  onSelect: (action: PaletteAction) => void;
}

export type PaletteAction =
  | { type: "add"; commodityId: string }
  | { type: "remove"; commodityId: string }
  | { type: "layout"; mode: LayoutMode }
  | { type: "timeframe"; timeframe: Timeframe };

export function CommandPalette({
  mode,
  selectedIndex,
  onClose,
  onSelect,
}: CommandPaletteProps) {
  const t = useTheme();
  const [searchQuery, setSearchQuery] = useState("");

  if (mode === null) return null;

  return (
    <>
      {/* Backdrop dim */}
      <box
        position="absolute"
        top={0}
        left={0}
        width="100%"
        height="100%"
        backgroundColor={t.bgBackdrop}
        opacity={0.5}
        onMouseDown={onClose}
      />

      <box
        position="absolute"
        left="12%"
        top="12%"
        width="76%"
        height="76%"
        backgroundColor={t.bgOverlay}
        border={true}
        borderStyle="rounded"
        borderColor={t.borderFocused}
        padding={1}
        flexDirection="column"
        title={paletteTitle(mode)}
        titleColor={t.borderFocused}
      >
        <PaletteContent
          mode={mode}
          selectedIndex={selectedIndex}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onClose={onClose}
          onSelect={onSelect}
        />
        <box flexGrow={1} />
        <text fg={t.textFaint} content=" Type to search - Up/Down navigate - Enter select - Esc close " />
      </box>
    </>
  );
}

function paletteTitle(mode: PaletteMode): string {
  switch (mode) {
    case "add": return " Add Commodity ";
    case "remove": return " Remove Commodity ";
    case "layout": return " Layout Mode ";
    case "timeframe": return " Timeframe ";
    default: return "";
  }
}

function PaletteContent({
  mode,
  selectedIndex,
  searchQuery,
  setSearchQuery,
  onClose,
  onSelect,
}: {
  mode: Exclude<PaletteMode, null>;
  selectedIndex: number;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onClose: () => void;
  onSelect: (a: PaletteAction) => void;
}) {
  const t = useTheme();

  // ── ADD with fuzzy search ──
  if (mode === "add") {
    const onDashboard = new Set(store.getCards().map((c) => c.commodityId));
    const available = COMMODITIES.filter((c) => !onDashboard.has(c.id));

    const filtered = useMemo(() => {
      if (!searchQuery.trim()) return available;
      const results = fuzzySearch(searchQuery, available, (c) => [
        c.name, c.symbol, c.category, c.id,
      ]);
      return results.map((r) => r.item);
    }, [searchQuery, available]);

    if (available.length === 0) {
      return <text fg={t.textMuted} content="All commodities are on the dashboard." />;
    }

    return (
      <box flexDirection="column" flexGrow={1}>
        {/* Search bar — manual render */}
        <box
          flexDirection="row"
          gap={1}
          marginBottom={1}
          backgroundColor={t.bgElevated}
          paddingX={1}
          height={3}
        >
          <text fg={t.borderFocused} content=">" attributes={1} />
          <text fg={t.textPrimary} content={searchQuery} />
          {!searchQuery && (
            <text fg={t.textFaint} content="Search commodities... (gold, copper, oil)" />
          )}
        </box>

        <box flexDirection="column" flexGrow={1}>
          {filtered.map((c: Commodity, i: number) => (
            <box
              key={c.id}
              flexDirection="row"
              gap={2}
              backgroundColor={i === selectedIndex ? t.accentDim : undefined}
              onMouseDown={() => onSelect({ type: "add", commodityId: c.id })}
            >
              <text fg={i === selectedIndex ? t.borderFocused : t.textFaint} content={i === selectedIndex ? "▸" : " "} />
              <text fg={i === selectedIndex ? t.textPrimary : t.textSecondary} content={c.symbol.padEnd(5)} />
              <text fg={i === selectedIndex ? t.textPrimary : t.textSecondary} content={c.name} />
              <text fg={t.textFaint} content={` (${c.category})`} />
            </box>
          ))}
          {filtered.length === 0 && (
            <text fg={t.textMuted} content={`  No match for "${searchQuery}"`} />
          )}
        </box>
      </box>
    );
  }

  // ── REMOVE ──
  if (mode === "remove") {
    const cards = store.getCards();
    return (
      <box flexDirection="column" flexGrow={1}>
        {cards.map((c, i) => {
          const comm = COMMODITIES.find((x) => x.id === c.commodityId);
          return (
            <box
              key={c.commodityId}
              flexDirection="row"
              gap={2}
              backgroundColor={i === selectedIndex ? t.downDim : undefined}
              onMouseDown={() => onSelect({ type: "remove", commodityId: c.commodityId })}
            >
              <text fg={i === selectedIndex ? t.down : t.textFaint} content={i === selectedIndex ? "▸" : " "} />
              <text fg={i === selectedIndex ? t.textPrimary : t.textSecondary} content={comm?.symbol.padEnd(5) ?? "???"} />
              <text fg={i === selectedIndex ? t.textPrimary : t.textSecondary} content={comm?.name ?? c.commodityId} />
            </box>
          );
        })}
      </box>
    );
  }

  // ── LAYOUT ──
  if (mode === "layout") {
    const layouts: { mode: LayoutMode; label: string; desc: string }[] = [
      { mode: "grid", label: "GRID", desc: "Fixed cols x rows grid" },
      { mode: "grow", label: "GROW", desc: "Cards grow from top-left, auto-flow" },
      { mode: "full", label: "FULL", desc: "Equal split: 1=100%, 2=50/50, 4=25%..." },
    ];
    return (
      <box flexDirection="column" gap={0}>
        {layouts.map((l, i) => (
          <box
            key={l.mode}
            flexDirection="row"
            gap={2}
            backgroundColor={i === selectedIndex ? t.accentDim : undefined}
            onMouseDown={() => onSelect({ type: "layout", mode: l.mode })}
          >
            <text fg={i === selectedIndex ? t.borderFocused : t.textFaint} content={i === selectedIndex ? "▸" : " "} />
            <text fg={i === selectedIndex ? t.textPrimary : t.textSecondary} content={l.label.padEnd(6)} />
            <text fg={t.textMuted} content={l.desc} />
          </box>
        ))}
      </box>
    );
  }

  // ── TIMEFRAME ──
  return (
    <box flexDirection="column" gap={1}>
      <box flexDirection="row" gap={1} flexWrap="wrap">
        {TIMEFRAMES.map((tf, i) => (
          <box
            key={tf}
            backgroundColor={i === selectedIndex ? t.accentDim : t.bgElevated}
            paddingX={1}
            onMouseDown={() => onSelect({ type: "timeframe", timeframe: tf })}
          >
            <text fg={i === selectedIndex ? t.borderFocused : t.textSecondary} content={tf} />
          </box>
        ))}
      </box>
      <text fg={t.textMuted} content="From 1-minute intraday to 20-year historical" />
    </box>
  );
}
