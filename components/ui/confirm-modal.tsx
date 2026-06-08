"use client";

import { useEffect, type ReactNode } from "react";
import { clsx } from "clsx";
import { Button } from "./button";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * ConfirmModal — 模态确认弹窗。
 *
 * - 背景模糊遮罩 + 居中卡片
 * - Esc / 取消按钮关闭
 * - destructive: true 时确认按钮用 clay 强调色
 */
export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "确认",
  cancelLabel = "取消",
  destructive,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[80] flex items-end md:items-center justify-center bg-ink/50 touch-manipulation"
      onClick={onCancel}
    >
      <div
        className={clsx(
          "card-paper relative w-full md:w-[min(420px,90vw)] p-6 pb-8 md:pb-6 shadow-lg",
          "rounded-t-2xl md:rounded-lg",
          "slide-up md:reveal",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 移动端拖拽指示器 */}
        <div className="flex justify-center mb-4 md:hidden">
          <div className="w-10 h-1 rounded-full bg-ink/20" />
        </div>

        <h2 className="font-serif text-xl mb-2">{title}</h2>
        {description ? (
          <div className="text-sm text-ink-muted mb-6">{description}</div>
        ) : null}
        <div className="flex flex-col md:flex-row md:justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} className="min-h-[44px]">
            {cancelLabel}
          </Button>
          <Button
            variant="ink"
            size="sm"
            onClick={onConfirm}
            className={clsx("min-h-[44px]", destructive ? "hover:!bg-clay hover:!border-clay" : undefined)}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
