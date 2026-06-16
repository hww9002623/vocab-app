"use client";
/* eslint-disable no-unused-vars */
import type { StudyMode } from "@/types";

type SelectHandler = (_mode: StudyMode) => void;

interface ModeSelectorProps {
  wordCount: number;
  onSelect: SelectHandler;
}

interface ModeItem {
  mode: StudyMode;
  label: string;
  desc: string;
  glyph: string;
}

const MODES: ModeItem[] = [
  { mode: "flashcard", label: "闪卡翻牌", desc: "看到英文，翻面看中文释义，根据熟悉度评分。", glyph: "壹" },
  { mode: "quiz", label: "四选一测验", desc: "看英文选中文，四个选项中选出正确答案。", glyph: "贰" },
  { mode: "dictation", label: "听写默记", desc: "听AI朗读单词，拼写出正确的拼写。", glyph: "叁" },
];

export function ModeSelector({ wordCount, onSelect }: ModeSelectorProps) {
  return (
    <>
      <header className="mb-12 fade-in">
        <div className="smallcaps mb-4">学习</div>
        <h1 className="font-serif text-3xl font-light">选择学习方式</h1>
        <p className="mt-3 max-w-md text-sm text-ink-muted">
          {wordCount} 个单词已准备好。
        </p>
      </header>
      <div className="max-w-lg space-y-4">
        {MODES.map((item, i) => (
          <button
            type="button"
            key={item.mode}
            onClick={() => onSelect(item.mode)}
            className="stagger-item group flex w-full items-start gap-4 border border-rule/20 bg-paper-soft p-5 text-left transition-all hover:border-ink/30 hover:bg-paper-deep/50 hover:scale-[1.02] ripple-effect"
          >
            <span className="font-serif text-sm italic text-ink-muted">{item.glyph}</span>
            <div className="flex-1">
              <h2 className="font-serif text-xl font-light group-hover:text-clay transition-colors">
                {item.label}
              </h2>
              <p className="text-sm text-ink-muted mt-1">{item.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
