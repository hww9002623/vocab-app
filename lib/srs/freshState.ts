// ────────────────────────────────────────────────────────────
// Lexicon — `freshState(wordId)` helper
// ────────────────────────────────────────────────────────────
//
// Moved here from `lib/store.ts` so the word-slice can import it
// without circular references. Kept as a plain function so the
// existing `import { freshState } from "@/lib/store"` in
// `app/study/page.tsx` keeps working.

import type { WordState } from "@/types";

export function freshState(wordId: string): WordState {
  return {
    wordId,
    status: "new",
    ease: 2.5,
    interval: 0,
    repetitions: 0,
    lapses: 0,
    nextReview: Date.now(),
    history: [],
    addedToLibrary: false,
    inErrorBook: false,
  };
}
