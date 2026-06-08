"use client";

import { Check, Plus, GraduationCap } from "lucide-react";
import type { ExtractedWord, Word } from "@/types";
import { Button } from "@/components/ui";

interface ExtractedListProps {
  words: ExtractedWord[];
  existingWords: Record<string, Word>;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  onStudyNow?: () => void;
}

function normalizeId(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

/**
 * ExtractedList — AI 识别结果列表 + 确认入库 / 清除 / 立即学习。
 */
export function ExtractedList({
  words,
  existingWords,
  onConfirm,
  onCancel,
  onStudyNow,
}: ExtractedListProps) {
  return (
    <div className="max-w-2xl reveal reveal-1">
      <div className="mb-6 flex items-baseline justify-between">
        <h2 className="font-serif text-xl">识别出 {words.length} 个单词</h2>
        <Button
          size="sm"
          onClick={onConfirm}
          leftIcon={<Plus size={14} strokeWidth={1.5} />}
        >
          全部加入词库
        </Button>
      </div>
      <ul className="space-y-2">
        {words.map((w, i) => {
          const id = normalizeId(w.word);
          const exists = !!existingWords[id];
          return (
            <li
              key={`${id}-${i}`}
              className="flex items-baseline gap-4 border-b border-rule/15 py-2"
            >
              <span className="font-serif text-sm italic text-ink-soft w-8">
                {i + 1}.
              </span>
              <div className="flex-1">
                <span className="font-serif text-base">{w.word}</span>
                {w.pos ? (
                  <span className="ml-2 text-xs text-ink-soft">{w.pos}</span>
                ) : null}
                <span className="ml-3 text-sm text-ink-soft">{w.definition}</span>
              </div>
              {exists ? (
                <Check size={14} strokeWidth={1.5} className="text-mastered" aria-label="已在词库" />
              ) : (
                <Plus size={14} strokeWidth={1.5} className="text-ink-soft" aria-label="新词" />
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex gap-3">
        {onStudyNow ? (
          <Button
            size="sm"
            onClick={onStudyNow}
            leftIcon={<GraduationCap size={14} strokeWidth={1.5} />}
          >
            立即学习
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" onClick={onCancel}>
          清除
        </Button>
      </div>
    </div>
  );
}
