import { describe, it, expect } from "vitest";
import {
  BUILTIN_WORDS,
  WORD_COUNT,
  getWordsByTier,
  searchWords,
  tier1,
  tier2,
  tier3,
} from "./index";

describe("vocabulary — counts", () => {
  it("ships 1974 words (高考大纲词汇表)", () => {
    expect(BUILTIN_WORDS.length).toBe(1974);
    expect(WORD_COUNT).toBe(1974);
    expect(tier1.length).toBe(1974);
    expect(tier2.length).toBe(0);
    expect(tier3.length).toBe(0);
  });

  it("every word has a normalized id (lowercase letters only)", () => {
    for (const w of BUILTIN_WORDS) {
      expect(w.id).toMatch(/^[a-z]+$/);
      expect(w.text.toLowerCase().replace(/[^a-z]/g, "")).toBe(w.id);
    }
  });

  it("ids are unique", () => {
    const ids = new Set(BUILTIN_WORDS.map((w) => w.id));
    expect(ids.size).toBe(BUILTIN_WORDS.length);
  });

  it("each tier helper returns the same array as the explicit exports", () => {
    expect(getWordsByTier("tier1")).toBe(tier1);
    expect(getWordsByTier("tier2")).toBe(tier2);
    expect(getWordsByTier("tier3")).toBe(tier3);
  });

  it("getWordsByTier('custom') returns empty (no builtin custom words)", () => {
    expect(getWordsByTier("custom")).toEqual([]);
  });
});

describe("searchWords", () => {
  it("is case-insensitive on text", () => {
    const r1 = searchWords("ABLE");
    const r2 = searchWords("able");
    expect(r1.length).toBe(r2.length);
    expect(r1[0].text.toLowerCase()).toBe("able");
  });

  it("matches definitions as well (Chinese text)", () => {
    const r = searchWords("能力");
    expect(r.length).toBeGreaterThan(0);
    expect(r[0].definition).toContain("能力");
  });

  it("returns the full pool when query is empty", () => {
    expect(searchWords("").length).toBe(BUILTIN_WORDS.length);
    expect(searchWords("   ").length).toBe(BUILTIN_WORDS.length);
  });

  it("restricts the search when a pool is provided", () => {
    const pool = [tier1[0], tier1[1], tier1[2]];
    const r = searchWords("a", pool);
    expect(r.every((w) => pool.includes(w))).toBe(true);
  });
});
