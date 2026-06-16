"use client";

import { StatCard } from "@/components/ui";

interface StatGridProps {
  totalWords: number;
  masteredCount: number;
  masteredRate: number;
  streakDays: number;
  todayWords: number;
  weekWords: number;
  totalSessions: number;
  readingCount: number;
  errorBookCount: number;
}

/**
 * StatGrid — 9 张统计卡片网格（含错题本）。
 */
export function StatGrid({
  totalWords,
  masteredCount,
  masteredRate,
  streakDays,
  todayWords,
  weekWords,
  totalSessions,
  readingCount,
  errorBookCount,
}: StatGridProps) {
  const cards = [
    { label: "词库总量", value: totalWords },
    { label: "已掌握", value: masteredCount },
    { label: "掌握率", value: `${masteredRate}%` },
    { label: "连续天数", value: `${streakDays} 天` },
    { label: "今日学习", value: todayWords },
    { label: "本周学习", value: weekWords },
    { label: "学习次数", value: totalSessions },
    { label: "阅读训练", value: readingCount },
    { label: "错题本", value: errorBookCount },
  ];

  return (
    <div className="mb-12 grid grid-cols-2 md:grid-cols-3 gap-px bg-rule/20 max-w-2xl">
      {cards.map((card, i) => (
        <div
          key={card.label}
          className="card-float"
          style={{ animationDelay: `${i * 80}ms` }}
        >
          <StatCard label={card.label} value={card.value} />
        </div>
      ))}
    </div>
  );
}
