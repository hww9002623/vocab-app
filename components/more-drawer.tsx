"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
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

  /* ESC 关闭 */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  /* 路由切换自动收起 */
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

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
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/50 md:hidden touch-manipulation"
      onClick={onClose}
    >
      <div
        className="card-paper safe-pl safe-pr w-full max-w-[420px] rounded-t-2xl p-6 pb-8 shadow-lg slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 拖拽指示器 */}
        <div className="flex justify-center mb-4">
          <div className="w-10 h-1 rounded-full bg-ink/20" />
        </div>

        <div className="mb-5 flex items-center justify-between">
          <span className="smallcaps tracking-[0.22em]">更多功能</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-paper-deep hover:text-ink active:bg-paper-deep"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <ul className="space-y-1">
          {moreLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`group flex min-h-[56px] items-center gap-4 rounded-xl px-3 py-3 transition-all active:scale-[0.98] ${
                    active ? "bg-clay/10 text-clay" : "text-ink active:bg-paper-deep"
                  }`}
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    active ? "bg-clay/20" : "bg-paper-deep"
                  }`}>
                    <Icon
                      size={20}
                      strokeWidth={1.5}
                      className={active ? "text-clay" : "text-ink-soft"}
                    />
                  </div>
                  <div className="flex-1">
                    <div className="font-serif text-base font-light">
                      {link.label}
                    </div>
                    <div className="text-xs text-ink-muted">{link.desc}</div>
                  </div>
                  {active ? (
                    <span
                      aria-hidden
                      className="ml-auto h-[2px] w-5 rounded-full bg-clay"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
