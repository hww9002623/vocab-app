"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Camera,
  BookOpen,
  GraduationCap,
  RefreshCw,
  Home,
  MoreHorizontal,
} from "lucide-react";
import { MoreDrawer } from "./more-drawer";

const coreLinks = [
  { href: "/", label: "首页", icon: Home },
  { href: "/camera", label: "拍照", icon: Camera },
  { href: "/library", label: "词库", icon: BookOpen },
  { href: "/study", label: "学习", icon: GraduationCap },
  { href: "/review", label: "复习", icon: RefreshCw },
];

const moreLinks = [
  { href: "/reading", label: "阅读训练" },
  { href: "/stats", label: "统计" },
  { href: "/settings", label: "设置" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function MobileNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);

  /* 横屏检测 (CSS 媒体查询镜像) */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(orientation: landscape) and (max-height: 500px)");
    const onChange = () => setIsLandscape(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const moreActive = moreLinks.some((l) => isActive(pathname, l.href));

  return (
    <>
      <nav
        aria-label="主导航"
        className={`mobile-nav fixed bottom-0 left-0 right-0 z-[60] border-t border-rule/20 bg-paper touch-manipulation md:hidden safe-pb${isLandscape ? " mobile-nav-landscape" : ""}`}
      >
        <ul className="flex items-stretch justify-around px-1">
          {coreLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(pathname, link.href);
            return (
              <li key={link.href} className="flex-1">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] transition-colors duration-300 min-h-[44px] px-2 ${
                    active ? "text-clay" : "text-ink-muted"
                  }`}
                >
                  {active ? (
                    <span
                      aria-hidden
                      className="absolute top-1 h-[2px] w-5 rounded-full bg-clay"
                    />
                  ) : null}
                  <Icon size={20} strokeWidth={1.5} />
                  <span className="leading-none">{link.label}</span>
                </Link>
              </li>
            );
          })}
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              aria-current={moreActive ? "page" : undefined}
              className={`relative flex h-[56px] w-full flex-col items-center justify-center gap-0.5 text-[11px] transition-colors duration-300 min-h-[44px] px-2 ${
                moreActive || moreOpen ? "text-clay" : "text-ink-muted"
              }`}
            >
              {moreActive ? (
                <span
                  aria-hidden
                  className="absolute top-1 h-[2px] w-5 rounded-full bg-clay"
                />
              ) : null}
              <MoreHorizontal size={20} strokeWidth={1.5} />
              <span className="leading-none">更多</span>
            </button>
          </li>
        </ul>
      </nav>

      <MoreDrawer open={moreOpen} onClose={() => setMoreOpen(false)} />
    </>
  );
}
