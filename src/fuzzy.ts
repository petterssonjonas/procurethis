/**
 * ProcureThis — Fuzzy Search Utility
 *
 * A lightweight fuzzy matcher inspired by fzf. Scores items by:
 * 1. Exact match (highest priority)
 * 2. Prefix match
 * 3. Sequential character match (fzf-style)
 * 4. Word-boundary matches
 *
 * Returns ranked results with match positions for highlighting.
 */

export interface FuzzyResult<T> {
  item: T;
  score: number;
  /** Indices of matched characters (for highlighting). */
  matchedIndices: number[];
}

/**
 * Core fuzzy match function. Returns a score (0 = no match, higher = better)
 * and the indices of matched characters in the query string.
 */
export function fuzzyMatch(query: string, target: string): {
  score: number;
  indices: number[];
} {
  if (!query) return { score: 0, indices: [] };

  const q = query.toLowerCase();
  const t = target.toLowerCase();

  // Exact match — highest score
  if (t === q) {
    return { score: 1000, indices: Array.from(q, (_, i) => i) };
  }

  // Prefix match
  if (t.startsWith(q)) {
    return {
      score: 500 + q.length,
      indices: Array.from({ length: q.length }, (_, i) => i),
    };
  }

  // Word-boundary match (query appears at start of a word)
  const wordBoundary = new RegExp(`\\b${escapeRegex(q)}`, "i");
  const wbMatch = t.match(wordBoundary);
  if (wbMatch && wbMatch.index !== undefined) {
    return {
      score: 400 + q.length,
      indices: Array.from({ length: q.length }, (_, i) => wbMatch.index! + i),
    };
  }

  // Substring match
  const substringIdx = t.indexOf(q);
  if (substringIdx !== -1) {
    return {
      score: 300 + q.length,
      indices: Array.from({ length: q.length }, (_, i) => substringIdx + i),
    };
  }

  // Fuzzy sequential match (fzf-style): each query char must appear in order
  const indices: number[] = [];
  let qi = 0;
  let prevIdx = -1;
  let consecutiveBonus = 0;

  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      indices.push(ti);
      // Bonus for consecutive matches
      if (prevIdx === ti - 1) {
        consecutiveBonus += 10;
      }
      prevIdx = ti;
      qi++;
    }
  }

  if (qi === q.length) {
    // All query chars found in order — compute score
    const density = q.length / t.length; // tighter = better
    const score = Math.round(
      100 + consecutiveBonus + density * 50 + q.length * 5,
    );
    return { score, indices };
  }

  return { score: 0, indices: [] };
}

/**
 * Search and rank a list of items by fuzzy matching against multiple fields.
 */
export function fuzzySearch<T>(
  query: string,
  items: T[],
  fields: (item: T) => string[],
): FuzzyResult<T>[] {
  if (!query.trim()) {
    return items.map((item) => ({ item, score: 0, matchedIndices: [] }));
  }

  const results: FuzzyResult<T>[] = [];

  for (const item of items) {
    let bestScore = 0;
    const fieldTexts = fields(item);

    for (const text of fieldTexts) {
      const { score } = fuzzyMatch(query, text);
      if (score > bestScore) bestScore = score;
    }

    if (bestScore > 0) {
      results.push({ item, score: bestScore, matchedIndices: [] });
    }
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);
  return results;
}

/** Escape a string for use in a RegExp. */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
