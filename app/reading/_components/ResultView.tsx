"use client";

import Link from "next/link";
import type { ReadingPassage } from "@/types";
import { Button } from "@/components/ui";
import type { QuestionItem } from "./QuestionView";

interface ResultViewProps {
  passage: ReadingPassage;
  questions: QuestionItem[];
  answers: Record<number, string>;
  wrongWordIds: string[];
  onRetry: () => void;
}

/**
 * ResultView — 结果展示 + 错题回看 + 跳转到 review 错题模式。
 *
 * 注意：`wrongWordIds` 是已经计算好并写入 ReadingSession.wrongWordIds 的
 * 单词 id 列表（也已经通过 storage.states.addToErrorBook 标记进了错题本），
 * 此处只用于提示用户"已加入错题本"。
 */
export function ResultView({
  passage,
  questions,
  answers,
  wrongWordIds,
  onRetry,
}: ResultViewProps) {
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;
  const total = questions.length;
  const headline =
    total === 0
      ? "—"
      : correct === total
      ? "满分！"
      : correct > total / 2
      ? "做得不错。"
      : "继续加油。";

  return (
    <div className="mx-auto max-w-2xl py-12 text-center reveal">
      <p className="smallcaps mb-6">结果</p>
      <p className="font-serif text-4xl font-light mb-4">
        {correct}/{total}
      </p>
      <p className="text-sm text-ink-soft mb-4">{headline}</p>

      <p className="text-xs text-ink-soft mb-10">
        基于词库：{passage.title}
      </p>

      {wrongWordIds.length > 0 ? (
        <div className="mb-10 inline-block border border-rule/20 bg-paper-soft px-4 py-3">
          <p className="text-sm">
            已将 {wrongWordIds.length} 个错题词加入错题本。
          </p>
          <Link
            href="/review?filter=errorBook"
            className="mt-2 inline-block link-quiet text-xs text-clay"
          >
            去复习错题本 →
          </Link>
        </div>
      ) : null}

      <div className="text-left space-y-6">
        {questions.map((q, i) => {
          const isCorrect = answers[i] === q.answer;
          return (
            <div key={i} className="border-t border-rule/20 pt-4">
              <p className="text-sm mb-2">
                <span className="ordinal mr-2">{i + 1}.</span>
                {q.stem}
              </p>
              <p
                className={
                  "text-sm ml-6 " + (isCorrect ? "text-mastered" : "text-clay")
                }
              >
                你的答案：{answers[i] || "（未作答）"}
              </p>
              {!isCorrect ? (
                <p className="text-sm ml-6 text-mastered">
                  正确答案：{q.answer}
                </p>
              ) : null}
              <p className="text-xs ml-6 text-ink-soft mt-1">{q.explanation}</p>
            </div>
          );
        })}
      </div>

      <Button variant="ghost" onClick={onRetry} className="mt-10">
        返回阅读列表
      </Button>
    </div>
  );
}
