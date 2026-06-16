// ────────────────────────────────────────────────────────────
// Lexicon — Word List slice
// ────────────────────────────────────────────────────────────
//
// Owns `wordLists`: metadata for user-created word lists
// (one per camera/paste extraction session).

"use client";

import { create } from "zustand";
import type { WordListMeta } from "@/types";
import { storage } from "../storage";

export interface WordListSlice {
  wordLists: Record<string, WordListMeta>;

  setWordLists: (lists: Record<string, WordListMeta>) => void;
  addList: (list: WordListMeta) => Promise<void>;
  removeList: (id: string) => Promise<void>;
}

export const useWordListStore = create<WordListSlice>((set, get) => ({
  wordLists: {},

  setWordLists: (wordLists) => set({ wordLists }),

  async addList(list) {
    const all = { ...get().wordLists, [list.id]: list };
    await storage.wordLists.add(list);
    set({ wordLists: all });
  },

  async removeList(id) {
    const all = { ...get().wordLists };
    delete all[id];
    await storage.wordLists.remove(id);
    set({ wordLists: all });
  },
}));
