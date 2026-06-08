// ────────────────────────────────────────────────────────────
// Lexicon — Stats / lifecycle slice
// ────────────────────────────────────────────────────────────
//
// Owns cross-slice lifecycle actions:
//   - `hydrated`: true after `hydrate()` finishes loading from disk
//   - `hydrate()`: orchestrates loading all slices
//   - `reset()`:   clears storage + all slices
//
// Streak / lastStudyDate derivations live in `app/stats/page.tsx`
// (computed from sessions) — no need to persist them separately.

"use client";

import { create } from "zustand";
import { storage } from "../storage";
import { useWordStore } from "./useWordStore";
import { useSessionStore } from "./useSessionStore";
import { useReadingStore } from "./useReadingStore";
import { useAIConfigStore } from "./useAIConfigStore";
import { BUILTIN_WORDS } from "../vocabulary";
import { freshState } from "../srs/freshState";
import type { AIConfig, Word, WordState, StudySession, ReadingPassage, ReadingSession } from "@/types";

export const defaultAIConfig: AIConfig = {
  baseUrl: "https://api.openai.com/v1",
  apiKey: "",
  visionModel: "gpt-4o-mini",
  textModel: "gpt-4o-mini",
  ttsModel: "tts-1",
  ttsVoice: "alloy",
  enabled: false,
};

export interface StatsSlice {
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  hydrate: () => Promise<void>;
  reset: () => Promise<void>;
}

/** 防止 StrictMode 并发调用的守卫 */
let hydrating = false;

export const useStatsStore = create<StatsSlice>((set, get) => ({
  hydrated: false,
  setHydrated: (hydrated) => set({ hydrated }),

  async hydrate() {
    if (get().hydrated || hydrating) return;
    hydrating = true;

    try {
      // Pull everything from disk in parallel.
      let stored: Record<string, Word> = {};
      let states: Record<string, WordState> = {};
      let sessions: StudySession[] = [];
      let readings: ReadingPassage[] = [];
      let readingSessions: ReadingSession[] = [];
      let aiConfig: AIConfig | null = null;
      try {
        [stored, states, sessions, readings, readingSessions, aiConfig] =
          await Promise.all([
            storage.words.getAll(),
            storage.states.getAll(),
            storage.sessions.getAll(),
            storage.readings.getAll(),
            storage.readings.getAllReadingSessions(),
            storage.config.get(),
          ]);
      } catch (e) {
        console.warn("[hydrate] IndexedDB unavailable, using built-in words", e);
      }

      // Build builtin map and merge with user-saved words.
      const builtinMap: Record<string, Word> = {};
      for (const w of BUILTIN_WORDS) builtinMap[w.id] = w;

      const words: Record<string, Word> =
        Object.keys(stored).length === 0
          ? builtinMap
          : { ...builtinMap, ...stored };

      // Lazy-init missing states.
      const ensured: Record<string, WordState> = { ...states };
      let mutated = false;
      for (const id of Object.keys(words)) {
        if (!ensured[id]) {
          ensured[id] = freshState(id);
          mutated = true;
        }
      }
      try {
        if (mutated) await storage.states.setAll(ensured);
      } catch (e) {
        console.warn("[hydrate] failed to persist initial states", e);
      }

      // Distribute to each slice. Order matters: sets first, mark
      // hydrated last so consumers don't see partial state.
      useWordStore.getState().setWords(words);
      useWordStore.getState().setWordStates(ensured);
      useSessionStore.getState().setSessions(sessions);
      useSessionStore.getState().setReadingSessions(readingSessions);
      useReadingStore.getState().setReadings(readings);
      useAIConfigStore.getState().setAIConfigState(aiConfig ?? defaultAIConfig);

      set({ hydrated: true });
    } finally {
      hydrating = false;
    }
  },

  async reset() {
    await storage.resetAll();
    useWordStore.getState().setWords({});
    useWordStore.getState().setWordStates({});
    useSessionStore.getState().setSessions([]);
    useSessionStore.getState().setReadingSessions([]);
    useReadingStore.getState().setReadings([]);
    useReadingStore.getState().setQuestionSets({});
    useAIConfigStore.getState().setAIConfigState(defaultAIConfig);
    set({ hydrated: true });
  },
}));
