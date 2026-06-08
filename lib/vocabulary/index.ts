// ────────────────────────────────────────────────────────────
// Lexicon — Vocabulary (aggregator)
// ────────────────────────────────────────────────────────────
//
// Public surface:
//   - `BUILTIN_WORDS` : the full 1974-word list (高考大纲词汇表)
//   - `WORD_COUNT`    : the count, in case callers want a runtime check
//   - `getWordsByTier(tier)`  : returns the slice for a given tier
//   - `searchWords(query, words?)` : case-insensitive text/definition search

import type { Word, WordTier } from "@/types";
import { danciWords } from "./danci";

export const tier1: Word[] = danciWords;
export const tier2: Word[] = [];
export const tier3: Word[] = [];

export const BUILTIN_WORDS: Word[] = danciWords;

export const WORD_COUNT = BUILTIN_WORDS.length;

export function getWordsByTier(tier: WordTier): Word[] {
  switch (tier) {
    case "tier1": return tier1;
    case "tier2": return tier2;
    case "tier3": return tier3;
    case "custom": return [];
  }
}

/**
 * Case-insensitive substring search over `text` and `definition`.
 * If `pool` is omitted, the search runs against the entire builtin
 * dictionary; pass a smaller list to search user-added words too.
 */
export function searchWords(query: string, pool?: Word[]): Word[] {
  const haystack = pool ?? BUILTIN_WORDS;
  const q = query.trim().toLowerCase();
  if (!q) return haystack;
  return haystack.filter(
    (w) =>
      w.text.toLowerCase().includes(q) ||
      (w.definition ?? "").toLowerCase().includes(q)
  );
}
