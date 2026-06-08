// ────────────────────────────────────────────────────────────
// Lexicon — Reading slice
// ────────────────────────────────────────────────────────────
//
// Owns:
//   - `readings`:      list of AI-generated passages
//   - `questionSets`:  per-passage question set cache (currently
//                      unused by pages but kept for completeness)
//   - `preferredDifficulty`: user's last-selected reading difficulty

"use client";

import { create } from "zustand";
import type { ReadingPassage, QuestionSet, ReadingDifficulty } from "@/types";
import { storage } from "../storage";

export interface ReadingSlice {
  readings: ReadingPassage[];
  questionSets: Record<string, QuestionSet>;
  preferredDifficulty: ReadingDifficulty;

  setReadings: (readings: ReadingPassage[]) => void;
  setQuestionSets: (qs: Record<string, QuestionSet>) => void;
  setPreferredDifficulty: (d: ReadingDifficulty) => void;

  addReading: (r: ReadingPassage) => Promise<void>;
  saveQuestionSet: (passageId: string, qs: QuestionSet) => Promise<void>;
}

export const useReadingStore = create<ReadingSlice>((set, get) => ({
  readings: [],
  questionSets: {},
  preferredDifficulty: "medium",

  setReadings: (readings) => set({ readings }),
  setQuestionSets: (questionSets) => set({ questionSets }),
  setPreferredDifficulty: (preferredDifficulty) => set({ preferredDifficulty }),

  async addReading(r) {
    const readings = [r, ...get().readings].slice(0, 100);
    await storage.readings.setAll(readings);
    set({ readings });
  },

  async saveQuestionSet(passageId, qs) {
    await storage.readings.saveQuestionSet(passageId, qs);
    set({ questionSets: { ...get().questionSets, [passageId]: qs } });
  },
}));
