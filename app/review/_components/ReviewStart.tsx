"use client";

import { Pill, Button } from "@/components/ui";
import { RefreshCw } from "lucide-react";

export type ReviewSource = "due" | "error";

const SOURCE_OPTIONS = [
  { label: "待复习", value: "due" },
  { label: "错题本", value: "error" },
] as const;

interface ReviewStartProps {
  source: ReviewSource;
  onSourceChange: (s: ReviewSource) => void;
  count: number;
  onStart: () => void;
}

export function ReviewStart({ source, onSourceChange, count, onStart }: ReviewStartProps) {
  return (
    <>
      <header className="mb-10 fade-in">
        <div className="smallcaps mb-4">复习</div>
        <h1 className="font-serif text-3xl font-light">间隔重复</h1>
        <p className="mt-3 max-w-md text-sm text-ink-muted">
          SM-2 算法按下次复习时间排序，选择「待复习」或「错题本」开始一轮。
        </p>
      </header>

      <div className="mb-6 bounce-in" style={{ animationDelay: "200ms", opacity: 0 }}>
        <Pill<ReviewSource>
          options={SOURCE_OPTIONS as unknown as ReadonlyArray<{ label: string; value: ReviewSource }>}
          value={source}
          onChange={onSourceChange}
          size="sm"
        />
      </div>

      <div className="max-w-lg card-float" style={{ animationDelay: "400ms" }}>
        <div className="card-paper p-6">
          <div className="smallcaps mb-2">{source === "due" ? "待复习" : "错题本"}</div>
          <p className="font-serif text-3xl font-light count-up">{count} 个单词</p>
          <p className="mt-2 text-sm text-ink-muted">
            {source === "due" ? "按 SM-2 调度，过期越久越靠前。" : "来自答题错误的单词，可反复练习。"}
          </p>
          <Button
            variant="ink"
            onClick={onStart}
            disabled={count === 0}
            leftIcon={<RefreshCw size={14} strokeWidth={1.5} />}
            className="mt-6 ripple-effect"
          >
            开始复习
          </Button>
        </div>
      </div>
    </>
  );
}
