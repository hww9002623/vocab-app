"use client";

import { useState, useCallback } from "react";
import { Plus, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState, Button } from "@/components/ui";
import { BookOpen } from "lucide-react";
import type { Word, WordState } from "@/types";

const PAGE_SIZE = 50;

interface WordListProps {
  words: Word[];
  states: Record<string, WordState>;
  onAdd: (wordId: string) => void;
}

export function WordList({ words, states, onAdd }: WordListProps) {
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(words.length / PAGE_SIZE);
  const offset = page * PAGE_SIZE;
  const shown = words.slice(offset, offset + PAGE_SIZE);

  const prev = useCallback(() => setPage((p) => Math.max(0, p - 1)), []);
  const next = useCallback(() => setPage((p) => Math.min(totalPages - 1, p + 1)), [totalPages]);

  if (words.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="未找到匹配的单词。"
        hint="试试清空搜索或切换到「全部」分类。"
      />
    );
  }

  return (
    <>
      <ul>
        {shown.map((w, i) => {
          const s = states[w.id];
          return (
            <li
              key={w.id}
              className="stagger-item flex items-baseline gap-3 border-b border-rule/15 py-3 min-w-0"
            >
              <span className="ordinal w-6 text-right shrink-0 text-xs md:w-8 md:text-sm">{offset + i + 1}.</span>
              <div className="flex-1 min-w-0 overflow-hidden">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-serif text-sm md:text-base truncate">{w.text}</span>
                  {w.phonetic && (
                    <span className="text-xs text-ink-muted font-mono truncate hidden sm:inline">{w.phonetic}</span>
                  )}
                  {w.pos && w.pos.length > 0 && (
                    <span className="text-xs text-ink-muted truncate hidden md:inline">{w.pos.join(" / ")}</span>
                  )}
                </div>
                <p className="text-xs md:text-sm text-ink-soft mt-0.5 truncate">{w.definition}</p>
              </div>
              {s?.addedToLibrary ? (
                <Check size={14} className="text-mastered bounce-in" />
              ) : (
                <button
                  type="button"
                  onClick={() => onAdd(w.id)}
                  className="text-ink-muted hover:text-clay transition-colors ripple-effect"
                  title="加入学习计划"
                  aria-label="加入学习计划"
                >
                  <Plus size={14} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 py-6 text-sm text-ink-muted fade-in">
          <button type="button" onClick={prev} disabled={page === 0} className="disabled:opacity-30 hover:text-ink ripple-effect">
            <ChevronLeft size={16} />
          </button>
          <span className="count-up">{page + 1} / {totalPages}</span>
          <button type="button" onClick={next} disabled={page >= totalPages - 1} className="disabled:opacity-30 hover:text-ink ripple-effect">
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </>
  );
}
