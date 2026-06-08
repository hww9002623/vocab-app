// ────────────────────────────────────────────────────────────
// Lexicon — Word slice
// ────────────────────────────────────────────────────────────
//
// Owns:
//   - `words`:      full dictionary (builtin + user-added)
//   - `wordStates`: per-word SM-2 state, library/error-book flags
//
// All writes are mirrored to IndexedDB via the storage repos, then
// the in-memory copy is updated. Reads are in-memory only.

"use client";

import { create } from "zustand";
import type { Word, WordState } from "@/types";
import { storage } from "../storage";
import { freshState } from "../srs/freshState";
import { BUILTIN_WORDS } from "../vocabulary";

const builtinMap: Record<string, Word> = {};
for (const w of BUILTIN_WORDS) builtinMap[w.id] = w;

export interface WordSlice {
  words: Record<string, Word>;
  wordStates: Record<string, WordState>;

  setWords: (words: Record<string, Word>) => void;
  setWordStates: (states: Record<string, WordState>) => void;

  addWords: (words: Word[]) => Promise<void>;
  removeWord: (id: string) => Promise<void>;

  addWordState: (state: WordState) => Promise<void>;
  updateState: (wordId: string, patch: Partial<WordState>) => Promise<void>;
  addToLibrary: (wordIds: string[]) => Promise<void>;

  // error book
  addToErrorBook: (wordId: string) => Promise<void>;
  removeFromErrorBook: (wordId: string) => Promise<void>;
}

export const useWordStore = create<WordSlice>((set, get) => ({
  words: { ...builtinMap },
  wordStates: {},

  setWords: (words) => set({ words }),
  setWordStates: (wordStates) => set({ wordStates }),

  async addWords(newWords) {
    if (newWords.length === 0) return;
    const all = { ...get().words };
    const states = { ...get().wordStates };
    for (const w of newWords) {
      all[w.id] = w;
      if (!states[w.id]) states[w.id] = freshState(w.id);
    }
    await storage.words.setAll(all);
    await storage.states.setAll(states);
    set({ words: all, wordStates: states });
  },

  async removeWord(id) {
    const all = { ...get().words };
    const states = { ...get().wordStates };
    delete all[id];
    delete states[id];
    await storage.words.setAll(all);
    await storage.states.setAll(states);
    set({ words: all, wordStates: states });
  },

  async addWordState(state) {
    const states = { ...get().wordStates, [state.wordId]: state };
    await storage.states.setAll(states);
    set({ wordStates: states });
  },

  async updateState(wordId, patch) {
    const cur = get().wordStates[wordId];
    if (!cur) return;
    const next = { ...cur, ...patch };
    const states = { ...get().wordStates, [wordId]: next };
    await storage.states.setAll(states);
    set({ wordStates: states });
  },

  async addToLibrary(wordIds) {
    const states = { ...get().wordStates };
    for (const id of wordIds) {
      if (states[id]) states[id] = { ...states[id], addedToLibrary: true };
    }
    await storage.states.setAll(states);
    set({ wordStates: states });
  },

  async addToErrorBook(wordId) {
    await get().updateState(wordId, { inErrorBook: true });
  },

  async removeFromErrorBook(wordId) {
    await get().updateState(wordId, { inErrorBook: false });
  },
}));
