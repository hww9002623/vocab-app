// ────────────────────────────────────────────────────────────
// Lexicon — Storage barrel
// ────────────────────────────────────────────────────────────
//
// Two public surfaces:
//
//   1. `storage`  — namespaced, used by the new Zustand slices
//                   (e.g. `storage.words.add([...])`).
//   2. `db`       — flat legacy object, kept for backwards compat
//                   with `app/settings/page.tsx`'s `db.exportAll()`.
//
// New code should prefer `storage`. `db` exists only to avoid
// touching the 8 page files.

import * as words from "./wordRepo";
import * as states from "./stateRepo";
import * as sessions from "./sessionRepo";
import * as config from "./configRepo";
import * as readings from "./readingRepo";
import * as wordLists from "./wordListRepo";
import { exportAll, importAll, migrate, resetAll, BackupSchema } from "./importExport";
export type { Backup } from "./importExport";

export const storage = {
  words,
  states,
  sessions,
  config,
  readings,
  wordLists,
  exportAll,
  importAll,
  migrate,
  resetAll,
} as const;

export { words, states, sessions, config, readings, wordLists };
export { exportAll, importAll, migrate, resetAll, BackupSchema };

// ── Legacy `db` shim ────────────────────────────────────────
//
// Mirrors the flat method names from the original `lib/db.ts` so
// callers like `app/settings/page.tsx` continue to work. New code
// MUST NOT use this — go through `storage` instead.

import type { Word, WordState, AIConfig } from "@/types";

export const db = {
  // words
  getWords: words.getAll,
  setWords: words.setAll,
  upsertWords: words.upsert,
  removeWord: words.remove,

  // states
  getStates: states.getAll,
  setStates: states.setAll,
  getState: states.getOne,
  upsertState: states.upsertOne,

  // sessions
  getSessions: sessions.getAll,
  addSession: sessions.add,

  // readings
  getReadings: readings.getAll,
  getReading: readings.getById,
  addReading: readings.add,
  saveQuestionSet: readings.saveQuestionSet,
  getQuestionSet: readings.getQuestionSet,

  // reading sessions
  getReadingSessions: readings.getAllReadingSessions,
  addReadingSession: readings.addReadingSession,

  // ai config
  getAIConfig: config.get,
  setAIConfig: config.set,

  // word lists
  getWordLists: wordLists.getAll,
  addWordList: wordLists.add,
  removeWordList: wordLists.remove,

  // global
  exportAll,
  importAll,
  reset: resetAll,
} as const;
