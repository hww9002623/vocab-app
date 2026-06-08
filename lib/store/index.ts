// ────────────────────────────────────────────────────────────
// Lexicon — Composed `useLexicon()` hook
// ────────────────────────────────────────────────────────────
//
// External API stays 100% identical to the pre-refactor single
// Zustand store. Internally, state and actions are split across
// five slices (`useWordStore`, `useSessionStore`, etc.) and this
// hook stitches them into a single object on every render.
//
// Pages still call:
//     const { hydrate, words, states, addToLibrary } = useLexicon();
//
// and need zero changes. Re-render frequency is the same as before
// (a state change in any slice still re-renders the consumer).

"use client";

import { useMemo } from "react";
import { useWordStore } from "./useWordStore";
import { useSessionStore } from "./useSessionStore";
import { useReadingStore } from "./useReadingStore";
import { useAIConfigStore } from "./useAIConfigStore";
import { useStatsStore } from "./useStatsStore";
import { freshState } from "../srs/freshState";

export { freshState };

// Re-export individual slices for advanced callers (tests,
// future per-slice selectors). Pages should keep using
// `useLexicon()`.
export { useWordStore, useSessionStore, useReadingStore, useAIConfigStore, useStatsStore };

export interface LexiconView {
  // state
  words: ReturnType<typeof useWordStore.getState>["words"];
  states: ReturnType<typeof useWordStore.getState>["wordStates"];
  sessions: ReturnType<typeof useSessionStore.getState>["sessions"];
  readings: ReturnType<typeof useReadingStore.getState>["readings"];
  readingSessions: ReturnType<typeof useSessionStore.getState>["readingSessions"];
  aiConfig: ReturnType<typeof useAIConfigStore.getState>["aiConfig"];
  hydrated: boolean;

  // word actions
  addWords: ReturnType<typeof useWordStore.getState>["addWords"];
  addWordState: ReturnType<typeof useWordStore.getState>["addWordState"];
  updateState: ReturnType<typeof useWordStore.getState>["updateState"];
  addToLibrary: ReturnType<typeof useWordStore.getState>["addToLibrary"];
  removeWord: ReturnType<typeof useWordStore.getState>["removeWord"];

  // error book
  addToErrorBook: ReturnType<typeof useWordStore.getState>["addToErrorBook"];
  removeFromErrorBook: ReturnType<typeof useWordStore.getState>["removeFromErrorBook"];

  // session / reading actions
  addSession: ReturnType<typeof useSessionStore.getState>["addSession"];
  addReading: ReturnType<typeof useReadingStore.getState>["addReading"];
  addReadingSession: ReturnType<typeof useSessionStore.getState>["addReadingSession"];

  // ai config
  setAIConfig: ReturnType<typeof useAIConfigStore.getState>["setAIConfig"];

  // lifecycle
  hydrate: ReturnType<typeof useStatsStore.getState>["hydrate"];
  reset: ReturnType<typeof useStatsStore.getState>["reset"];
}

export function useLexicon(): LexiconView {
  // Subscribe to every state field. Mirrors the pre-refactor
  // behavior: any state change re-renders the consumer.
  const words = useWordStore((s) => s.words);
  const wordStates = useWordStore((s) => s.wordStates);
  const sessions = useSessionStore((s) => s.sessions);
  const readingSessions = useSessionStore((s) => s.readingSessions);
  const readings = useReadingStore((s) => s.readings);
  const aiConfig = useAIConfigStore((s) => s.aiConfig);
  const hydrated = useStatsStore((s) => s.hydrated);

  // Actions live in the store object; pulling them from getState()
  // outside the selector keeps them out of the dependency list and
  // gives consumers stable references (Zustand actions never
  // change identity after store init).
  return useMemo<LexiconView>(
    () => ({
      words,
      states: wordStates,
      sessions,
      readings,
      readingSessions,
      aiConfig,
      hydrated,

      addWords: useWordStore.getState().addWords,
      addWordState: useWordStore.getState().addWordState,
      updateState: useWordStore.getState().updateState,
      addToLibrary: useWordStore.getState().addToLibrary,
      removeWord: useWordStore.getState().removeWord,
      addToErrorBook: useWordStore.getState().addToErrorBook,
      removeFromErrorBook: useWordStore.getState().removeFromErrorBook,

      addSession: useSessionStore.getState().addSession,
      addReading: useReadingStore.getState().addReading,
      addReadingSession: useSessionStore.getState().addReadingSession,

      setAIConfig: useAIConfigStore.getState().setAIConfig,

      hydrate: useStatsStore.getState().hydrate,
      reset: useStatsStore.getState().reset,
    }),
    [words, wordStates, sessions, readings, readingSessions, aiConfig, hydrated]
  );
}
