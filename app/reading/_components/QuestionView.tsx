"use client";

import { ArrowLeft } from "lucide-react";
import type { ReadingPassage } from "@/types";
import { Button } from "@/components/ui";

export interface QuestionItem {
  type: string;
  stem: string;
  options?: string[];
  answer: string;
  explanation: string;
}

interface QuestionViewProps {
  passage: ReadingPassage;
  questions: QuestionItem[];
  answers: Record<number, string>;
  onAnswer: (_index: number, _value: string) => void;
  onSubmit: () => void;
  onBack: () => void;
}

const TYPE_LABEL: Record<string, string> = {
  "main-idea": "主旨大意",
  detail: "细节理解",
  vocab: "词汇猜测",
};

/**
 * QuestionView — 文章 + 多道四选一交互。
 */
export function QuestionView({
  passage,
  questions,
  answers,
  onAnswer,
  onSubmit,
  onBack,
}: QuestionViewProps) {
  const allAnswered = questions.every((_, i) => !!answers[i]);

  return (
    <div className="mx-auto max-w-2xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 text-xs text-ink-soft hover:text-ink flex items-center gap-1 reveal"
      >
        <ArrowLeft size={12} strokeWidth={1.5} /> 返回
      </button>

      <article className="mb-12 reveal reveal-1">
        <h2 className="font-serif text-2xl mb-4">{passage.title}</h2>
        <div className="font-serif text-base leading-relaxed text-ink-soft text-pretty whitespace-pre-line">
          {passage.content}
        </div>
        {passage.translation ? (
          <details className="mt-4 text-sm text-ink-soft">
            <summary className="cursor-pointer smallcaps">显示译文</summary>
            <p className="mt-2 whitespace-pre-line">{passage.translation}</p>
          </details>
        ) : null}
      </article>

      <div className="space-y-8">
        {questions.map((q, i) => {
          const stagger = Math.min(i + 2, 5);
          return (
            <div key={i} className={`border-t border-rule/20 pt-6 reveal reveal-${stagger}`}>
              <div className="flex items-baseline gap-3 mb-3">
                <span className="ordinal">{i + 1}.</span>
                <span className="smallcaps">{TYPE_LABEL[q.type] ?? "题目"}</span>
              </div>
              <p className="text-sm mb-3 ml-8">{q.stem}</p>
              {q.options ? (
                <div className="ml-8 space-y-1.5">
                  {q.options.map((opt, j) => {
                    const active = answers[i] === opt;
                    return (
                      <button
                        type="button"
                        key={j}
                        onClick={() => onAnswer(i, opt)}
                        className={
                          "w-full border p-2.5 text-left text-sm transition-colors " +
                          (active
                            ? "border-ink bg-ink text-paper"
                            : "border-rule/25 hover:border-ink/40")
                        }
                      >
                        <span className="ordinal mr-2 text-xs">
                          {String.fromCharCode(65 + j)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-10 reveal">
        <Button onClick={onSubmit} disabled={!allAnswered}>
          提交答案
        </Button>
      </div>
    </div>
  );
}
