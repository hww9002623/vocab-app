"use client";

import { type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { clsx } from "clsx";

export interface StatTrend {
  direction: "up" | "down" | "flat";
  value: string;
}

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  trend?: StatTrend;
  className?: string;
}

/**
 * StatCard — 统计单元（label / value / 可选 icon + 趋势）。
 * 在 stats 页 / 首页概览 共用。
 */
export function StatCard({ label, value, icon: Icon, trend, className }: StatCardProps) {
  return (
    <div className={clsx("bg-paper p-5 card-float", className)}>
      <div className="flex items-center justify-between mb-2">
        <div className="smallcaps">{label}</div>
        {Icon ? <Icon size={14} strokeWidth={1.4} className="text-ink-muted" /> : null}
      </div>
      <div className="font-serif text-3xl font-light count-up">{value}</div>
      {trend ? (
        <div
          className={clsx(
            "mt-1 text-[10px] tracking-wide count-up",
            trend.direction === "up" && "text-mastered",
            trend.direction === "down" && "text-clay",
            trend.direction === "flat" && "text-ink-muted",
          )}
          style={{ animationDelay: "200ms" }}
        >
          {trend.direction === "up" ? "↑ " : trend.direction === "down" ? "↓ " : "→ "}
          {trend.value}
        </div>
      ) : null}
    </div>
  );
}
