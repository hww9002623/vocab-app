"use client";

import { type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/**
 * EmptyState — 通用空态。
 * 用于：词库无匹配 / 复习无待复习 / 阅读无历史 等。
 */
export function EmptyState({ icon: Icon, title, hint, action, className }: EmptyStateProps) {
  return (
    <div className={"flex flex-col items-center py-16 text-center " + (className ?? "")}>
      {Icon ? <Icon size={36} strokeWidth={1.2} className="mb-4 text-ink-muted" /> : null}
      <h3 className="font-serif text-lg text-ink-soft">{title}</h3>
      {hint ? <p className="mt-2 max-w-sm text-sm text-ink-muted">{hint}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
