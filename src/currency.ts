/**
 * ProcureThis — Currency Conversion
 *
 * Fetches live FX rates from open.er-api.com (free, no key required).
 * Converts commodity prices (native USD) to the user's display currency.
 *
 * Falls back to hardcoded rates if the API is unreachable.
 */
import type { Commodity, PricePoint, PriceSeries, PriceSnapshot } from "./types.ts";

export type CurrencyCode =
  | "USD" | "EUR" | "SEK" | "GBP" | "JPY" | "CNY" | "AUD"
  | "CAD" | "CHF" | "NOK" | "DKK" | "INR" | "KRW" | "BRL" | "MXN";

export interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  name: string;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "SEK", symbol: "kr", name: "Swedish Krona" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  { code: "CNY", symbol: "¥", name: "Chinese Yuan" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "CHF", symbol: "Fr", name: "Swiss Franc" },
  { code: "NOK", symbol: "kr", name: "Norwegian Krone" },
  { code: "DKK", symbol: "kr", name: "Danish Krone" },
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "KRW", symbol: "₩", name: "South Korean Won" },
  { code: "BRL", symbol: "R$", name: "Brazilian Real" },
  { code: "MXN", symbol: "$", name: "Mexican Peso" },
];

export const CURRENCY_MAP: Record<string, CurrencyInfo> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c]),
);

/** Hardcoded fallback rates (USD base, approximate as of 2025). */
const FALLBACK_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  SEK: 10.8,
  GBP: 0.79,
  JPY: 152,
  CNY: 7.1,
  AUD: 1.52,
  CAD: 1.37,
  CHF: 0.88,
  NOK: 10.9,
  DKK: 6.86,
  INR: 83.5,
  KRW: 1360,
  BRL: 5.05,
  MXN: 18.2,
};

export class CurrencyConverter {
  private rates: Record<string, number> = { ...FALLBACK_RATES };
  private lastFetch: number = 0;
  private fetchIntervalMs: number = 3600_000; // 1 hour
  private apiKey: string | null = null;

  /** Set a custom API key for paid providers (future use). */
  setApiKey(key: string) {
    this.apiKey = key;
  }

  /** Get the current rate for a currency. */
  getRate(code: CurrencyCode): number {
    return this.rates[code] ?? 1;
  }

  /** Convert a USD price to the target currency. */
  convert(priceUSD: number, target: CurrencyCode): number {
    return priceUSD * this.getRate(target);
  }

  /** Convert a formatted price string. */
  format(priceUSD: number, target: CurrencyCode, precision: number): string {
    const converted = this.convert(priceUSD, target);
    const curr = CURRENCY_MAP[target];
    const formatted = converted.toLocaleString("en-US", {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    });
    return `${curr?.symbol ?? ""}${formatted}`;
  }

  /** Convert a commodity's unit string to reflect the display currency. */
  convertUnit(nativeUnit: string, target: CurrencyCode): string {
    if (target === "USD") return nativeUnit;
    // Replace leading "USD" with the target currency code
    return nativeUnit.replace(/^USD/, target);
  }

  /** Convert a full PriceSnapshot to the target currency. */
  convertSnapshot(
    snapshot: PriceSnapshot,
    target: CurrencyCode,
    precision: number,
  ): PriceSnapshot {
    if (target === "USD") return snapshot;
    return {
      ...snapshot,
      price: this.convert(snapshot.price, target),
      previousClose: this.convert(snapshot.previousClose, target),
      change: this.convert(snapshot.change, target),
      high: this.convert(snapshot.high, target),
      low: this.convert(snapshot.low, target),
    };
  }

  /** Convert a PriceSeries to the target currency. */
  convertSeries(series: PriceSeries, target: CurrencyCode): PriceSeries {
    if (target === "USD") return series;
    return {
      ...series,
      points: series.points.map((p) => ({
        t: p.t,
        p: this.convert(p.p, target),
      })),
    };
  }

  /** Fetch fresh rates from the free API. No key needed. */
  async fetchRates(): Promise<boolean> {
    try {
      const now = Date.now();
      if (now - this.lastFetch < this.fetchIntervalMs && this.lastFetch > 0) {
        return true; // rates still fresh
      }

      const res = await fetch("https://open.er-api.com/v6/latest/USD");
      if (!res.ok) return false;

      const data = await res.json();
      if (data.result !== "success" || !data.rates) return false;

      this.rates = data.rates;
      this.lastFetch = now;
      return true;
    } catch {
      return false; // use fallback rates
    }
  }

  /** Get all supported currency codes. */
  getSupportedCurrencies(): CurrencyInfo[] {
    return CURRENCIES;
  }
}

/** Singleton converter instance. */
export const currency = new CurrencyConverter();
