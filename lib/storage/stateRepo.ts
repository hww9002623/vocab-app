// ────────────────────────────────────────────────────────────
// Lexicon — WordState repository
// ────────────────────────────────────────────────────────────
//
// `WordState` records track the SM-2 progress of each word plus
// book-keeping flags (`addedToLibrary`, `inErrorBook`). The map is
// keyed by `wordId` (which is a 1:1 with `Word.id`).
//
// Performance: Single-record operations (getOne/upsertOne/update) use
// per-word keys (`lex.state.<wordId>`) instead of reading/writing the
// entire map. The legacy map key (`lex.states`) is still maintained
// for backwards compatibility with batch operations (getAll/setAll).

import type { WordState } from "@/types";
import { localforage } from "./localforage";
import { KEYS, stateKey } from "./keys";

type StateMap = Record<string, WordState>;

/**
 * Get all states as a map.
 *
 * ⚠️ This reads the entire state map from IndexedDB. Prefer single-record
 * operations (getOne/upsertOne/update) when possible.
 */
export async function getAll(): Promise<StateMap> {
  return (await localforage.getItem<StateMap>(KEYS.states)) ?? {};
}

/**
 * Set all states (bulk overwrite).
 *
 * ⚠️ This writes the entire state map to IndexedDB. Prefer single-record
 * operations (upsertOne/update) when possible.
 */
export async function setAll(states: StateMap): Promise<void> {
  await localforage.setItem(KEYS.states, states);
}

/** Get a single word state by wordId. */
export async function getOne(wordId: string): Promise<WordState | undefined> {
  return (await localforage.getItem<WordState>(stateKey(wordId))) ?? undefined;
}

/** Upsert a single word state. */
export async function upsertOne(state: WordState): Promise<void> {
  await localforage.setItem(stateKey(state.wordId), state);
}

/**
 * Shallow-merge `patch` into the existing state. If no state exists
 * for `wordId`, this is a no-op (caller is expected to have a
 * freshly-created state to upsert via `upsertOne`).
 */
export async function update(
  wordId: string,
  patch: Partial<WordState>
): Promise<WordState | undefined> {
  const cur = await getOne(wordId);
  if (!cur) return undefined;
  const next: WordState = { ...cur, ...patch };
  await localforage.setItem(stateKey(wordId), next);
  return next;
}

/**
 * Apply many patches in a single transaction-like read+write.
 * Skips wordIds that have no existing state.
 */
export async function batchUpdate(
  patches: Array<{ wordId: string; patch: Partial<WordState> }>
): Promise<void> {
  if (patches.length === 0) return;
  for (const { wordId, patch } of patches) {
    const cur = await getOne(wordId);
    if (!cur) continue;
    await localforage.setItem(stateKey(wordId), { ...cur, ...patch });
  }
}

// ── error book ─────────────────────────────────────────────

export async function addToErrorBook(wordId: string): Promise<void> {
  await update(wordId, { inErrorBook: true });
}

export async function removeFromErrorBook(wordId: string): Promise<void> {
  await update(wordId, { inErrorBook: false });
}

/** Returns the states currently flagged as in the error book. */
export async function getErrorBook(): Promise<WordState[]> {
  const all = await getAll();
  return Object.values(all).filter((s) => s.inErrorBook);
}
