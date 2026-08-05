/**
 * ProcureThis — Data Store
 *
 * Central data store that manages fetching, caching, and state updates
 * for all watched commodities. Uses a simple subscribe/notify pattern
 * so React components can subscribe to changes.
 */
import type {
  Commodity,
  DataProvider,
  PriceSeries,
  PriceSnapshot,
  Timeframe,
} from "./types.ts";
import { getCommodity, COMMODITIES } from "./commodities.ts";
import { MockProvider } from "./providers/mock.ts";

/** Card state held in the store. */
export interface CardState {
  commodityId: string;
  timeframe: Timeframe;
  snapshot: PriceSnapshot | null;
  series: PriceSeries | null;
  loading: boolean;
  error: string | null;
  lastUpdated: number | null;
}

export class DataStore {
  private providers: Map<string, DataProvider> = new Map();
  private cards: Map<string, CardState> = new Map();
  private listeners: Set<() => void> = new Set();
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private refreshInterval: number = 60;
  /** Cached snapshot array — replaced only when cards change. */
  private cardsCache: CardState[] = [];

  constructor() {
    this.registerProvider(new MockProvider());
  }

  registerProvider(provider: DataProvider) {
    this.providers.set(provider.name, provider);
  }

  /** Subscribe to store changes. Returns an unsubscribe function. */
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    // Rebuild the cached snapshot so React's useSyncExternalStore sees a new ref
    this.cardsCache = [...this.cards.values()];
    this.listeners.forEach((fn) => fn());
  }

  /** Get current card states as a stable array reference. */
  getCards(): CardState[] {
    return this.cardsCache;
  }

  getCard(commodityId: string): CardState | undefined {
    return this.cards.get(commodityId);
  }

  /** Get the provider for a commodity (falls back to mock). */
  private getProvider(commodity: Commodity): DataProvider {
    return this.providers.get(commodity.provider) ?? this.mockProvider;
  }

  private get mockProvider(): DataProvider {
    return this.providers.get("mock")!;
  }

  /** Add a commodity to the dashboard. */
  addCard(commodityId: string, timeframe: Timeframe = "1D") {
    if (this.cards.has(commodityId)) return;
    this.cards.set(commodityId, {
      commodityId,
      timeframe,
      snapshot: null,
      series: null,
      loading: true,
      error: null,
      lastUpdated: null,
    });
    this.notify();
    this.refreshCard(commodityId);
  }

  /** Remove a commodity from the dashboard. */
  removeCard(commodityId: string) {
    this.cards.delete(commodityId);
    this.notify();
  }

  /** Change the timeframe for a card. */
  async setTimeframe(commodityId: string, timeframe: Timeframe) {
    const card = this.cards.get(commodityId);
    if (!card) return;
    card.timeframe = timeframe;
    card.loading = true;
    this.notify();
    await this.refreshCard(commodityId);
  }

  /** Refresh a single card's data. */
  async refreshCard(commodityId: string) {
    const card = this.cards.get(commodityId);
    if (!card) return;

    const commodity = getCommodity(commodityId);
    if (!commodity) {
      card.error = `Unknown commodity: ${commodityId}`;
      card.loading = false;
      this.notify();
      return;
    }

    try {
      const provider = this.getProvider(commodity);
      const result = await provider.fetch(commodity, card.timeframe);
      card.snapshot = result.snapshot;
      card.series = result.series;
      card.loading = false;
      card.error = null;
      card.lastUpdated = Date.now();
    } catch (err) {
      card.error = err instanceof Error ? err.message : String(err);
      card.loading = false;
    }
    this.notify();
  }

  /** Refresh all cards. */
  async refreshAll() {
    const promises = [...this.cards.keys()].map((id) =>
      this.refreshCard(id),
    );
    await Promise.all(promises);
  }

  /** Start automatic background refresh. */
  startAutoRefresh(intervalSec: number = 60) {
    this.refreshInterval = intervalSec;
    this.stopAutoRefresh();
    this.refreshTimer = setInterval(() => {
      this.refreshAll();
    }, intervalSec * 1000);
  }

  stopAutoRefresh() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  /** Initialize cards from a list of commodity IDs. */
  initFromWatchlist(ids: string[], timeframe: Timeframe = "1D") {
    for (const id of ids) {
      this.addCard(id, timeframe);
    }
  }

  /** List all available commodities. */
  listCommodities() {
    return COMMODITIES;
  }
}

/** Singleton store instance. */
export const store = new DataStore();
