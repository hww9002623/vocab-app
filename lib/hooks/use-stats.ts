"use client";

import { useMemo } from "react";
import { useWordStore, useSessionStore } from "@/lib/store";
import type { Word, WordState, StudySession } from "@/types";

export interface TierDistribution {
  tier1: { total: number; mastered: number };
  tier2: { total: number; mastered: number };
  tier3: { total: number; mastered: number };
}

export interface DayActivity {
  label: string;
  value: number;
}

export interface UseStatsResult {
  todayWords: number;
  todaySessions: number;
  weekWords: number;
  streakDays: number;
  tierDistribution: TierDistribution;
  recent7Days: DayActivity[];
  totalWords: number;
  masteredCount: number;
  learningCount: number;
  newCount: number;
  masteredRate: number;
  totalSessions: number;
}

const DAY_MS = 86_400_000;
const DAY_LABELS = ["日", "一", "二", "三", "四", "五", "六"];

function computeStreak(sessions: StudySession[], now: number): number {
  let streak = 0;
  let cursor = now;
  while (true) {
    const dayStart = new Date(cursor);
    dayStart.setHours(0, 0, 0, 0);
    const dayStartMs = dayStart.getTime();
    const dayEnd = dayStartMs + DAY_MS;
    const has = sessions.some(
      (s) => s.startedAt >= dayStartMs && s.startedAt < dayEnd,
    );
    if (!has) break;
    streak++;
    cursor -= DAY_MS;
  }
  return streak;
}

function computeRecent7Days(sessions: StudySession[], now: number): DayActivity[] {
  const out: DayActivity[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * DAY_MS);
    d.setHours(0, 0, 0, 0);
    const start = d.getTime();
    const end = start + DAY_MS;
    const value = sessions
      .filter((s) => s.startedAt >= start && s.startedAt < end)
      .reduce((a, s) => a + s.wordsStudied, 0);
    out.push({ label: DAY_LABELS[d.getDay()], value });
  }
  return out;
}

function computeTierDistribution(
  words: Record<string, Word>,
  states: Record<string, WordState>,
): TierDistribution {
  const allStates = Object.values(states);
  const split = (tier: "tier1" | "tier2" | "tier3") => {
    const subset = allStates.filter((s) => words[s.wordId]?.tier === tier);
    return {
      total: subset.length,
      mastered: subset.filter((s) => s.status === "mastered").length,
    };
  };
  return {
    tier1: split("tier1"),
    tier2: split("tier2"),
    tier3: split("tier3"),
  };
}

/**
 * useStats — 从全局 store 派生常用统计指标。
 *
 * 派生指标（不存到 store，每次按当前 words/states/sessions 重新计算）：
 * - 今日学习词数 / 今日 session 数
 * - 本周学习词数
 * - 连续天数（从今天往回数，每日有任意 session 计 1）
 * - 三级词库分布
 * - 最近 7 天每日词数
 */
export function useStats(): UseStatsResult {
  const words = useWordStore((s) => s.words);
  const states = useWordStore((s) => s.wordStates);
  const sessions = useSessionStore((s) => s.sessions);

  return useMemo(() => {
    const now = Date.now();
    const allStates = Object.values(states);
    const allSessions = sessions;

    const todayStart = now - DAY_MS;
    const todaySessions = allSessions.filter((s) => s.startedAt > todayStart);
    const todayWords = todaySessions.reduce((a, s) => a + s.wordsStudied, 0);

    const weekStart = now - 7 * DAY_MS;
    const weekSessions = allSessions.filter((s) => s.startedAt > weekStart);
    const weekWords = weekSessions.reduce((a, s) => a + s.wordsStudied, 0);

    const masteredCount = allStates.filter((s) => s.status === "mastered").length;
    const learningCount = allStates.filter(
      (s) => s.status === "learning" || s.status === "review",
    ).length;
    const newCount = allStates.filter((s) => s.status === "new").length;
    const masteredRate =
      allStates.length > 0 ? Math.round((masteredCount / allStates.length) * 100) : 0;

    return {
      todayWords,
      todaySessions: todaySessions.length,
      weekWords,
      streakDays: computeStreak(allSessions, now),
      tierDistribution: computeTierDistribution(words, states),
      recent7Days: computeRecent7Days(allSessions, now),
      totalWords: Object.keys(words).length,
      masteredCount,
      learningCount,
      newCount,
      masteredRate,
      totalSessions: allSessions.length,
    };
  }, [words, states, sessions]);
}
