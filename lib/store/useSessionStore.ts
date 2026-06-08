// ────────────────────────────────────────────────────────────
// Lexicon — Session slice
// ────────────────────────────────────────────────────────────
//
// Owns:
//   - `sessions`:         flashcard / quiz / dictation sessions
//   - `readingSessions`:  reading comprehension sessions
//
// Newest-first, capped at 500 / 100 by the underlying repos.

"use client";

import { create } from "zustand";
import type { StudySession, ReadingSession } from "@/types";
import { storage } from "../storage";

export interface SessionSlice {
  sessions: StudySession[];
  readingSessions: ReadingSession[];

  setSessions: (sessions: StudySession[]) => void;
  setReadingSessions: (sessions: ReadingSession[]) => void;

  addSession: (s: StudySession) => Promise<void>;
  addReadingSession: (s: ReadingSession) => Promise<void>;
}

export const useSessionStore = create<SessionSlice>((set, get) => ({
  sessions: [],
  readingSessions: [],

  setSessions: (sessions) => set({ sessions }),
  setReadingSessions: (readingSessions) => set({ readingSessions }),

  async addSession(s) {
    const sessions = [s, ...get().sessions].slice(0, 500);
    await storage.sessions.setAll(sessions);
    set({ sessions });
  },

  async addReadingSession(s) {
    const readingSessions = [s, ...get().readingSessions].slice(0, 100);
    await storage.readings.setAllReadingSessions(readingSessions);
    set({ readingSessions });
  },
}));
