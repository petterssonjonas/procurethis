/**
 * ProcureThis — Core Type Definitions
 *
 * The type system is designed to scale from a handful of MVP raw materials
 * to "almost anything" — stocks, FX, energy, agriculture, etc.
 */

/** Asset categories for organizing the dashboard. */
export type AssetCategory =
  | "metals"
  | "energy"
  | "agriculture"
  | "electronics"
  | "forex"
  | "indices"
  | "crypto"
  | "custom";

/** A tradeable or trackable item whose price we monitor. */
export interface Commodity {
  /** Stable unique id, e.g. "copper-lme" */
  id: string;
  /** Display name, e.g. "Copper" */
  name: string;
  /** Ticker symbol, e.g. "CU" */
  symbol: string;
  category: AssetCategory;
  /** Unit of measure, e.g. "USD/tonne", "USD/oz" */
  unit: string;
  /** Decimal places to show for this commodity */
  precision: number;
  /** Provider that supplies data for this commodity */
  provider: string;
  /** Optional provider-specific symbol mapping */
  providerSymbol?: string;
}

/** A single price observation. */
export interface PricePoint {
  /** Unix timestamp (ms) */
  t: number;
  /** Price in the commodity's native currency */
  p: number;
}

/** Supported chart timeframes, from intraday to multi-decade. */
export type Timeframe =
  | "1m"
  | "5m"
  | "15m"
  | "1h"
  | "4h"
  | "1D"
  | "1W"
  | "1M"
  | "3M"
  | "6M"
  | "1Y"
  | "5Y"
  | "10Y"
  | "20Y";

export const TIMEFRAMES: Timeframe[] = [
  "1m", "5m", "15m", "1h", "4h",
  "1D", "1W", "1M", "3M", "6M",
  "1Y", "5Y", "10Y", "20Y",
];

/** A snapshot of current pricing state for a commodity. */
export interface PriceSnapshot {
  commodityId: string;
  /** Latest price */
  price: number;
  /** Previous close or reference price */
  previousClose: number;
  /** Absolute change */
  change: number;
  /** Percent change */
  changePercent: number;
  /** Day high */
  high: number;
  /** Day low */
  low: number;
  /** When this snapshot was captured */
  timestamp: number;
}

/** Full price series for charting. */
export interface PriceSeries {
  commodityId: string;
  timeframe: Timeframe;
  points: PricePoint[];
}

/** Result returned by a data provider. */
export interface ProviderResult {
  snapshot: PriceSnapshot;
  series: PriceSeries;
}

/**
 * Data provider interface.
 *
 * Providers fetch pricing data from APIs (free or paid). The store
 * aggregates results from all registered providers.
 */
export interface DataProvider {
  /** Unique provider name */
  name: string;
  /** Whether the provider requires an API key */
  requiresAuth: boolean;
  /** Check if the provider is configured and ready */
  isAvailable(): boolean;
  /** Fetch current snapshot + series for a commodity */
  fetch(commodity: Commodity, timeframe: Timeframe): Promise<ProviderResult>;
}

/** Layout modes for the dashboard. */
export type LayoutMode = "grow" | "grid" | "full";

/** Grid dimensions for "grid" mode. */
export interface GridConfig {
  cols: number;
  rows: number;
}

/** Application-wide settings. */
export interface AppSettings {
  /** Active layout mode */
  layoutMode: LayoutMode;
  /** Grid config (used in "grid" mode) */
  grid: GridConfig;
  /** List of commodity IDs to display */
  watchlist: string[];
  /** Default timeframe for new cards */
  defaultTimeframe: Timeframe;
  /** Refresh interval in seconds */
  refreshInterval: number;
  /** Display currency code */
  displayCurrency: string;
  /** Whether to show the help bar at the bottom */
  showHelpBar: boolean;
  /** Whether to show the status bar at the bottom */
  showStatusBar: boolean;
  /** Color theme */
  theme: "dark" | "light" | "cyberpunk";
  /** Whether to animate price changes */
  animateChanges: boolean;
  /** Chart color mode */
  chartColors: "green-red" | "blue-orange" | "monochrome";
}

/** Default settings. */
export const DEFAULT_SETTINGS: AppSettings = {
  layoutMode: "grid",
  grid: { cols: 3, rows: 2 },
  watchlist: [
    "copper-lme",
    "iron-ore-62",
    "steel-hrc",
    "lithium-carbonate",
    "aluminium-lme",
    "nickel-lme",
  ],
  defaultTimeframe: "1D",
  refreshInterval: 60,
  displayCurrency: "USD",
  showHelpBar: true,
  showStatusBar: true,
  theme: "dark",
  animateChanges: true,
  chartColors: "green-red",
};
