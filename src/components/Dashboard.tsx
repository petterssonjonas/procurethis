/**
 * ProcureThis — Dashboard
 *
 * Renders the card grid in one of three layout modes:
 *
 * 1. "grow"  — Cards fill slots left-to-right, top-to-bottom. One card
 *              takes the full screen; two cards share 50/50, etc.
 *              The grid grows as cards are added.
 * 2. "grid"  — Fixed cols × rows grid. Cards fill available slots.
 *              Supports up to 64 cards (8×8).
 * 3. "full"  — Full-display mode. Every visible card gets equal space
 *              divided by the number of cards (same as "grow" but
 *              always evenly split).
 */
import type { ReactNode } from "react";
import { useTerminalDimensions } from "@opentui/react";
import { PriceCard } from "./PriceCard.tsx";
import { useCards } from "../hooks/useStore.ts";
import type { LayoutMode, Timeframe } from "../types.ts";

interface DashboardProps {
  layoutMode: LayoutMode;
  gridCols: number;
  gridRows: number;
  focusedIndex: number;
  timeframe: Timeframe;
}

export function Dashboard({
  layoutMode,
  gridCols,
  gridRows,
  focusedIndex,
  timeframe,
}: DashboardProps) {
  const { width, height } = useTerminalDimensions();
  const cards = useCards();

  if (cards.length === 0) {
    return (
      <box flexGrow={1} justifyContent="center" alignItems="center">
        <box flexDirection="column" alignItems="center" gap={1}>
          <text fg="#666" content="No commodities on the dashboard." />
          <text fg="#444" content="Press 'a' to add a commodity to your watchlist." />
        </box>
      </box>
    );
  }

  // Calculate chart dimensions based on terminal size and card grid
  const { chartWidth, chartHeight } = computeChartDims(
    width,
    height,
    layoutMode,
    gridCols,
    gridRows,
    cards.length,
  );

  // Determine grid layout
  const { cols, rows } = computeGridLayout(
    layoutMode,
    gridCols,
    gridRows,
    cards.length,
  );

  // Build rows of cards
  const cardRows: ReactNode[] = [];

  for (let row = 0; row < rows; row++) {
    const rowCards: ReactNode[] = [];
    for (let col = 0; col < cols; col++) {
      const idx = row * cols + col;
      if (idx >= cards.length) break;

      rowCards.push(
        <PriceCard
          key={cards[idx].commodityId}
          commodityId={cards[idx].commodityId}
          timeframe={cards[idx].timeframe}
          focused={idx === focusedIndex}
          chartWidth={chartWidth}
          chartHeight={chartHeight}
        />,
      );
    }
    // Only add non-empty rows
    if (rowCards.length > 0) {
      cardRows.push(
        <box key={`row-${row}`} flexDirection="row" flexGrow={1} gap={1}>
          {rowCards}
        </box>,
      );
    }
  }

  return (
    <box flexDirection="column" flexGrow={1} gap={1} padding={1}>
      {cardRows}
    </box>
  );
}

/** Compute the effective grid columns/rows for the current mode + card count. */
function computeGridLayout(
  mode: LayoutMode,
  gridCols: number,
  gridRows: number,
  cardCount: number,
): { cols: number; rows: number } {
  if (mode === "full" || mode === "grow") {
    // Even split: compute best-fitting grid for N cards
    if (cardCount === 1) return { cols: 1, rows: 1 };
    if (cardCount === 2) return { cols: 2, rows: 1 };
    if (cardCount <= 4) return { cols: 2, rows: 2 };
    if (cardCount <= 6) return { cols: 3, rows: 2 };
    if (cardCount <= 9) return { cols: 3, rows: 3 };
    if (cardCount <= 12) return { cols: 4, rows: 3 };
    if (cardCount <= 16) return { cols: 4, rows: 4 };
    if (cardCount <= 25) return { cols: 5, rows: 5 };
    // Cap at 8×8 = 64
    const side = Math.ceil(Math.sqrt(cardCount));
    return { cols: Math.min(8, side), rows: Math.min(8, side) };
  }

  // Grid mode — use configured grid, clamped
  return {
    cols: Math.min(gridCols, 8),
    rows: Math.min(gridRows, 8),
  };
}

/** Estimate chart pixel dimensions inside a card. */
function computeChartDims(
  termWidth: number,
  termHeight: number,
  mode: LayoutMode,
  gridCols: number,
  gridRows: number,
  cardCount: number,
): { chartWidth: number; chartHeight: number } {
  const { cols, rows } = computeGridLayout(
    mode,
    gridCols,
    gridRows,
    cardCount,
  );

  // Each card has border (2 chars) + padding (2 chars) = ~4 chars overhead per axis
  // Plus header (~4 rows) and footer (~2 rows) inside the card
  const cardWidth = Math.floor((termWidth - 2 - cols * 3) / cols);
  const cardHeight = Math.floor((termHeight - 6 - rows * 3) / rows);

  const chartWidth = Math.max(10, cardWidth - 6);
  const chartHeight = Math.max(3, cardHeight - 8);

  return { chartWidth, chartHeight };
}
