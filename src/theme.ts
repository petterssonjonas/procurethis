/**
 * ProcureThis — Theme System
 *
 * A cohesive palette that replaces scattered hex values across components.
 * Three themes: dark (default), light, cyberpunk.
 * All colors are terminal-safe and tested for WCAG-ish contrast.
 */

export interface Theme {
  name: string;
  bg: string;          // app background
  bgElevated: string;  // cards, panels
  bgOverlay: string;   // modals, popups
  bgBackdrop: string;  // dim overlay behind popups
  border: string;
  borderFocused: string;
  borderGlowUp: string;
  borderGlowDown: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentDim: string;
  up: string;
  down: string;
  upDim: string;
  downDim: string;
  warning: string;
  shimmer: string;
}

const dark: Theme = {
  name: "dark",
  bg: "#0a0a0f",
  bgElevated: "#12121a",
  bgOverlay: "#0d1117",
  bgBackdrop: "#000000",
  border: "#2a2a3a",
  borderFocused: "#58a6ff",
  borderGlowUp: "#1a3a2a",
  borderGlowDown: "#3a1a1a",
  textPrimary: "#e6edf3",
  textSecondary: "#a0a8b8",
  textMuted: "#6e7681",
  textFaint: "#484f58",
  accent: "#58a6ff",
  accentDim: "#1a3a5c",
  up: "#3fb950",
  down: "#f85149",
  upDim: "#1a3a2a",
  downDim: "#3a1a1a",
  warning: "#d29922",
  shimmer: "#30363d",
};

const light: Theme = {
  name: "light",
  bg: "#f6f8fa",
  bgElevated: "#ffffff",
  bgOverlay: "#ffffff",
  bgBackdrop: "#d0d7de",
  border: "#d0d7de",
  borderFocused: "#0969da",
  borderGlowUp: "#dafbe1",
  borderGlowDown: "#ffebe9",
  textPrimary: "#1f2328",
  textSecondary: "#59636e",
  textMuted: "#818b98",
  textFaint: "#afb8c1",
  accent: "#0969da",
  accentDim: "#ddf4ff",
  up: "#1a7f37",
  down: "#cf222e",
  upDim: "#dafbe1",
  downDim: "#ffebe9",
  warning: "#9a6700",
  shimmer: "#eaeef2",
};

const cyberpunk: Theme = {
  name: "cyberpunk",
  bg: "#0a0014",
  bgElevated: "#120022",
  bgOverlay: "#1a0030",
  bgBackdrop: "#000000",
  border: "#3d1a5c",
  borderFocused: "#ff00ff",
  borderGlowUp: "#00ff41",
  borderGlowDown: "#ff0097",
  textPrimary: "#e0e0ff",
  textSecondary: "#a080d0",
  textMuted: "#604080",
  textFaint: "#3d2a5c",
  accent: "#00ffff",
  accentDim: "#0a3a4a",
  up: "#00ff41",
  down: "#ff0097",
  upDim: "#0a3a1a",
  downDim: "#3a0a2a",
  warning: "#ffaa00",
  shimmer: "#4d2a7c",
};

const THEMES: Record<string, Theme> = { dark, light, cyberpunk };

let currentTheme: Theme = dark;
const themeListeners = new Set<() => void>();

export function setTheme(name: string) {
  currentTheme = THEMES[name] ?? dark;
  themeListeners.forEach((fn) => fn());
}

export function getTheme(): Theme {
  return currentTheme;
}

export function subscribeTheme(fn: () => void): () => void {
  themeListeners.add(fn);
  return () => themeListeners.delete(fn);
}
