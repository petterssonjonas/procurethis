/**
 * ProcureThis — Commodity Registry
 *
 * The registry of all trackable commodities. New commodities can be added
 * here and they'll automatically appear in the selection menu.
 */
import type { Commodity } from "./types.ts";

export const COMMODITIES: Commodity[] = [
  // ── Base Metals ──
  {
    id: "copper-lme",
    name: "Copper",
    symbol: "CU",
    category: "metals",
    unit: "USD/tonne",
    precision: 2,
    provider: "mock",
  },
  {
    id: "aluminium-lme",
    name: "Aluminium",
    symbol: "AL",
    category: "metals",
    unit: "USD/tonne",
    precision: 2,
    provider: "mock",
  },
  {
    id: "nickel-lme",
    name: "Nickel",
    symbol: "NI",
    category: "metals",
    unit: "USD/tonne",
    precision: 2,
    provider: "mock",
  },
  {
    id: "zinc-lme",
    name: "Zinc",
    symbol: "ZN",
    category: "metals",
    unit: "USD/tonne",
    precision: 2,
    provider: "mock",
  },
  {
    id: "lead-lme",
    name: "Lead",
    symbol: "PB",
    category: "metals",
    unit: "USD/tonne",
    precision: 2,
    provider: "mock",
  },
  {
    id: "tin-lme",
    name: "Tin",
    symbol: "SN",
    category: "metals",
    unit: "USD/tonne",
    precision: 2,
    provider: "mock",
  },

  // ── Steel & Iron ──
  {
    id: "iron-ore-62",
    name: "Iron Ore 62% Fe",
    symbol: "FE",
    category: "metals",
    unit: "USD/dmt",
    precision: 2,
    provider: "mock",
  },
  {
    id: "steel-hrc",
    name: "Steel HRC",
    symbol: "HRC",
    category: "metals",
    unit: "USD/tonne",
    precision: 2,
    provider: "mock",
  },
  {
    id: "steel-rebar",
    name: "Steel Rebar",
    symbol: "REB",
    category: "metals",
    unit: "USD/tonne",
    precision: 2,
    provider: "mock",
  },

  // ── Precious Metals ──
  {
    id: "gold-spot",
    name: "Gold",
    symbol: "XAU",
    category: "metals",
    unit: "USD/oz",
    precision: 2,
    provider: "mock",
  },
  {
    id: "silver-spot",
    name: "Silver",
    symbol: "XAG",
    category: "metals",
    unit: "USD/oz",
    precision: 3,
    provider: "mock",
  },
  {
    id: "platinum-spot",
    name: "Platinum",
    symbol: "XPT",
    category: "metals",
    unit: "USD/oz",
    precision: 2,
    provider: "mock",
  },

  // ── Battery & Tech Materials ──
  {
    id: "lithium-carbonate",
    name: "Lithium Carbonate",
    symbol: "LITH",
    category: "electronics",
    unit: "USD/tonne",
    precision: 0,
    provider: "mock",
  },
  {
    id: "cobalt-metal",
    name: "Cobalt",
    symbol: "CO",
    category: "electronics",
    unit: "USD/tonne",
    precision: 0,
    provider: "mock",
  },
  {
    id: "silicon-metal",
    name: "Silicon Metal",
    symbol: "SI",
    category: "electronics",
    unit: "USD/tonne",
    precision: 0,
    provider: "mock",
  },

  // ── Energy ──
  {
    id: "brent-crude",
    name: "Brent Crude Oil",
    symbol: "BRENT",
    category: "energy",
    unit: "USD/bbl",
    precision: 2,
    provider: "mock",
  },
  {
    id: "wti-crude",
    name: "WTI Crude Oil",
    symbol: "WTI",
    category: "energy",
    unit: "USD/bbl",
    precision: 2,
    provider: "mock",
  },
  {
    id: "natural-gas",
    name: "Natural Gas",
    symbol: "NG",
    category: "energy",
    unit: "USD/MMBtu",
    precision: 3,
    provider: "mock",
  },
];

/** Quick lookup map. */
export const COMMODITY_MAP: Record<string, Commodity> = Object.fromEntries(
  COMMODITIES.map((c) => [c.id, c]),
);

/** Get a commodity by id. */
export function getCommodity(id: string): Commodity | undefined {
  return COMMODITY_MAP[id];
}

/** Get all commodities in a category. */
export function getByCategory(category: string): Commodity[] {
  return COMMODITIES.filter((c) => c.category === category);
}
