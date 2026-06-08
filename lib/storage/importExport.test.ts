import { describe, it, expect, beforeEach } from "vitest";
import { BackupSchema, importAll } from "./importExport";
import { localforage } from "./localforage";

// In-memory localforage stub so we can run these in a node env
// without IndexedDB. We monkey-patch the methods we use.
function installMemoryBackend() {
  const store = new Map<string, unknown>();
  (localforage as unknown as { getItem: (k: string) => Promise<unknown> }).getItem =
    async (k: string) => (store.has(k) ? store.get(k) : null);
  (localforage as unknown as { setItem: (k: string, v: unknown) => Promise<unknown> }).setItem =
    async (k: string, v: unknown) => {
      store.set(k, v);
      return v;
    };
  (localforage as unknown as { removeItem: (k: string) => Promise<void> }).removeItem =
    async (k: string) => {
      store.delete(k);
    };
  (localforage as unknown as { keys: () => Promise<string[]> }).keys = async () =>
    Array.from(store.keys());
  return store;
}

describe("BackupSchema", () => {
  it("accepts a well-formed v1 backup", () => {
    const ok = BackupSchema.safeParse({
      version: 1,
      exportedAt: 1700000000000,
      words: {},
      states: {},
      sessions: [],
      readings: [],
      readingSessions: [],
      aiConfig: null,
      meta: {},
    });
    expect(ok.success).toBe(true);
  });

  it("rejects a backup with the wrong version", () => {
    const r = BackupSchema.safeParse({ version: 2, words: {} });
    expect(r.success).toBe(false);
  });

  it("rejects a backup missing the version field", () => {
    const r = BackupSchema.safeParse({ words: {} });
    expect(r.success).toBe(false);
  });

  it("rejects non-objects outright", () => {
    expect(BackupSchema.safeParse(null).success).toBe(false);
    expect(BackupSchema.safeParse(42).success).toBe(false);
    expect(BackupSchema.safeParse("hi").success).toBe(false);
    expect(BackupSchema.safeParse([]).success).toBe(false);
  });

  it("accepts backups with only some sections (partial restore)", () => {
    const r = BackupSchema.safeParse({ version: 1, words: { hello: { id: "hello", text: "hello", tier: "tier1", source: "manual", tags: [], createdAt: 1 } } });
    expect(r.success).toBe(true);
  });
});

describe("importAll — atomicity", () => {
  let store: Map<string, unknown>;
  beforeEach(() => {
    store = installMemoryBackend();
    store.set("lex.words", { existing: { id: "existing", text: "x", tier: "tier1", source: "manual", tags: [], createdAt: 1 } });
  });

  it("throws on invalid data and does NOT touch the store", async () => {
    await expect(importAll({ version: 99 })).rejects.toThrow("Invalid backup format");
    // existing key untouched
    expect(store.get("lex.words")).toEqual({
      existing: { id: "existing", text: "x", tier: "tier1", source: "manual", tags: [], createdAt: 1 },
    });
  });

  it("writes through when the payload is valid", async () => {
    await importAll({
      version: 1,
      words: { a: { id: "a", text: "a", tier: "tier1", source: "manual", tags: [], createdAt: 1 } },
    });
    const after = store.get("lex.words") as Record<string, unknown>;
    expect(after.a).toBeDefined();
  });
});
