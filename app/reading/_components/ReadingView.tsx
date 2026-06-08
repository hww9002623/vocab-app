"use client";

import { Loader2 } from "lucide-react";

interface ReadingViewProps {
  streamText: string;
  generating: boolean;
}

/**
 * ReadingView — 文章流式生成中的展示视图。
 *
 * 真正展示完成态文章 + 题目交互在 QuestionView。
 */
export function ReadingView({ streamText, generating }: ReadingViewProps) {
  return (
    <div className="mx-auto max-w-2xl py-12 reveal">
      {generating ? (
        <>
          <Loader2 size={28} strokeWidth={1.5} className="mx-auto mb-6 animate-spin text-clay" />
          <div className="text-center">
            <span className="font-serif text-2xl">正在生成</span>
            <span className="caret" />
          </div>
        </>
      ) : null}
      {streamText ? (
        <div className="mt-8 font-serif text-base leading-relaxed text-ink-soft text-pretty whitespace-pre-line">
          {streamText}
        </div>
      ) : null}
    </div>
  );
}
