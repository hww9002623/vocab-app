// ────────────────────────────────────────────────────────────
// Lexicon — Reading passage + Question set repository
// ────────────────────────────────────────────────────────────
//
// Two distinct things live here:
//   1. A list of `ReadingPassage` records (newest first, capped at 100)
//   2. Per-passage `QuestionSet` blobs keyed by passage id
//
// The question set key is `lex.questions.<passageId>` (see
// `questionSetKey` in `./keys.ts`).

import type { ReadingPassage, ReadingSession, QuestionSet } from "@/types";
import { localforage } from "./localforage";
import { KEYS, questionSetKey } from "./keys";

const MAX_READINGS = 100;
const MAX_READING_SESSIONS = 100;

// ── passages ───────────────────────────────────────────────

export async function getAll(): Promise<ReadingPassage[]> {
  return (await localforage.getItem<ReadingPassage[]>(KEYS.readings)) ?? [];
}

export async function setAll(readings: ReadingPassage[]): Promise<void> {
  await localforage.setItem(KEYS.readings, readings);
}

export async function getById(id: string): Promise<ReadingPassage | undefined> {
  const all = await getAll();
  return all.find((r) => r.id === id);
}

export async function add(reading: ReadingPassage): Promise<void> {
  const all = await getAll();
  all.unshift(reading);
  await setAll(all.slice(0, MAX_READINGS));
}

// ── question sets ──────────────────────────────────────────

export async function saveQuestionSet(
  passageId: string,
  set: QuestionSet
): Promise<void> {
  await localforage.setItem(questionSetKey(passageId), set);
}

export async function getQuestionSet(
  passageId: string
): Promise<QuestionSet | undefined> {
  return (await localforage.getItem<QuestionSet>(questionSetKey(passageId))) ?? undefined;
}

// ── reading sessions ───────────────────────────────────────

export async function getAllReadingSessions(): Promise<ReadingSession[]> {
  return (await localforage.getItem<ReadingSession[]>(KEYS.readingSessions)) ?? [];
}

export async function setAllReadingSessions(
  sessions: ReadingSession[]
): Promise<void> {
  await localforage.setItem(KEYS.readingSessions, sessions);
}

export async function addReadingSession(
  session: ReadingSession
): Promise<void> {
  const all = await getAllReadingSessions();
  all.unshift(session);
  await setAllReadingSessions(all.slice(0, MAX_READING_SESSIONS));
}
