"use client";

import { useMemo } from "react";
import { Camera, BookOpen, Layers } from "lucide-react";
import type { Word, WordListMeta } from "@/types";
import type { ListFilter } from "@/lib/hooks";

interface WordListCardsProps {
  wordLists: Record<string, WordListMeta>;
  words: Record<string, Word>;
  activeListId: ListFilter;
  onSelect: (listId: ListFilter) => void;
}

export function WordListCards({ wordLists, words, activeListId, onSelect }: WordListCardsProps) {
  // Count words per list
  const counts = useMemo(() => {
    const map: Record<string, number> = { builtin: 0 };
    for (const w of Object.values(words)) {
      if (w.listId) {
        map[w.listId] = (map[w.listId] ?? 0) + 1;
      } else {
        map.builtin++;
      }
    }
    return map;
  }, [words]);

  // Sort lists by createdAt descending (newest first)
  const lists = useMemo(
    () => Object.values(wordLists).sort((a, b) => b.createdAt - a.createdAt),
    [wordLists],
  );

  const total = Object.values(words).length;

  return (
    <div className="mb-6 space-y-3 reveal reveal-1">
      <div className="flex flex-wrap gap-2">
        {/* All words */}
        <CardButton
          label="全部"
          count={total}
          icon={<Layers size={14} />}
          active={activeListId === "all"}
          onClick={() => onSelect("all")}
        />

        {/* Builtin words */}
        <CardButton
          label="内置词库"
          count={counts.builtin}
          icon={<BookOpen size={14} />}
          active={activeListId === "builtin"}
          onClick={() => onSelect("builtin")}
        />

        {/* User-created lists */}
        {lists.map((list) => (
          <CardButton
            key={list.id}
            label={list.name}
            count={counts[list.id] ?? 0}
            icon={<Camera size={14} />}
            active={activeListId === list.id}
            onClick={() => onSelect(list.id)}
          />
        ))}
      </div>
    </div>
  );
}

function CardButton({
  label,
  count,
  icon,
  active,
  onClick,
}: {
  label: string;
  count: number;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex items-center gap-2 px-3 py-2 text-sm border transition-all ripple-effect
        ${active
          ? "border-ink/40 bg-paper-soft text-ink shadow-sm"
          : "border-rule/30 bg-paper text-ink-muted hover:border-ink/30 hover:text-ink"
        }
      `}
    >
      {icon}
      <span className="truncate max-w-[8rem]">{label}</span>
      <span className={`text-xs tabular-nums ${active ? "text-ink-soft" : "text-ink-muted"}`}>
        {count}
      </span>
    </button>
  );
}
