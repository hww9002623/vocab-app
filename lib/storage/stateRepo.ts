// ────────────────────────────────────────────────────────────
// Lexicon — WordState repository
// ────────────────────────────────────────────────────────────
//
// `WordState` records track the SM-2 progress of each word plus
// book-keeping flags (`addedToLibrary`, `inErrorBook`). The map is
// keyed by `wordId` (which is a 1:1 with `Word.id`).

import type { WordState } from "@/types";
import { localforage } from "./localforage";
import { KEYS } from "./keys";

type StateMap = Record<string, WordState>;

export async function getAll(): Promise<StateMap> {
  return (await localforage.getItem<StateMap>(KEYS.states)) ?? {};
}

export async function setAll(states: StateMap): Promise<void> {
  await localforage.setItem(KEYS.states, states);
}

export async function getOne(wordId: string): Promise<WordState | undefined> {
  const all = await getAll();
  return all[wordId];
}

export async function upsertOne(state: WordState): Promise<void> {
  const all = await getAll();
  all[state.wordId] = state;
  await setAll(all);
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
  const all = await getAll();
  const cur = all[wordId];
  if (!cur) return undefined;
  const next: WordState = { ...cur, ...patch };
  all[wordId] = next;
  await setAll(all);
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
  const all = await getAll();
  let mutated = false;
  for (const { wordId, patch } of patches) {
    const cur = all[wordId];
    if (!cur) continue;
    all[wordId] = { ...cur, ...patch };
    mutated = true;
  }
  if (mutated) await setAll(all);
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
