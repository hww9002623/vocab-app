"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

const links = [
  { href: "/", label: "首页", glyph: "1" },
  { href: "/camera", label: "拍照提取", glyph: "2" },
  { href: "/library", label: "词库", glyph: "3" },
  { href: "/study", label: "学习", glyph: "4" },
  { href: "/review", label: "复习", glyph: "5" },
  { href: "/reading", label: "阅读训练", glyph: "6" },
  { href: "/stats", label: "统计", glyph: "7" },
  { href: "/settings", label: "设置", glyph: "8" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="hidden w-60 shrink-0 flex-col justify-between px-5 py-12 lg:w-64 lg:px-6 safe-pt md:flex">
      <div>
        <Link href="/" className="mb-12 block">
          <span className="font-serif text-xl font-light tracking-tight">
            词脉
          </span>
        </Link>

        <div className="smallcaps mb-6 tracking-[0.22em] opacity-50">
          导航
        </div>

        <ul className="space-y-1">
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={clsx(
                    "group flex items-baseline gap-3 py-1.5 text-sm transition-colors duration-300",
                    active
                      ? "text-ink"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  <span className="ordinal text-xs">{link.glyph}.</span>
                  <span>{link.label}</span>
                  {active && (
                    <span className="ml-auto h-px w-4 bg-clay" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="smallcaps text-[10px] opacity-30">
        深圳职高英语词汇助手
      </div>
    </nav>
  );
}
