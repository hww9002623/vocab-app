// ────────────────────────────────────────────────────────────
// Lexicon — Vocabulary helpers
// ────────────────────────────────────────────────────────────
//
// The `w()` factory builds a `Word` record with a normalized id
// (lowercase, letters only) and tags. Used by the three tier
// files (`tier1.ts`, `tier2.ts`, `tier3.ts`).

import type { Word, WordTier } from "@/types";

export function w(
  text: string,
  phonetic: string,
  pos: string[],
  definition: string,
  example: string,
  exampleCn: string,
  tier: WordTier,
  tags: (WordTier | "高频")[] = [],
  idOverride?: string,
): Word {
  return {
    id: idOverride ?? text.toLowerCase().replace(/[^a-z]/g, ""),
    text,
    phonetic,
    pos,
    definition,
    example,
    exampleCn,
    tier,
    source: "builtin",
    tags: [tier, ...tags],
    createdAt: Date.now(),
  };
}
