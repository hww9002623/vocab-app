// ────────────────────────────────────────────────────────────
// Lexicon — StudySession repository
// ────────────────────────────────────────────────────────────
//
// Newest-first list, capped at 500 entries (matches the original
// implementation's slice behavior).

import type { StudySession } from "@/types";
import { localforage } from "./localforage";
import { KEYS } from "./keys";

const MAX_SESSIONS = 500;

export async function getAll(): Promise<StudySession[]> {
  return (await localforage.getItem<StudySession[]>(KEYS.sessions)) ?? [];
}

export async function setAll(sessions: StudySession[]): Promise<void> {
  await localforage.setItem(KEYS.sessions, sessions);
}

export async function add(session: StudySession): Promise<void> {
  const all = await getAll();
  all.unshift(session);
  await setAll(all.slice(0, MAX_SESSIONS));
}

export async function getRecent(n: number): Promise<StudySession[]> {
  const all = await getAll();
  return all.slice(0, Math.max(0, n));
}
