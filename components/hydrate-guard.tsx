"use client";

import { useHydration } from "@/lib/hooks";

/**
 * HydrateGuard — 在 layout 顶层挂一次，全局触发 useLexicon().hydrate()。
 */
export function HydrateGuard({ children }: { children: React.ReactNode }) {
  useHydration();
  return <>{children}</>;
}
