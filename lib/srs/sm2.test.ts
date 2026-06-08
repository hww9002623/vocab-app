import { describe, it, expect } from "vitest";
import { sm2, getStatusFromState, type SM2Input } from "./sm2";

const DAY = 24 * 60 * 60 * 1000;

// Pin time so `nextReview` math is deterministic.
const NOW = 1_700_000_000_000;
const originalNow = Date.now;
function withFrozenNow<T>(fn: () => T): T {
  Date.now = () => NOW;
  try {
    return fn();
  } finally {
    Date.now = originalNow;
  }
}

function base(overrides: Partial<SM2Input> = {}): SM2Input {
  return {
    quality: 5,
    ease: 2.5,
    interval: 0,
    repetitions: 0,
    lapses: 0,
    ...overrides,
  };
}

describe("sm2 — quality < 3 path (lapse)", () => {
  it("quality 0 resets repetitions to 0, increments lapses, interval=1", () => {
    withFrozenNow(() => {
      const out = sm2(base({ quality: 0, repetitions: 4, lapses: 1, ease: 2.5 }));
      expect(out.repetitions).toBe(0);
      expect(out.lapses).toBe(2);
      expect(out.interval).toBe(1);
      // From ease=2.5, a single quality=0 lands on 1.7 (no clamp yet)
      expect(out.ease).toBeCloseTo(1.7, 10);
    });
  });

  it("quality 1 still trips the lapse branch", () => {
    const out = sm2(base({ quality: 1, repetitions: 3, lapses: 0 }));
    expect(out.repetitions).toBe(0);
    expect(out.lapses).toBe(1);
    expect(out.interval).toBe(1);
  });

  it("quality 2 also lapses (boundary)", () => {
    const out = sm2(base({ quality: 2, repetitions: 3, lapses: 0 }));
    expect(out.repetitions).toBe(0);
    expect(out.lapses).toBe(1);
    expect(out.interval).toBe(1);
  });
});

describe("sm2 — quality >= 3 path (success)", () => {
  it("first-ever correct (reps=0) → interval=1, reps=1, lapses unchanged", () => {
    const out = sm2(base({ quality: 3, repetitions: 0, lapses: 0 }));
    expect(out.repetitions).toBe(1);
    expect(out.interval).toBe(1);
    expect(out.lapses).toBe(0);
  });

  it("second consecutive correct (reps=1) → interval=6", () => {
    const out = sm2(base({ quality: 4, repetitions: 1, interval: 1, lapses: 0 }));
    expect(out.repetitions).toBe(2);
    expect(out.interval).toBe(6);
  });

  it("third+ correct (reps>=2) → interval = round(prev.interval * newEase)", () => {
    // reps=2, prev.interval=6, quality=5
    // newEase = 2.5 + (0.1 - 0) = 2.6
    const out = sm2(base({ quality: 5, repetitions: 2, interval: 6 }));
    expect(out.repetitions).toBe(3);
    expect(out.ease).toBeCloseTo(2.6, 10);
    expect(out.interval).toBe(Math.round(6 * 2.6)); // 16
  });

  it("quality 3 (boundary) is treated as success", () => {
    const out = sm2(base({ quality: 3, repetitions: 2, interval: 6 }));
    expect(out.repetitions).toBe(3);
    expect(out.lapses).toBe(0);
  });
});

describe("sm2 — ease factor floor", () => {
  it("never drops below 1.3 even with repeated quality=0", () => {
    let state = base({ quality: 0 });
    for (let i = 0; i < 5; i++) {
      state = { ...sm2(state), quality: 0 };
      expect(state.ease).toBeGreaterThanOrEqual(1.3);
    }
    // After 2 consecutive quality=0 reviews we hit the floor
    expect(state.ease).toBe(1.3);
  });
});

