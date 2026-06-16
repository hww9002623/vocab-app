// ────────────────────────────────────────────────────────────
// Lexicon — IndexedDB Key Constants
// ────────────────────────────────────────────────────────────
//
// Centralized key list so no string literal slips in by mistake.
// All keys live under the same localforage instance configured in
// `./localforage.ts` (name: "lexicon", store: "lexicon_kv").

export const KEYS = {
  // Legacy map keys (kept for backwards compatibility with batch operations)
  words: "lex.words",
  states: "lex.states",
  sessions: "lex.sessions",
  readings: "lex.readings",
  readingSessions: "lex.readingSessions",
  questionSetsPrefix: "lex.questions.",
  aiConfig: "lex.aiConfig",
  meta: "lex.meta",
  wordLists: "lex.wordLists",

  // Per-record key prefixes (for single-record read/write)
  wordPrefix: "lex.word.",
  statePrefix: "lex.state.",
} as const;

export type KeyName = (typeof KEYS)[keyof typeof KEYS];

/** Returns the storage key for a single word record. */
export function wordKey(id: string): string {
  return `${KEYS.wordPrefix}${id}`;
}

/** Returns the storage key for a single word state record. */
export function stateKey(wordId: string): string {
  return `${KEYS.statePrefix}${wordId}`;
}

/** Returns the storage key for a given passage's question set. */
export function questionSetKey(passageId: string): string {
  return `${KEYS.questionSetsPrefix}${passageId}`;
}

/** All "table-like" keys (excludes the per-passage question-set prefix and per-record prefixes). */
export const TABLE_KEYS: readonly string[] = [
  KEYS.words,
  KEYS.states,
  KEYS.sessions,
  KEYS.readings,
  KEYS.readingSessions,
  KEYS.aiConfig,
  KEYS.meta,
  KEYS.wordLists,
] as const;
