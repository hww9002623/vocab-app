"use client";

import { clsx } from "clsx";

export type SM2Score = 0 | 1 | 3 | 5;

interface ScoreButtonsProps {
  onScore: (q: SM2Score) => void;
  className?: string;
  options?: ReadonlyArray<{ score: SM2Score; label: string }>;
}

const DEFAULT_OPTIONS: ReadonlyArray<{ score: SM2Score; label: string }> = [
  { score: 0, label: "忘了" },
  { score: 1, label: "困难" },
  { score: 3, label: "记住了" },
  { score: 5, label: "很简单" },
];

/**
 * ScoreButtons — SM-2 评分按钮组。
 *
 * 4 档：0（忘了）/ 1（困难）/ 3（记住了）/ 5（很简单）。
 * study 与 review 页共用。可通过 options 覆盖默认文案。
 */
export function ScoreButtons({ onScore, className, options }: ScoreButtonsProps) {
  const list = options ?? DEFAULT_OPTIONS;
  return (
    <div className={clsx("flex flex-wrap justify-center gap-2", className)}>
      {list.map(({ score, label }, i) => {
        const negative = score < 3;
        return (
          <button
            key={score}
            type="button"
            onClick={() => onScore(score)}
            className={clsx(
              "px-5 py-3 sm:px-4 sm:py-2 text-sm sm:text-xs font-medium transition-all ripple-effect min-h-[44px]",
              negative
                ? "border border-rule/30 text-ink-muted hover:bg-ink hover:text-paper active:bg-ink active:text-paper"
                : "bg-ink text-paper hover:bg-clay hover:scale-105 active:bg-clay active:scale-105",
            )}
            style={{
              animationDelay: `${i * 80}ms`,
              opacity: 0,
              animation: `slide-in-up 400ms var(--ease-quiet) ${i * 80}ms forwards`,
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
