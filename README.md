# ProcureThis

> **Work in Progress** - Terminal-based procurement dashboard for commodity and market pricing data.

A high-performance terminal UI for procurement professionals. Monitor raw material prices, track trends, and analyze market data from the comfort of your terminal. Built with OpenTUI (native Zig core), TypeScript 7, and React 19.

![ProcureThis Screenshot](screenshot.png)

## Features

### Dashboard
- **Live price cards** with sparkline charts (Unicode block rendering)
- **18 commodities** out of the box: copper, aluminium, nickel, zinc, iron ore, steel, gold, silver, platinum, lithium, cobalt, silicon, oil, natural gas, and more
- **14 timeframes**: from 1-minute intraday to 20-year historical
- **Price-change pulse**: border flashes green/red on tick updates

### Layout Engine
Three layout modes for any workflow:
- **GRID** - Fixed columns x rows (up to 8x8 = 64 cards)
- **GROW** - Cards auto-flow from top-left (1 card = full screen, 2 = 50/50, etc.)
- **FULL** - Equal split for any number of cards

### Multi-Currency Support
15 currencies with live FX rates (free API, no key required):
USD, EUR, SEK, GBP, JPY, CNY, AUD, CAD, CHF, NOK, DKK, INR, KRW, BRL, MXN

### Settings Panel (Ctrl+P)
fzf-style searchable settings overlay:
- Fuzzy search across all settings
- Toggle/cycle with keyboard (Space/Enter) or mouse
- App updates live in the background
- Settings persist to disk across restarts

### Search
- **Fuzzy commodity search** when adding cards (type "gold" to find precious metals)
- **Fuzzy settings search** in the settings panel

### Theming
Three built-in themes:
- **Dark** (default) - GitHub-inspired dark palette
- **Light** - Clean light mode
- **Cyberpunk** - Neon magenta/cyan on deep purple

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) runtime (v1.3+)
- Terminal with Unicode support

### Install & Run

```bash
git clone https://github.com/petterssonjonas/procurethis.git
cd procurethis
bun install
bun run dev
```

### Build Standalone Binary

```bash
bun run build
./procurethis
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Tab` | Cycle focus between cards |
| `a` | Add commodity (with fuzzy search) |
| `d` | Remove commodity |
| `t` | Change chart timeframe |
| `l` | Switch layout mode |
| `r` | Manual refresh |
| `+` / `-` | Grow/shrink grid columns |
| `,` / `.` | Grow/shrink grid rows |
| `Ctrl+P` | Settings panel |
| `q` | Quit |

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Bun 1.3+ |
| Language | TypeScript 7 |
| TUI Framework | OpenTUI (`@opentui/core` 0.5.1) |
| UI Layer | React 19 via `@opentui/react` |
| Layout Engine | Yoga (CSS Flexbox) |
| Currency Data | [open.er-api.com](https://open.er-api.com) (free, no key) |
| Price Data | Mock provider (GBM random walk); pluggable provider interface for real APIs |

## Architecture

```
src/
  types.ts              Core type system
  commodities.ts        Commodity registry (18 raw materials)
  store.ts              Central data store (subscribe/notify)
  settings.ts           Persistent settings store
  currency.ts           FX conversion (15 currencies)
  theme.ts              Three-theme palette system
  chart.ts              Unicode sparkline renderer
  fuzzy.ts              fzf-style fuzzy matcher
  providers/
    mock.ts             Mock data provider (GBM price simulation)
  hooks/
    useStore.ts         React store bridge
    useSettings.ts      Settings subscription hook
    useTheme.ts         Theme subscription hook
  components/
    PriceCard.tsx       Ticker card with currency + animations
    Dashboard.tsx       Grid layout engine (grow/grid/full)
    CommandPalette.tsx  Add/remove/layout/timeframe overlay
    SettingsPanel.tsx   Ctrl+P searchable settings
    StatusBar.tsx       Bottom bar (clock, layout, currency)
    HelpBar.tsx         Keybind hints
  App.tsx               Main orchestrator
  index.tsx             Entry point
```

### Adding Real Data Providers

The `DataProvider` interface makes it straightforward to plug in real APIs:

```typescript
import type { DataProvider } from "./types.ts";

class MetalsAPIProvider implements DataProvider {
  name = "metalsapi";
  requiresAuth = true;

  isAvailable() {
    return !!process.env.METALS_API_KEY;
  }

  async fetch(commodity, timeframe) {
    // Fetch from your API, return ProviderResult
  }
}

// Register it:
store.registerProvider(new MetalsAPIProvider());
```

Then set the `provider` field on the commodity to `"metalsapi"` in `commodities.ts`. The store automatically falls back to mock data if a provider is unavailable.

## Roadmap

- [ ] Real data providers (MetalsAPI, Alpha Vantage, Quandl)
- [ ] SSH server mode (access dashboard remotely)
- [ ] Web frontend (locally hosted or published)
- [ ] Price alerts and notifications
- [ ] Historical comparison overlays
- [ ] Export data (CSV, JSON)
- [ ] More asset classes (stocks, FX, crypto, agriculture)
- [ ] Custom commodity definitions

## License

MIT
