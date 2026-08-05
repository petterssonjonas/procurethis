/**
 * ProcureThis — Settings Store
 *
 * Reactive settings that the SettingsPanel controls. When any setting
 * changes, all subscribed components re-render. The store persists to
 * a JSON file on disk so settings survive restarts.
 */
import { DEFAULT_SETTINGS, type AppSettings } from "./types.ts";
import { currency, type CurrencyCode } from "./currency.ts";
import { readFileSync, writeFileSync } from "node:fs";

const SETTINGS_FILE = ".procurethis-settings.json";

class SettingsStore {
  private settings: AppSettings = { ...DEFAULT_SETTINGS };
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  /** Load settings from disk. */
  private load() {
    try {
      const text = readFileSync(SETTINGS_FILE, "utf-8");
      const parsed = JSON.parse(text);
      this.settings = { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      // File doesn't exist or invalid JSON — use defaults
    }
  }

  /** Save settings to disk. */
  private save() {
    try {
      writeFileSync(SETTINGS_FILE, JSON.stringify(this.settings, null, 2));
    } catch {
      // Non-critical if save fails
    }
  }

  /** Subscribe to settings changes. Returns unsubscribe function. */
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  /** Get current settings (stable reference until a change). */
  getSettings(): AppSettings {
    return this.settings;
  }

  /** Update one or more settings. */
  update(changes: Partial<AppSettings>) {
    this.settings = { ...this.settings, ...changes };
    this.save();
    this.notify();
  }

  /** Get a single setting value. */
  get<K extends keyof AppSettings>(key: K): AppSettings[K] {
    return this.settings[key];
  }

  /** Cycle a setting through a list of values. */
  cycle<K extends keyof AppSettings>(
    key: K,
    values: AppSettings[K][],
  ) {
    const current = this.settings[key];
    const idx = values.indexOf(current);
    const next = values[(idx + 1) % values.length];
    this.update({ [key]: next } as Partial<AppSettings>);
  }

  /** Toggle a boolean setting. */
  toggle(key: "showHelpBar" | "showStatusBar" | "animateChanges") {
    this.update({ [key]: !this.settings[key] } as Partial<AppSettings>);
  }

  /** Set the display currency and fetch fresh rates. */
  setCurrency(code: string) {
    this.update({ displayCurrency: code });
    currency.fetchRates();
  }
}

/** Singleton settings store. */
export const settings = new SettingsStore();
