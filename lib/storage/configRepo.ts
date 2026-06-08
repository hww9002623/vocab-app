// ────────────────────────────────────────────────────────────
// Lexicon — AI config repository
// ────────────────────────────────────────────────────────────
//
// NOTE: `AIConfig.apiKey` is being phased out (subagent #3 will
// route AI through a server-side proxy). The repository keeps the
// field on disk for backwards compat — callers may pass an empty
// or undefined apiKey.

import type { AIConfig } from "@/types";
import { localforage } from "./localforage";
import { KEYS } from "./keys";

export async function get(): Promise<AIConfig | null> {
  return (await localforage.getItem<AIConfig>(KEYS.aiConfig)) ?? null;
}

export async function set(config: AIConfig): Promise<void> {
  await localforage.setItem(KEYS.aiConfig, config);
}
