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
import { useCameraStore } from "./useCameraStore";
import { useWordListStore } from "./useWordListStore";
import { freshState } from "../srs/freshState";

export { freshState };

// Re-export individual slices for advanced callers (tests,
// future per-slice selectors). Pages should keep using
// `useLexicon()`.
export { useWordStore, useSessionStore, useReadingStore, useAIConfigStore, useStatsStore, useCameraStore, useWordListStore };

export interface LexiconView {
  // state
  words: ReturnType<typeof useWordStore.getState>["words"];
  states: ReturnType<typeof useWordStore.getState>["wordStates"];
  sessions: ReturnType<typeof useSessionStore.getState>["sessions"];
  readings: ReturnType<typeof useReadingStore.getState>["readings"];
  readingSessions: ReturnType<typeof useSessionStore.getState>["readingSessions"];
  aiConfig: ReturnType<typeof useAIConfigStore.getState>["aiConfig"];
  wordLists: ReturnType<typeof useWordListStore.getState>["wordLists"];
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

  // word list actions
  addWordList: ReturnType<typeof useWordListStore.getState>["addList"];
  removeWordList: ReturnType<typeof useWordListStore.getState>["removeList"];

  // lifecycle
  hydrate: ReturnType<typeof useStatsStore.getState>["hydrate"];
  reset: ReturnType<typeof useStatsStore.getState>["reset"];
}

/**
 * useLexicon — 向后兼容的组合 hook。
 *
 * ⚠️ 性能警告：这个 hook 订阅所有 store slice，任何状态变化都会
 * 导致消费组件重渲染。新代码应该直接使用单个 store slice：
 *
 * ```typescript
 * // 推荐：按需订阅
 * const words = useWordStore((s) => s.words);
 * const states = useWordStore((s) => s.wordStates);
 * const updateState = useWordStore((s) => s.updateState);
 * ```
 *
 * @deprecated 使用单个 store slice 替代
 */
export function useLexicon(): LexiconView {
  // Subscribe to every state field. Mirrors the pre-refactor
  // behavior: any state change re-renders the consumer.
  const words = useWordStore((s) => s.words);
  const wordStates = useWordStore((s) => s.wordStates);
  const sessions = useSessionStore((s) => s.sessions);
  const readingSessions = useSessionStore((s) => s.readingSessions);
  const readings = useReadingStore((s) => s.readings);
  const aiConfig = useAIConfigStore((s) => s.aiConfig);
  const wordLists = useWordListStore((s) => s.wordLists);
  const hydrated = useStatsStore((s) => s.hydrated);

  // Actions are stable references from getState() — they never change
  // identity, so they don't need to be in the dependency array.
  // However, we still memoize the entire object to maintain referential
  // stability for consumers that destructure the return value.
  return useMemo<LexiconView>(
    () => ({
      words,
      states: wordStates,
      sessions,
      readings,
      readingSessions,
      aiConfig,
      wordLists,
      hydrated,

      // Actions from getState() are stable — Zustand never recreates them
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

      addWordList: useWordListStore.getState().addList,
      removeWordList: useWordListStore.getState().removeList,

      hydrate: useStatsStore.getState().hydrate,
      reset: useStatsStore.getState().reset,
    }),
    [words, wordStates, sessions, readings, readingSessions, aiConfig, wordLists, hydrated]
  );
}
