"use client";

import { Pill } from "@/components/ui";
import { EmptyState } from "@/components/ui";
import type { ReadingPassage, ReadingDifficulty } from "@/types";

interface ListViewProps {
  readings: ReadingPassage[];
  difficulty: ReadingDifficulty;
  onDifficultyChange: (_next: ReadingDifficulty) => void;
  onGenerate: () => void;
  onSelect: (_id: string) => void;
  generating: boolean;
  learnedCount: number;
}

const DIFFICULTY_OPTIONS = [
  { value: "easy" as const, label: "简单" },
  { value: "medium" as const, label: "中等" },
  { value: "hard" as const, label: "较难" },
];

const DIFFICULTY_LABEL: Record<ReadingDifficulty, string> = {
  easy: "简单",
  medium: "中等",
  hard: "较难",
};

/**
 * ListView — 阅读历史列表 + 生成新文章入口。
 */
export function ListView({
  readings,
  difficulty,
  onDifficultyChange,
  onGenerate,
  onSelect,
  generating,
  learnedCount,
}: ListViewProps) {
  const canGenerate = learnedCount >= 5;

  return (
    <div className="max-w-lg space-y-8">
      <section className="border border-rule/20 bg-paper-soft p-5 reveal reveal-1">
        <h2 className="font-serif text-xl mb-3">生成新文章</h2>
        <p className="text-sm text-ink-soft mb-4">
          基于你已学的 {learnedCount} 个单词。
        </p>
        <div className="mb-4">
          <div className="smallcaps mb-2">难度</div>
          <Pill<ReadingDifficulty>
            options={DIFFICULTY_OPTIONS}
            value={difficulty}
            onChange={onDifficultyChange}
          />
        </div>
        <button
          type="button"
          onClick={onGenerate}
          disabled={generating || !canGenerate}
          className="btn-ink"
        >
          {generating ? "生成中..." : "生成文章"}
        </button>
        {!canGenerate ? (
          <p className="mt-3 text-xs text-ink-soft">
            至少学习 5 个词才能生成文章，去 “开始学习” 累积几个吧。
          </p>
        ) : null}
      </section>

      {readings.length > 0 ? (
        <section className="reveal reveal-2">
          <div className="smallcaps mb-3">历史文章</div>
          <ul className="space-y-2">
            {readings.slice(0, 10).map((r) => (
              <li key={r.id} className="border-b border-rule/15 py-3">
                <button
                  type="button"
                  onClick={() => onSelect(r.id)}
                  className="text-left link-quiet w-full"
                >
                  <span className="font-serif text-base">{r.title}</span>
                  <span className="ml-3 text-xs text-ink-soft">
                    {DIFFICULTY_LABEL[r.difficulty]}
                  </span>
                  <span className="ml-3 text-xs text-ink-soft">
                    {r.wordCount} 词
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState
          title="还没有阅读历史"
          hint="生成第一篇文章，开始基于自己词库的阅读训练。"
        />
      )}
    </div>
  );
}
