// ────────────────────────────────────────────────────────────
// Lexicon — AI config slice
// ────────────────────────────────────────────────────────────
//
// NOTE: `AIConfig.apiKey` is being phased out — subagent #3 will
// route AI through a server-side proxy and drop the field. This
// slice currently mirrors whatever the legacy config held, but
// reads treat `apiKey` as opaque (callers branch on truthiness).

"use client";

import { create } from "zustand";
import type { AIConfig } from "@/types";
import { storage } from "../storage";

export interface AIConfigSlice {
  aiConfig: AIConfig | null;
  setAIConfigState: (cfg: AIConfig | null) => void;
  setAIConfig: (cfg: AIConfig) => Promise<void>;
}

export const useAIConfigStore = create<AIConfigSlice>((set) => ({
  aiConfig: null,
  setAIConfigState: (aiConfig) => set({ aiConfig }),
  async setAIConfig(cfg) {
    await storage.config.set(cfg);
    set({ aiConfig: cfg });
  },
}));