describe("sm2 — interval growth curve", () => {
  it("four consecutive quality=5 reviews follow 1, 6, 17, 49 (this impl uses updated ease)", () => {
    // Starting: ease=2.5, reps=0
    // t1 (q=5): reps=1, ease=2.6, interval=1
    // t2 (q=5): reps=2, ease=2.7, interval=6  (reps was 1)
    // t3 (q=5): reps=3, ease=2.8, interval=round(6 * 2.8) = 17  (this impl multiplies by updated ease)
    // t4 (q=5): reps=4, ease=2.9, interval=round(17 * 2.9) = 49
    const step1 = sm2(base({ quality: 5 }));
    expect(step1.interval).toBe(1);
    expect(step1.ease).toBeCloseTo(2.6, 10);

    const step2 = sm2({ ...step1, quality: 5 });
    expect(step2.interval).toBe(6);
    expect(step2.ease).toBeCloseTo(2.7, 10);

    const step3 = sm2({ ...step2, quality: 5 });
    expect(step3.ease).toBeCloseTo(2.8, 10);
    expect(step3.interval).toBe(Math.round(6 * 2.8)); // 17

    const step4 = sm2({ ...step3, quality: 5 });
    expect(step4.ease).toBeCloseTo(2.9, 10);
    expect(step4.interval).toBe(Math.round(17 * 2.9)); // 49
  });

  it("a lapse mid-streak resets reps to 0 but preserves ease history", () => {
    const s1 = sm2(base({ quality: 5 }));
    const s2 = sm2({ ...s1, quality: 5 });
    const s3 = sm2({ ...s2, quality: 5 }); // ease 2.8, interval 17
    const failed = sm2({ ...s3, quality: 1 });
    expect(failed.repetitions).toBe(0);
    expect(failed.lapses).toBe(1);
    expect(failed.interval).toBe(1);
    // ease took a hit but did not yet clamp
    expect(failed.ease).toBeLessThan(2.8);
  });
});

describe("sm2 — nextReview", () => {
  it("nextReview = NOW + interval days in milliseconds", () => {
    withFrozenNow(() => {
      const out = sm2(base({ quality: 4, repetitions: 0 }));
      expect(out.nextReview).toBe(NOW + 1 * DAY);
    });
  });

  it("uses real Date.now at call time, not a captured value", () => {
    const t0 = Date.now();
    const out = sm2(base({ quality: 5, repetitions: 1, interval: 1 }));
    // interval should be 6 days from `t0` (not from any earlier frozen time)
    expect(out.nextReview - t0).toBe(6 * DAY);
  });
});

describe("getStatusFromState", () => {
  it("returns 'new' when both reps and lapses are 0", () => {
    expect(getStatusFromState(0, 0)).toBe("new");
  });

  it("returns 'mastered' once reps>=5 and lapses<=1", () => {
    expect(getStatusFromState(5, 0)).toBe("mastered");
    expect(getStatusFromState(5, 1)).toBe("mastered");
    expect(getStatusFromState(6, 1)).toBe("mastered");
  });

  it("returns 'learning' when lapses>2 (regardless of reps)", () => {
    expect(getStatusFromState(0, 3)).toBe("learning");
    expect(getStatusFromState(10, 3)).toBe("learning");
  });

  it("returns 'review' for the middle band", () => {
    expect(getStatusFromState(1, 0)).toBe("review");
    expect(getStatusFromState(2, 1)).toBe("review");
    expect(getStatusFromState(4, 2)).toBe("review");
  });

  it("mastered gate: reps>=5 BUT lapses>=2 falls back to 'review'", () => {
    expect(getStatusFromState(5, 2)).toBe("review");
  });

  it("accepts a WordState-shaped object (single-arg overload)", () => {
    expect(getStatusFromState({ repetitions: 0, lapses: 0 })).toBe("new");
    expect(getStatusFromState({ repetitions: 5, lapses: 0 })).toBe("mastered");
    expect(getStatusFromState({ repetitions: 0, lapses: 3 })).toBe("learning");
  });
});

describe("sm2 — defensive behaviors", () => {
  it("does not mutate the input", () => {
    const input: SM2Input = { quality: 5, ease: 2.5, interval: 0, repetitions: 0, lapses: 0 };
    const snapshot = { ...input };
    sm2(input);
    expect(input).toEqual(snapshot);
  });
});
