// SM-2 Spaced Repetition Algorithm
// Based on Piotr Wozniak's SM-2
//
// NOTE: This is a verbatim port of `lib/sm2.ts` (pre-refactor) so that the
// behavior captured by the unit tests remains bit-for-bit identical. Once
// `lib/sm2.ts` becomes a 3-line shim, this is the single source of truth.

export interface SM2Input {
  quality: number; // 0-5
  ease: number;
  interval: number;
  repetitions: number;
  lapses: number;
}

export interface SM2Output {
  ease: number;
  interval: number;
  repetitions: number;
  lapses: number;
  nextReview: number;
}

export function sm2(input: SM2Input): SM2Output {
  const { quality, ease, interval, repetitions, lapses } = input;

  let newEase = ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  newEase = Math.max(1.3, newEase);

  let newInterval: number;
  let newRepetitions: number;
  let newLapses = lapses;

  if (quality < 3) {
    // Failed - reset
    newRepetitions = 0;
    newInterval = 1;
    newLapses = lapses + 1;
  } else {
    newRepetitions = repetitions + 1;
    if (repetitions === 0) {
      newInterval = 1;
    } else if (repetitions === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(interval * newEase);
    }
  }

  const nextReview = Date.now() + newInterval * 24 * 60 * 60 * 1000;

  return {
    ease: newEase,
    interval: newInterval,
    repetitions: newRepetitions,
    lapses: newLapses,
    nextReview,
  };
}

/**
 * Derive a status tag from SM-2 progress counters.
 *
 * Two call-sites coexist in the codebase:
 *  - Pages: `getStatusFromState(reps, lapses)` — kept for backwards compat.
 *  - Storage / new code: `getStatusFromState(wordState)` — preferred.
 */
export function getStatusFromState(
  a: number | { repetitions: number; lapses: number },
  b?: number
): "new" | "learning" | "review" | "mastered" {
  let reps: number;
  let lapses: number;
  if (typeof a === "number") {
    reps = a;
    lapses = b ?? 0;
  } else {
    reps = a.repetitions;
    lapses = a.lapses;
  }
  if (reps === 0 && lapses === 0) return "new";
  if (lapses > 2) return "learning";
  if (reps >= 5 && lapses <= 1) return "mastered";
  return "review";
}
