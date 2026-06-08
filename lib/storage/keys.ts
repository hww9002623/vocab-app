// ────────────────────────────────────────────────────────────
// Lexicon — IndexedDB Key Constants
// ────────────────────────────────────────────────────────────
//
// Centralized key list so no string literal slips in by mistake.
// All keys live under the same localforage instance configured in
// `./localforage.ts` (name: "lexicon", store: "lexicon_kv").

export const KEYS = {
  words: "lex.words",
  states: "lex.states",
  sessions: "lex.sessions",
  readings: "lex.readings",
  readingSessions: "lex.readingSessions",
  questionSetsPrefix: "lex.questions.",
  aiConfig: "lex.aiConfig",
  meta: "lex.meta",
} as const;

export type KeyName = (typeof KEYS)[keyof typeof KEYS];

/** Returns the storage key for a given passage's question set. */
export function questionSetKey(passageId: string): string {
  return `${KEYS.questionSetsPrefix}${passageId}`;
}

/** All "table-like" keys (excludes the per-passage question-set prefix). */
export const TABLE_KEYS: readonly string[] = [
  KEYS.words,
  KEYS.states,
  KEYS.sessions,
  KEYS.readings,
  KEYS.readingSessions,
  KEYS.aiConfig,
  KEYS.meta,
] as const;
