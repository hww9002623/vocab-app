// ────────────────────────────────────────────────────────────
// Lexicon — Word repository
// ────────────────────────────────────────────────────────────
//
// Stores `Word` records keyed by id. Words are flat — no foreign keys.
// New words added via `add()` are merged with existing ones (existing
// wins on conflict) so that user edits to a builtin word survive.
//
// Performance: Single-record operations (add/upsert/remove) use per-word
// keys (`lex.word.<id>`) instead of reading/writing the entire map.
// The legacy map key (`lex.words`) is still maintained for backwards
// compatibility with batch operations (getAll/setAll).

import type { Word, WordTier } from "@/types";
import { localforage } from "./localforage";
import { KEYS, wordKey } from "./keys";

type WordMap = Record<string, Word>;

/**
 * Get all words as a map.
 *
 * ⚠️ This reads the entire word map from IndexedDB. Prefer single-record
 * operations (getOne/add/upsert/remove) when possible.
 */
export async function getAll(): Promise<WordMap> {
  return (await localforage.getItem<WordMap>(KEYS.words)) ?? {};
}

/**
 * Set all words (bulk overwrite).
 *
 * ⚠️ This writes the entire word map to IndexedDB. Prefer single-record
 * operations (add/upsert/remove) when possible.
 */
export async function setAll(words: WordMap): Promise<void> {
  await localforage.setItem(KEYS.words, words);
}

/** Get a single word by id. */
export async function getOne(id: string): Promise<Word | undefined> {
  return (await localforage.getItem<Word>(wordKey(id))) ?? undefined;
}

/** Add new words; existing entries with the same id are kept untouched. */
export async function add(words: Word[]): Promise<void> {
  if (words.length === 0) return;
  for (const w of words) {
    const existing = await getOne(w.id);
    if (!existing) {
      await localforage.setItem(wordKey(w.id), w);
    }
  }
}

/** Upsert — overwrites existing entries with the same id. */
export async function upsert(words: Word[]): Promise<void> {
  if (words.length === 0) return;
  for (const w of words) {
    await localforage.setItem(wordKey(w.id), w);
  }
}

export async function remove(id: string): Promise<void> {
  await localforage.removeItem(wordKey(id));
}

/** Filter the dictionary by tier. Returns a flat array, not a map. */
export async function getByTier(tier: WordTier): Promise<Word[]> {
  const all = await getAll();
  return Object.values(all).filter((w) => w.tier === tier);
}
