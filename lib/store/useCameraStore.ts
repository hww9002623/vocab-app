// ────────────────────────────────────────────────────────────
// Lexicon — Camera session slice
// ────────────────────────────────────────────────────────────
//
// Persists camera page state across navigation so that in-flight
// AI requests and their results survive route changes.

"use client";

import { create } from "zustand";
import type { ExtractedWord, Word, WordListMeta } from "@/types";
import { extractWordsFromImage } from "../ai";
import type { AIConfig } from "@/types";
import { useWordStore } from "./useWordStore";
import { useWordListStore } from "./useWordListStore";

export type CameraMode = "camera" | "upload" | "paste";

interface CameraSlice {
  mode: CameraMode;
  preview: string | null;
  extracted: ExtractedWord[];
  loading: boolean;
  error: string | null;

  // Internal — current request's AbortController
  _abortController: AbortController | null;

  setMode: (mode: CameraMode) => void;
  handleImage: (base64: string, dataUrl: string, aiConfig: AIConfig) => Promise<void>;
  confirm: () => Promise<number>;
  studyNow: () => Promise<number>;
  clear: () => void;
}

function normalizeId(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

export const useCameraStore = create<CameraSlice>((set, get) => ({
  mode: "camera",
  preview: null,
  extracted: [],
  loading: false,
  error: null,
  _abortController: null,

  setMode: (mode) => set({ mode }),

  async handleImage(base64, dataUrl, aiConfig) {
    // Abort any in-flight request
    const existing = get()._abortController;
    if (existing) existing.abort();

    const ac = new AbortController();
    set({ preview: dataUrl, loading: true, error: null, _abortController: ac });

    try {
      const result = await extractWordsFromImage(base64, aiConfig, ac.signal);
      // Only update if this request wasn't aborted
      if (!ac.signal.aborted) {
        set({ extracted: result, loading: false, _abortController: null });
      }
    } catch (err) {
      if (!ac.signal.aborted) {
        const errorMsg = err instanceof Error ? err.message : "识别失败";
        set({ error: errorMsg, loading: false, _abortController: null });
      }
    }
  },

  async confirm() {
    const { extracted } = get();
    const now = Date.now();
    const listId = `list_${now}`;
    const date = new Date(now);
    const label = `拍照识别 ${date.getMonth() + 1}/${date.getDate()}`;

    const newWords: Word[] = extracted.map((e) => ({
      id: normalizeId(e.word),
      text: e.word,
      phonetic: e.phonetic,
      pos: e.pos ? [e.pos] : [],
      definition: e.definition,
      tier: "custom" as const,
      tags: ["custom" as const],
      source: "ai-extracted" as const,
      createdAt: now,
      listId,
    }));

    const meta: WordListMeta = { id: listId, name: label, createdAt: now };
    await useWordStore.getState().addWords(newWords);
    await useWordListStore.getState().addList(meta);
    set({ extracted: [], preview: null });
    return newWords.length;
  },

  async studyNow() {
    const count = await get().confirm();
    return count;
  },

  clear() {
    const { _abortController } = get();
    if (_abortController) _abortController.abort();
    set({ extracted: [], preview: null, loading: false, error: null, _abortController: null });
  },
}));
