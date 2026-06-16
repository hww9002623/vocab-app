"use client";

import { useState, useMemo } from "react";
import type { Word, WordState, WordTier, WordStatus } from "@/types";

export type TierFilter = "all" | WordTier;
export type StatusFilter = "all" | WordStatus;
export type ListFilter = "all" | "builtin" | string; // "builtin" = no listId, string = specific listId

export interface UseWordFilterResult {
  filtered: Word[];
  search: string;
  tier: TierFilter;
  status: StatusFilter;
  listId: ListFilter;
  setSearch: (v: string) => void;
  setTier: (v: TierFilter) => void;
  setStatus: (v: StatusFilter) => void;
  setListId: (v: ListFilter) => void;
  reset: () => void;
}

/**
 * useWordFilter — 词库搜索 + 等级 + 状态筛选。
 *
 * - 搜索：匹配 text（lowercase includes）或 definition
 * - tier：all | tier1 | tier2 | tier3 | custom
 * - status：all | new | learning | review | mastered
 *   - 若 word 没有 state，视为 "new"
 */
export function useWordFilter(
  words: Record<string, Word>,
  states: Record<string, WordState>,
): UseWordFilterResult {
  const [search, setSearch] = useState("");
  const [tier, setTier] = useState<TierFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [listId, setListId] = useState<ListFilter>("all");

  const filtered = useMemo(() => {
    let list: Word[] = Object.values(words);

    // List filter: "builtin" = no listId, specific string = match listId
    if (listId === "builtin") {
      list = list.filter((w) => !w.listId);
    } else if (listId !== "all") {
      list = list.filter((w) => w.listId === listId);
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (w) =>
          w.text.toLowerCase().includes(q) || w.definition.includes(q),
      );
    }
    if (tier !== "all") {
      list = list.filter((w) => w.tier === tier);
    }
    if (status !== "all") {
      list = list.filter((w) => {
        const s = states[w.id];
        if (!s) return status === "new";
        return s.status === status;
      });
    }
    return list.sort((a, b) => a.text.localeCompare(b.text));
  }, [words, states, search, tier, status, listId]);

  return {
    filtered,
    search,
    tier,
    status,
    listId,
    setSearch,
    setTier,
    setStatus,
    setListId,
    reset: () => {
      setSearch("");
      setTier("all");
      setStatus("all");
      setListId("all");
    },
  };
}
