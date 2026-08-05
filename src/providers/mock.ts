/**
 * ProcureThis — Mock Data Provider
 *
 * Generates realistic price data using a geometric Brownian motion
 * random walk seeded per-commodity. This allows the MVP to run with zero
 * external API dependencies while demonstrating the full UI.
 *
 * When real providers are added, the store will prefer them when available
 * and fall back to mock data otherwise.
 */
import type {
  Commodity,
  DataProvider,
  PricePoint,
  PriceSnapshot,
  PriceSeries,
  ProviderResult,
  Timeframe,
} from "../types.ts";

/** Per-commodity base prices for realistic-looking mock data. */
const BASE_PRICES: Record<string, { price: number; vol: number }> = {
  "copper-lme": { price: 9200, vol: 0.015 },
  "aluminium-lme": { price: 2350, vol: 0.012 },
  "nickel-lme": { price: 16800, vol: 0.025 },
  "zinc-lme": { price: 2800, vol: 0.014 },
  "lead-lme": { price: 2100, vol: 0.013 },
  "tin-lme": { price: 31000, vol: 0.020 },
  "iron-ore-62": { price: 108, vol: 0.030 },
  "steel-hrc": { price: 620, vol: 0.012 },
  "steel-rebar": { price: 580, vol: 0.011 },
  "gold-spot": { price: 2650, vol: 0.008 },
  "silver-spot": { price: 31.2, vol: 0.018 },
  "platinum-spot": { price: 985, vol: 0.014 },
  "lithium-carbonate": { price: 14500, vol: 0.035 },
  "cobalt-metal": { price: 24500, vol: 0.030 },
  "silicon-metal": { price: 2200, vol: 0.018 },
  "brent-crude": { price: 76.5, vol: 0.022 },
  "wti-crude": { price: 72.3, vol: 0.023 },
  "natural-gas": { price: 2.85, vol: 0.040 },
};

/** Deterministic PRNG (mulberry32) so each commodity gets a consistent series. */
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Approximate number of points and interval (ms) for each timeframe. */
function timeframeParams(tf: Timeframe): { points: number; intervalMs: number } {
  const map: Record<Timeframe, { points: number; intervalMs: number }> = {
    "1m": { points: 60, intervalMs: 1_000 },
    "5m": { points: 75, intervalMs: 4_000 },
    "15m": { points: 90, intervalMs: 10_000 },
    "1h": { points: 120, intervalMs: 30_000 },
    "4h": { points: 96, intervalMs: 150_000 },
    "1D": { points: 80, intervalMs: 7 * 60_000 },
    "1W": { points: 84, intervalMs: 2 * 3600_000 },
    "1M": { points: 90, intervalMs: 8 * 3600_000 },
    "3M": { points: 90, intervalMs: 24 * 3600_000 },
    "6M": { points: 90, intervalMs: 2 * 24 * 3600_000 },
    "1Y": { points: 120, intervalMs: 3 * 24 * 3600_000 },
    "5Y": { points: 100, intervalMs: 18 * 24 * 3600_000 },
    "10Y": { points: 120, intervalMs: 30 * 24 * 3600_000 },
    "20Y": { points: 120, intervalMs: 60 * 24 * 3600_000 },
  };
  return map[tf];
}

/** Box-Muller transform for a standard normal random number. */
function gaussian(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/** Generate a price series ending "now" using GBM. */
function generateSeries(
  commodity: Commodity,
  timeframe: Timeframe,
): PricePoint[] {
  const base = BASE_PRICES[commodity.id] ?? {
    price: 100,
    vol: 0.02,
  };
  const { points, intervalMs } = timeframeParams(timeframe);
  const rng = mulberry32(
    hashString(commodity.id) + Math.floor(Date.now() / intervalMs),
  );
  const volPerStep = base.vol / Math.sqrt(points);
  const drift = 0.0001; // slight upward drift

  const result: PricePoint[] = [];
  let price = base.price * (1 - base.vol * 0.5); // start slightly below base
  const now = Date.now();

  for (let i = points; i > 0; i--) {
    const shock = gaussian(rng) * volPerStep;
    price = price * (1 + drift + shock);
    result.push({ t: now - i * intervalMs, p: price });
  }

  // Force the last point to be near the base price for stability
  const lastIdx = result.length - 1;
  result[lastIdx].p = base.price * (1 + (rng() - 0.5) * volPerStep * 3);

  return result;
}

export class MockProvider implements DataProvider {
  name = "mock";
  requiresAuth = false;

  isAvailable() {
    return true;
  }

  async fetch(
    commodity: Commodity,
    timeframe: Timeframe,
  ): Promise<ProviderResult> {
    // Simulate network latency
    await new Promise((r) => setTimeout(r, 50));

    const points = generateSeries(commodity, timeframe);
    const price = points[points.length - 1].p;
    const previousClose = points[Math.max(0, points.length - 2)].p;
    const recentSlice = points.slice(-Math.min(points.length, 20));
    const high = Math.max(...recentSlice.map((p) => p.p));
    const low = Math.min(...recentSlice.map((p) => p.p));

    const snapshot: PriceSnapshot = {
      commodityId: commodity.id,
      price,
      previousClose,
      change: price - previousClose,
      changePercent: ((price - previousClose) / previousClose) * 100,
      high,
      low,
      timestamp: Date.now(),
    };

    const series: PriceSeries = {
      commodityId: commodity.id,
      timeframe,
      points,
    };

    return { snapshot, series };
  }
}
