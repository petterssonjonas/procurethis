/**
 * ProcureThis — PriceCard Component
 *
 * The core ticker/tile. Displays commodity name, symbol, current price
 * (converted to the user's display currency), change indicator, and a
 * sparkline chart. Features:
 * - Live currency conversion from settings
 * - Theme-aware colors
 * - Price-change pulse animation (dims/brightens on tick)
 * - Trend-colored border glow
 */
import { useState, useEffect, useRef } from "react";
import { useCard } from "../hooks/useStore.ts";
import { useSettings } from "../hooks/useSettings.ts";
import { useTheme } from "../hooks/useTheme.ts";
import { getCommodity } from "../commodities.ts";
import { currency, CURRENCY_MAP, type CurrencyCode } from "../currency.ts";
import {
  generateSparkline,
  formatPercent,
} from "../chart.ts";
import type { Timeframe } from "../types.ts";

interface PriceCardProps {
  commodityId: string;
  timeframe: Timeframe;
  focused: boolean;
  chartWidth?: number;
  chartHeight?: number;
}

export function PriceCard({
  commodityId,
  timeframe,
  focused,
  chartWidth = 40,
  chartHeight = 6,
}: PriceCardProps) {
  const card = useCard(commodityId);
  const commodity = getCommodity(commodityId);
  const s = useSettings();
  const t = useTheme();

  // Track previous price for pulse animation
  const prevPriceRef = useRef<number | null>(null);
  const [pulse, setPulse] = useState<"up" | "down" | null>(null);

  const snapshot = card?.snapshot;
  const currentPrice = snapshot?.price ?? 0;

  // Pulse on price change
  useEffect(() => {
    if (prevPriceRef.current !== null && currentPrice !== prevPriceRef.current) {
      setPulse(currentPrice > prevPriceRef.current ? "up" : "down");
      const timer = setTimeout(() => setPulse(null), 800);
      return () => clearTimeout(timer);
    }
    prevPriceRef.current = currentPrice;
  }, [currentPrice]);

  useEffect(() => {
    prevPriceRef.current = currentPrice;
  }, [currentPrice]);

  if (!commodity) {
    return (
      <box border={true} borderColor={t.down} padding={1}>
        <text fg={t.down}>Unknown: {commodityId}</text>
      </box>
    );
  }

  const isLoading = card?.loading && !snapshot;
  const isUp = (snapshot?.change ?? 0) >= 0;
  const trendColor = isUp ? t.up : t.down;
  const arrow = isUp ? "▲" : "▼";

  // Currency conversion
  const displayCurrency = s.displayCurrency as CurrencyCode;
  const convPrice = snapshot ? currency.convert(snapshot.price, displayCurrency) : 0;
  const convChange = snapshot ? currency.convert(snapshot.change, displayCurrency) : 0;
  const convHigh = snapshot ? currency.convert(snapshot.high, displayCurrency) : 0;
  const convLow = snapshot ? currency.convert(snapshot.low, displayCurrency) : 0;
  const convUnit = currency.convertUnit(commodity.unit, displayCurrency);
  const currSymbol = CURRENCY_MAP[displayCurrency]?.symbol ?? "";

  const priceStr = snapshot
    ? `${currSymbol}${formatWithCommas(convPrice, commodity.precision)}`
    : "---";
  const changeStr = snapshot
    ? `${convChange >= 0 ? "+" : ""}${currSymbol}${formatWithCommas(Math.abs(convChange), commodity.precision)}`
    : "";

  // Sparkline
  let sparklineRows: ReturnType<typeof generateSparkline> = [];
  if (card?.series && card.series.points.length > 1) {
    const prices = card.series.points.map((p) => p.p);
    sparklineRows = generateSparkline(prices, {
      width: chartWidth,
      height: chartHeight,
      isUp,
      upColor: t.up,
      downColor: t.down,
    });
  }

  // Border color: glow on pulse, trend-color on focused
  const borderColor = pulse === "up"
    ? t.up
    : pulse === "down"
    ? t.down
    : focused
    ? t.borderFocused
    : t.border;

  // Pulse brightness for price text
  const priceColor = pulse === "up"
    ? t.up
    : pulse === "down"
    ? t.down
    : trendColor;

  const titleColor = focused ? t.borderFocused : t.textSecondary;

  return (
    <box
      border={true}
      borderStyle="rounded"
      borderColor={borderColor}
      padding={1}
      flexDirection="column"
      flexGrow={1}
      backgroundColor={focused ? t.accentDim : t.bgElevated}
      title={`${commodity.symbol} ${commodity.name}`}
      titleColor={titleColor}
      titleAlignment="left"
    >
      {/* Price row */}
      <box flexDirection="row" justifyContent="space-between" width="100%">
        <box flexDirection="column">
          {isLoading ? (
            <text fg={t.shimmer} content="  ▓▓▓▓▓▓▓▓  " />
          ) : snapshot ? (
            <>
              <text
                fg={priceColor}
                attributes={1}
                content={`${priceStr} ${arrow}`}
              />
              <text
                fg={trendColor}
                content={`${changeStr}  (${formatPercent(snapshot.changePercent)})`}
              />
            </>
          ) : (
            <text fg={t.textMuted} content="No data" />
          )}
        </box>
        <box flexDirection="column" alignItems="flex-end">
          <text fg={t.textMuted} content={convUnit} />
          <text fg={t.textFaint} content={timeframe} />
        </box>
      </box>

      {/* Chart area */}
      <box flexDirection="column" flexGrow={1} marginTop={1}>
        {sparklineRows.length > 0 ? (
          sparklineRows.map((row, i) => (
            <text key={i} fg={row.color} content={row.text} />
          ))
        ) : (
          <box flexGrow={1} justifyContent="center" alignItems="center">
            <text
              fg={t.shimmer}
              content={isLoading ? "  ▓ ▓ ▓ ▓ ▓  " : "No chart data"}
            />
          </box>
        )}
      </box>

      {/* Footer: high/low */}
      {snapshot && (
        <box flexDirection="row" justifyContent="space-between" width="100%">
          <text fg={t.textFaint} content={`L ${currSymbol}${formatWithCommas(convLow, commodity.precision)}`} />
          <text fg={t.textFaint} content={`H ${currSymbol}${formatWithCommas(convHigh, commodity.precision)}`} />
        </box>
      )}
    </box>
  );
}

/** Format a number with locale commas and fixed precision. */
function formatWithCommas(value: number, precision: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
}
