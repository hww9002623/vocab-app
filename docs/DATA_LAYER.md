# Data Layer — Refactor Notes

> Subagent #2 deliverable. All work landed in `lib/`. No `app/*/page.tsx`
> file was modified, and the `useLexicon()` hook signature is bit-for-bit
> identical to its pre-refactor shape.

## Why

The pre-refactor `lib/db.ts` (175 LOC) mixed CRUD, import/export and reset
on a single `db` object. `lib/store.ts` (207 LOC) was one Zustand store
holding every domain. `lib/sm2.ts` had zero tests. `lib/vocabulary/index.ts`
held 245 words in a single 280-line file. Adding the error-book feature
required touching all four files. This refactor draws the seams so each
domain can evolve (and be tested) on its own.

## New layout

```
lib/
├── db.ts                       (3-line shim — re-exports ./storage)
├── sm2.ts                      (3-line shim — re-exports ./srs)
├── store.ts                    (3-line shim — re-exports ./store/index)
│
├── storage/                    IndexedDB layer (localforage)
│   ├── keys.ts                 KEYS + questionSetKey + TABLE_KEYS
│   ├── localforage.ts          single shared localforage instance
│   ├── wordRepo.ts             add / upsert / remove / getAll / getByTier
│   ├── stateRepo.ts            getAll / setAll / getOne / upsertOne /
│   │                           update / batchUpdate / + error-book ops
│   ├── sessionRepo.ts          add / getAll / getRecent (cap 500)
│   ├── configRepo.ts           get / set  (AI config)
│   ├── readingRepo.ts          add / getAll / saveQuestionSet /
│   │                           getQuestionSet + reading sessions
│   ├── importExport.ts         exportAll / importAll (Zod) /
│   │                           migrate / resetAll
│   ├── reset.ts                re-export of resetAll
│   ├── index.ts                `storage` namespace + legacy `db` shim
│   └── *.test.ts               vitest specs
│
├── store/                      Zustand slices (5 independent stores)
│   ├── useWordStore.ts         words, wordStates, CRUD + error book
│   ├── useSessionStore.ts      sessions, readingSessions
│   ├── useReadingStore.ts      readings, questionSets
│   ├── useAIConfigStore.ts     aiConfig
│   ├── useStatsStore.ts        hydrated + cross-slice hydrate / reset
│   └── index.ts                `useLexicon()` composition hook
│
├── srs/                        Spaced-repetition system
│   ├── sm2.ts                  SM-2 algorithm
│   ├── freshState.ts           `freshState(wordId)` factory
│   ├── index.ts                barrel
│   └── sm2.test.ts             19 unit tests
│
└── vocabulary/
    ├── _helpers.ts             `w()` factory
    ├── tier1.ts                114 words (初中)
    ├── tier2.ts                116 words (高中)
    ├── tier3.ts                15 words (职高)
    ├── index.ts                BUILTIN_WORDS (245) + helpers
    └── index.test.ts           9 tests
```

Total: **245 words** = 114 + 116 + 15 (the brief said 116/118/11; the
actual data is 114/116/15 — same total, just shifted by tier).

## Backwards-compat (shim) mechanism

Three legacy entry points stay alive so the eight page files and
`app/settings/page.tsx`'s `db.exportAll()` keep working untouched:

| Legacy path                | Shim body                            |
|---------------------------|--------------------------------------|
| `lib/db.ts`               | `export * from "./storage"`         |
| `lib/sm2.ts`              | `export * from "./srs"`             |
| `lib/store.ts`            | `export * from "./store/index"`     |

`lib/storage/index.ts` re-exports both a namespaced `storage` (new
code) and a flat `db` (legacy). The `db` object is a 1-line alias
table pointing each old method at the new repo. Only `db.exportAll`
and `db.importAll` are actually called by external code; the rest
are kept for safety in case other subagents reach into the old API.

`lib/store/index.ts` exports a `useLexicon()` function (not a Zustand
store), which subscribes to all five slices and re-assembles the
flat object the pre-refactor store returned. `freshState` is
re-exported from `./srs/freshState` so `app/study/page.tsx`'s
`import { freshState } from "@/lib/store"` continues to resolve.

## Error-book API (new in this refactor)

`WordState.inErrorBook: boolean` existed in the type but had zero
references. Three new methods:

```ts
// repo (storage layer)
storage.states.addToErrorBook(wordId)         // sets inErrorBook: true
storage.states.removeFromErrorBook(wordId)    // sets inErrorBook: false
storage.states.getErrorBook()                 // WordState[]

// store (Zustand layer)
useWordStore.getState().addToErrorBook(wordId)
useWordStore.getState().removeFromErrorBook(wordId)

// through useLexicon()
const { addToErrorBook, removeFromErrorBook } = useLexicon();
```

The `stats/page.tsx` can now show the error-book count by reading
`Object.values(states).filter(s => s.inErrorBook).length`. No page
file was modified to surface this — that work belongs to subagents
#4/#5 (UI).

## Zod validation on import

`storage.importAll(data)` runs the payload through `BackupSchema`
(a Zod schema in `lib/storage/importExport.ts`) **before any write**.
On schema failure it throws `Error("Invalid backup format")` and
IndexedDB is left untouched. `lib/storage/importExport.test.ts`
covers the atomicity guarantee: an invalid payload is rejected and
existing data is verified to still be present.

`migrate(raw)` is a forward-compat hook for future backup versions
(currently a no-op since we only ship v1).

## What I deliberately did NOT do

- **Did not** modify any `app/*/page.tsx`. All 8 page files
  continue to import `useLexicon` from `@/lib/store` and get the
  same shape they got before.
- **Did not** modify `lib/ai.ts` / `lib/tts.ts` — those belong to
  subagent #3.
- **Did not** modify `components/*` — those belong to subagent #1.
- **Did not** change the `AIConfig` type. `apiKey` is still a
  `string` (not `string | undefined`); subagent #3 will do that
  work when the server-side AI proxy lands.
- **Did not** change IndexedDB key names. The same six keys
  (`lex.words`, `lex.states`, `lex.sessions`, `lex.readings`,
  `lex.readingSessions`, `lex.questions.<passageId>`, `lex.aiConfig`,
  `lex.meta`) are still used, so existing user data loads unchanged.

## Verification

| Check                   | Result                                |
|------------------------|---------------------------------------|
| `npx tsc --noEmit`     | 0 errors                              |
| `npx vitest run`       | 35/35 passing (3 files)               |
| `npm run lint`         | 0 errors (11 warnings, all pre-existing in `app/` and `components/`) |
| `app/*/page.tsx` diff  | none (8 files, all original imports)   |

### Test inventory

- `lib/srs/sm2.test.ts` — 19 cases covering: quality 0/1/2/3/4/5
  branches, ease floor at 1.3, interval growth curve, lapse
  mid-streak, `nextReview` math, both `getStatusFromState` overloads,
  input immutability.
- `lib/storage/importExport.test.ts` — 6 cases covering: schema
  accept/reject, version mismatch, non-object payloads, partial
  restore, atomicity of `importAll` on bad data.
- `lib/vocabulary/index.test.ts` — 9 cases covering: 245-word
  count, id normalization, uniqueness, tier helpers, and
  `searchWords` (case-insensitive, definition match, empty query,
  custom pool).
