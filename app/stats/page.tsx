"use client";

import { useEffect, useMemo, useState } from "react";
import { useWordStore, useSessionStore } from "@/lib/store";
import { useHydration, useStats } from "@/lib/hooks";
import { ActivityBar, EmptyState } from "@/components/ui";
import { storage } from "@/lib/storage";
import { StatGrid } from "./_components/StatGrid";
import { TierDistributionView } from "./_components/TierDistributionView";

export default function StatsPage() {
  useHydration();
  const states = useWordStore((s) => s.wordStates);
  const readingSessions = useSessionStore((s) => s.readingSessions);
  const stats = useStats();

  // 错题本数从 storage 实时读，避免遗漏；如果未来频繁更新可以换 store 字段
  const [errorBookCount, setErrorBookCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const book = await storage.states.getErrorBook();
        if (!cancelled) setErrorBookCount(book.length);
      } catch (err) {
        console.error("读取错题本失败", err);
      }
    })();
    return () => {
      cancelled = true;
    };
    // 跟随 wordStates 变化（答错题写入后会触发）
  }, [states]);

  const hasAnyData = stats.totalWords > 0 || stats.totalSessions > 0;

  const activityData = useMemo(
    () => stats.recent7Days.map((d) => ({ label: d.label, value: d.value })),
    [stats.recent7Days],
  );

  return (
    <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
      <header className="mb-12 reveal">
        <div className="smallcaps mb-4">统计</div>
        <h1 className="font-serif text-3xl font-light">学习进度</h1>
      </header>

      {!hasAnyData ? (
        <EmptyState
          title="暂无统计数据"
          hint="开始学习或拍照添加单词后，这里会出现你的学习进度。"
        />
      ) : (
        <>
          <StatGrid
            totalWords={stats.totalWords}
            masteredCount={stats.masteredCount}
            masteredRate={stats.masteredRate}
            streakDays={stats.streakDays}
            todayWords={stats.todayWords}
            weekWords={stats.weekWords}
            totalSessions={stats.totalSessions}
            readingCount={readingSessions.length}
            errorBookCount={errorBookCount}
          />

          <div className="ornament my-10 max-w-2xl reveal" aria-hidden>
            <span>·</span>
          </div>

          <TierDistributionView data={stats.tierDistribution} />

          <div className="ornament my-10 max-w-2xl reveal" aria-hidden>
            <span>·</span>
          </div>

          <section className="mb-12 max-w-2xl reveal reveal-3">
            <div className="smallcaps mb-4">7 日学习活动</div>
            <ActivityBar data={activityData} />
          </section>
        </>
      )}
    </div>
  );
}
