// ────────────────────────────────────────────────────────────
// Lexicon — Word List repository
// ────────────────────────────────────────────────────────────
//
// Stores `WordListMeta` records keyed by id. Each extraction
// session (camera / paste) creates one list entry.

import type { WordListMeta } from "@/types";
import { localforage } from "./localforage";
import { KEYS } from "./keys";

type ListMap = Record<string, WordListMeta>;

export async function getAll(): Promise<ListMap> {
  return (await localforage.getItem<ListMap>(KEYS.wordLists)) ?? {};
}

export async function setAll(lists: ListMap): Promise<void> {
  await localforage.setItem(KEYS.wordLists, lists);
}

export async function add(list: WordListMeta): Promise<void> {
  const all = await getAll();
  all[list.id] = list;
  await setAll(all);
}

export async function remove(id: string): Promise<void> {
  const all = await getAll();
  if (!(id in all)) return;
  delete all[id];
  await setAll(all);
}
