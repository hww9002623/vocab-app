// ────────────────────────────────────────────────────────────
// Lexicon — Export / Import / Reset
// ────────────────────────────────────────────────────────────
//
// Backup format is versioned (currently `version: 1`). The import
// path uses a Zod schema to reject malformed JSON BEFORE any write
// happens, so a botched restore can never half-pollute the store.

import { z } from "zod";
import { localforage } from "./localforage";
import * as words from "./wordRepo";
import * as states from "./stateRepo";
import * as sessions from "./sessionRepo";
import * as config from "./configRepo";
import * as readings from "./readingRepo";
import { KEYS, questionSetKey, TABLE_KEYS } from "./keys";

// ── Zod schemas ────────────────────────────────────────────

// We accept loose shapes here — a backup is allowed to have *some*
// fields and skip others. The schema below is intentionally
// permissive about inner records; the contract is that the top-level
// must look like a `version: 1` envelope.

const WordStateSchema = z
  .object({
    wordId: z.string(),
    status: z.string(),
    ease: z.number(),
    interval: z.number(),
    repetitions: z.number(),
    lapses: z.number(),
    nextReview: z.number(),
    lastReviewed: z.number().optional(),
    history: z.array(z.unknown()).optional(),
    addedToLibrary: z.boolean().optional(),
    inErrorBook: z.boolean().optional(),
  })
  .passthrough();

const WordSchema = z
  .object({
    id: z.string(),
    text: z.string(),
    tier: z.string(),
    source: z.string(),
    tags: z.array(z.string()),
    createdAt: z.number(),
  })
  .passthrough();

const StudySessionSchema = z
  .object({
    id: z.string(),
    startedAt: z.number(),
    mode: z.string(),
    wordsStudied: z.number(),
    correct: z.number(),
    duration: z.number(),
  })
  .passthrough();

const ReadingPassageSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    content: z.string(),
    createdAt: z.number(),
  })
  .passthrough();

const ReadingSessionSchema = z
  .object({
    id: z.string(),
    passageId: z.string(),
    startedAt: z.number(),
  })
  .passthrough();

const AIConfigSchema = z
  .object({
    baseUrl: z.string(),
    enabled: z.boolean(),
  })
  .passthrough();

export const BackupSchema = z
  .object({
    version: z.literal(1),
    exportedAt: z.number().optional(),
    words: z.record(z.string(), WordSchema).optional(),
    states: z.record(z.string(), WordStateSchema).optional(),
    sessions: z.array(StudySessionSchema).optional(),
    readings: z.array(ReadingPassageSchema).optional(),
    readingSessions: z.array(ReadingSessionSchema).optional(),
    aiConfig: AIConfigSchema.nullable().optional(),
    meta: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export type Backup = z.infer<typeof BackupSchema>;

// ── Export ─────────────────────────────────────────────────

export interface ExportResult {
  version: 1;
  exportedAt: number;
  words?: Record<string, unknown>;
  states?: Record<string, unknown>;
  sessions?: unknown[];
  readings?: unknown[];
  readingSessions?: unknown[];
  aiConfig: unknown | null;
  meta?: Record<string, unknown>;
}

export async function exportAll(): Promise<ExportResult> {
  const [
    w,
    s,
    ss,
    r,
    rs,
    ai,
    meta,
  ] = await Promise.all([
    words.getAll(),
    states.getAll(),
    sessions.getAll(),
    readings.getAll(),
    readings.getAllReadingSessions(),
    config.get(),
    localforage.getItem<Record<string, unknown>>(KEYS.meta),
  ]);

  return {
    version: 1,
    exportedAt: Date.now(),
    words: w,
    states: s,
    sessions: ss,
    readings: r,
    readingSessions: rs,
    // Strip the apiKey from the exported blob so backups are share-safe.
    aiConfig: ai ? { ...ai, apiKey: "" } : null,
    meta: meta ?? undefined,
  };
}

// ── Import ─────────────────────────────────────────────────

/**
 * Validate and apply a backup. Throws `Error("Invalid backup format")`
 * if the payload does not pass the Zod schema; in that case the
 * IndexedDB is left untouched.
 */
export async function importAll(data: unknown): Promise<void> {
  const parsed = BackupSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error("Invalid backup format");
  }

  // Defer to repo functions so the read-modify-write logic stays in
  // one place per data shape.
  if (parsed.data.words) {
    await words.setAll(parsed.data.words as never);
  }
  if (parsed.data.states) {
    await states.setAll(parsed.data.states as never);
  }
  if (parsed.data.sessions) {
    await sessions.setAll(parsed.data.sessions as never);
  }
  if (parsed.data.readings) {
    await readings.setAll(parsed.data.readings as never);
  }
  if (parsed.data.readingSessions) {
    await readings.setAllReadingSessions(parsed.data.readingSessions as never);
  }
  if (parsed.data.aiConfig) {
    await config.set(parsed.data.aiConfig as never);
  }
  if (parsed.data.meta) {
    await localforage.setItem(KEYS.meta, parsed.data.meta);
  }
}

// ── Migrate ────────────────────────────────────────────────

/**
 * Normalize older shapes onto the current `version: 1` envelope.
 * Currently a no-op (we only have v1), but the hook exists so a
 * future v2 loader can plug in without breaking the public API.
 */
export function migrate(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const r = raw as Record<string, unknown>;
  if (r.version === undefined) r.version = 1;
  return r;
}

// ── Reset ──────────────────────────────────────────────────

/**
 * Wipe every key the app owns. Bounded to our own keyspace so we
 * don't `localforage.clear()` other apps sharing the same origin
 * (relevant in dev with multiple localforage instances).
 */
export async function resetAll(): Promise<void> {
  await Promise.all(TABLE_KEYS.map((k) => localforage.removeItem(k)));
  // Question sets live under their own prefix; we don't enumerate
  // them, so we rely on `localforage.clear()` for those — but
  // scoped to the same store by re-running keys().
  const keys = await localforage.keys();
  const questionKeys = keys.filter((k) => k.startsWith(KEYS.questionSetsPrefix));
  await Promise.all(questionKeys.map((k) => localforage.removeItem(k)));
}

// `questionSetKey` is re-exported here for tests / advanced callers
// that need to peek at raw question-set storage.
export { questionSetKey };
