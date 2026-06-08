"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { useStatsStore } from "@/lib/store";

/**
 * useHydration — 一次性触发 hydrate()。
 *
 * 挂在 layout 顶层即可，全局仅触发一次（store 内部已有 hydrated 守卫）。
 * 提供 ready 标志供消费方判断"是否已经拿到 store 数据"。
 */
export function useHydration(): { ready: boolean } {
  const hydrated = useStatsStore((s) => s.hydrated);
  const hydrate = useStatsStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return { ready: hydrated };
}
