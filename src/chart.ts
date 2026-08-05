/**
 * ProcureThis — Sparkline Chart Renderer
 *
 * Converts price series into compact Unicode sparkline charts suitable
 * for display inside terminal cards. Supports color gradients and
 * up/down indicators.
 *
 * The sparkline uses 8-level block characters to represent sub-row
 * resolution within a fixed character grid.
 */

const BLOCKS = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];

export interface SparklineOptions {
  /** Width in characters */
  width: number;
  /** Height in characters */
  height: number;
  /** Whether the series is trending up (green) or down (red) */
  isUp: boolean;
  /** Up color */
  upColor?: string;
  /** Down color */
  downColor?: string;
}

export interface SparklineRow {
  /** The string of characters for this row */
  text: string;
  /** Color for this row */
  color: string;
}

/**
 * Generate a multi-row sparkline from price points.
 * Returns an array of rows (top to bottom) to render.
 */
export function generateSparkline(
  prices: number[],
  options: SparklineOptions,
): SparklineRow[] {
  const { width, height, isUp } = options;
  const upColor = options.upColor ?? "#22c55e";
  const downColor = options.downColor ?? "#ef4444";
  const color = isUp ? upColor : downColor;

  if (prices.length < 2) {
    return [{ text: " ".repeat(width), color }];
  }

  // Downsample to fit width
  const sampled = downsample(prices, width);

  const min = Math.min(...sampled);
  const max = Math.max(...sampled);
  const range = max - min || 1;

  // Map each price to a vertical position (0 = bottom, height*8 = top)
  const totalLevels = height * 8;

  const rows: SparklineRow[] = [];

  for (let row = 0; row < height; row++) {
    const rowTop = (height - row) * 8; // top edge of this row
    const rowBottom = (height - row - 1) * 8; // bottom edge
    let rowStr = "";

    for (let col = 0; col < sampled.length; col++) {
      const val = sampled[col];
      const level = Math.floor(((val - min) / range) * (totalLevels - 1));

      if (level >= rowTop) {
        // Full block — value reaches above this row's top
        rowStr += "█";
      } else if (level >= rowBottom) {
        // Partial block
        const blockIdx = level - rowBottom;
        rowStr += BLOCKS[Math.max(0, Math.min(7, blockIdx))];
      } else {
        // Below this row
        rowStr += " ";
      }
    }

    rows.push({ text: rowStr, color });
  }

  return rows;
}

/** Downsample an array to exactly `target` points. */
function downsample(data: number[], target: number): number[] {
  if (data.length <= target) return data;

  const result: number[] = [];
  const bucketSize = data.length / target;

  for (let i = 0; i < target; i++) {
    const start = Math.floor(i * bucketSize);
    const end = Math.floor((i + 1) * bucketSize);
    const bucket = data.slice(start, end);
    // Use the last point in each bucket for a "close price" feel
    result.push(bucket[bucket.length - 1] ?? data[start]);
  }

  return result;
}

/** Format a price with appropriate precision. */
export function formatPrice(price: number, precision: number): string {
  return price.toLocaleString("en-US", {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
}

/** Format a percentage change with sign. */
export function formatPercent(change: number): string {
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(2)}%`;
}

/** Format a price change with sign. */
export function formatChange(change: number, precision: number): string {
  const sign = change >= 0 ? "+" : "";
  return `${sign}${formatPrice(Math.abs(change), precision)}`;
}
