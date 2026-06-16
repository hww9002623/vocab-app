"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  X,
  BookText,
  BarChart3,
  Settings,
} from "lucide-react";

const moreLinks = [
  { href: "/reading", label: "阅读训练", icon: BookText, desc: "AI 写作与判分" },
  { href: "/stats", label: "统计", icon: BarChart3, desc: "学习进度与活动" },
  { href: "/settings", label: "设置", icon: Settings, desc: "AI 与数据管理" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

interface MoreDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MoreDrawer({ open, onClose }: MoreDrawerProps) {
  const pathname = usePathname();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  /* ESC 关闭 */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* 路由切换自动收起 */
  useEffect(() => {
    if (open) onCloseRef.current();
  }, [pathname]);

  /* 打开时禁止 body 滚动 */
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="更多导航"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 backdrop-blur-sm md:hidden touch-manipulation"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[400px] mx-3 mb-2 slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 主卡片 */}
        <div className="bg-paper rounded-2xl overflow-hidden shadow-[0_-4px_32px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.04)]">
          {/* 拖拽指示器 */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-9 h-[3px] rounded-full bg-ink/15" />
          </div>

          {/* 标题栏 */}
          <div className="flex items-center justify-between px-5 pt-1 pb-3">
            <span className="smallcaps tracking-[0.22em]">更多功能</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-paper-deep hover:text-ink active:scale-95"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          {/* 分割线 */}
          <div className="mx-5 h-px bg-ink/[0.06]" />

          {/* 链接列表 */}
          <ul className="px-3 py-2 space-y-0.5">
            {moreLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`group flex min-h-[52px] items-center gap-3.5 rounded-xl px-3 py-2.5 transition-all duration-200 active:scale-[0.98] ${
                      active
                        ? "bg-clay/[0.08]"
                        : "hover:bg-ink/[0.03] active:bg-ink/[0.06]"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                        active ? "bg-clay/15" : "bg-ink/[0.04] group-hover:bg-ink/[0.07]"
                      }`}
                    >
                      <Icon
                        size={18}
                        strokeWidth={1.5}
                        className={`transition-colors ${
                          active ? "text-clay" : "text-ink-muted group-hover:text-ink-soft"
                        }`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium leading-tight ${
                        active ? "text-clay" : "text-ink"
                      }`}>
                        {link.label}
                      </div>
                      <div className="text-xs text-ink-muted mt-0.5 leading-tight">
                        {link.desc}
                      </div>
                    </div>
                    {active && (
                      <span
                        aria-hidden
                        className="h-1.5 w-1.5 rounded-full bg-clay shrink-0"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* 底部安全区 */}
          <div className="h-[calc(0.25rem+env(safe-area-inset-bottom,0px))]" />
        </div>
      </div>
    </div>
  );
}
