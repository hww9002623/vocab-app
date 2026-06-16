"use client";

import { useMemo } from "react";
import { useWordStore, useWordListStore } from "@/lib/store";
import { useHydration, useWordFilter } from "@/lib/hooks";
import { LibraryImportButton } from "./_components/LibraryImportButton";
import { LibraryFilters } from "./_components/LibraryFilters";
import { WordListCards } from "./_components/WordListCards";
import { WordList } from "./_components/WordList";

export default function LibraryPage() {
  useHydration();
  const words = useWordStore((s) => s.words);
  const states = useWordStore((s) => s.wordStates);
  const addToLibrary = useWordStore((s) => s.addToLibrary);
  const wordLists = useWordListStore((s) => s.wordLists);
  const {
    filtered, search, tier, status, listId,
    setSearch, setTier, setStatus, setListId,
  } = useWordFilter(words, states);

  const stats = useMemo(() => {
    const all = Object.values(states);
    return {
      total: all.length,
      mastered: all.filter((s) => s.status === "mastered").length,
    };
  }, [states]);

  return (
    <div className="px-4 py-8 min-w-0 md:px-16 md:py-20 lg:px-24">
      <header className="mb-8 reveal">
        <div className="smallcaps mb-3">词库</div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-2xl font-light md:text-3xl">词汇收藏</h1>
            <p className="mt-2 text-sm text-ink-muted">
              共 {stats.total} 个单词，三级分类。已掌握 {stats.mastered} 个。
            </p>
          </div>
          <div className="pt-1 shrink-0">
            <LibraryImportButton />
          </div>
        </div>
      </header>

      <WordListCards
        wordLists={wordLists}
        words={words}
        activeListId={listId}
        onSelect={setListId}
      />

      <LibraryFilters
        search={search}
        tier={tier}
        status={status}
        onSearchChange={setSearch}
        onTierChange={setTier}
        onStatusChange={setStatus}
      />

      <div className="max-w-2xl overflow-hidden">
        <WordList words={filtered} states={states} onAdd={(id) => addToLibrary([id])} />
      </div>
    </div>
  );
}
