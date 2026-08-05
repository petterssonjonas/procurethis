/**
 * ProcureThis — Application Entry Point
 *
 * Bootstraps the OpenTUI renderer, initializes the data store with the
 * default watchlist, and renders the React app.
 *
 * Usage:
 *   bun run src/index.tsx          # Start the TUI
 *   bun run src/index.tsx --ssh    # Start as SSH server
 */
import { createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";
import { App } from "./App.tsx";
import { store } from "./store.ts";
import { DEFAULT_SETTINGS } from "./types.ts";

async function main() {
  // Initialize the data store with the default watchlist
  store.initFromWatchlist(
    DEFAULT_SETTINGS.watchlist,
    DEFAULT_SETTINGS.defaultTimeframe,
  );

  // Start auto-refresh
  store.startAutoRefresh(DEFAULT_SETTINGS.refreshInterval);

  // Create the renderer
  const renderer = await createCliRenderer({
    exitOnCtrlC: true,
  });

  // Render the React app
  createRoot(renderer).render(<App />);

  // Cleanup on exit
  process.on("exit", () => {
    store.stopAutoRefresh();
  });
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
