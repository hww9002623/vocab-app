"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useWordStore, useSessionStore, useStatsStore } from "@/lib/store";
import { Camera, BookOpen, GraduationCap, RefreshCw, BookText, ArrowRight } from "lucide-react";

export default function HomePage() {
  const words = useWordStore((s) => s.words);
  const states = useWordStore((s) => s.wordStates);
  const sessions = useSessionStore((s) => s.sessions);
  const hydrated = useStatsStore((s) => s.hydrated);
  const hydrate = useStatsStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const totalWords = Object.keys(words).length;
  const masteredCount = Object.values(states).filter(
    (s) => s.status === "mastered"
  ).length;
  const reviewCount = Object.values(states).filter(
    (s) => s.status === "review" || s.status === "learning"
  ).length;
  const todaySessions = sessions.filter(
    (s) => s.startedAt > Date.now() - 86400000
  );
  const todayWords = todaySessions.reduce((a, s) => a + s.wordsStudied, 0);

  const entries = [
    {
      href: "/camera",
      label: "拍照提取",
      desc: "拍摄课本页面，AI自动识别并提取所有单词。",
      icon: Camera,
      glyph: "壹",
    },
    {
      href: "/library",
      label: "词库浏览",
      desc: "浏览深圳职高三级词库，搜索筛选你要学的词。",
      icon: BookOpen,
      glyph: "贰",
    },
    {
      href: "/study",
      label: "开始学习",
      desc: "闪卡翻牌、四选一测验、听写默记，三种模式自由切换。",
      icon: GraduationCap,
      glyph: "叁",
    },
    {
      href: "/reading",
      label: "阅读训练",
      desc: "AI根据你学过的词生成文章，阅读理解即时判分。",
      icon: BookText,
      glyph: "肆",
    },
    {
      href: "/review",
      label: "间隔复习",
      desc: "SM-2算法自动安排复习，科学对抗遗忘曲线。",
      icon: RefreshCw,
      glyph: "伍",
    },
  ];

  return (
    <>
      <div className="px-5 py-10 md:px-16 md:py-20 lg:px-24">
        {/* header */}
        <header className="mb-12 max-w-2xl reveal md:mb-20">
          <div className="smallcaps mb-6 tracking-[0.22em]">深圳职高英语词汇助手</div>
          <h1 className="font-serif text-3xl font-light leading-[1.15] tracking-tight md:text-4xl">
            安静地掌握<br />
            <span className="text-ink-soft">每一个英文单词</span>
          </h1>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-ink-muted">
            拍一页课本，背一个单词，读一篇由你学过的词编织成的文章。
            这是为深圳职高英语词汇量身打造的、不急不徐的学习伴侣。
          </p>
        </header>

        {/* stats row */}
        <div className="mb-12 grid grid-cols-2 gap-px bg-rule/20 reveal reveal-1 md:mb-20">
          {[
            { label: "词库总量", value: totalWords },
            { label: "已掌握", value: masteredCount },
            { label: "待复习", value: reviewCount },
            { label: "今日学习", value: todayWords },
          ].map((item) => (
            <div key={item.label} className="bg-paper p-5">
              <div className="smallcaps mb-2">{item.label}</div>
              <div className="font-serif text-3xl font-light">{item.value}</div>
            </div>
          ))}
        </div>

        {/* entries */}
        <div className="space-y-0">
          {entries.map((entry, i) => {
            const Icon = entry.icon;
            return (
                <Link
                  key={entry.href}
                  href={entry.href}
                  className={`group flex items-start gap-4 border-t border-rule/20 py-6 transition-colors duration-500 hover:bg-paper-deep/50 reveal reveal-${i + 2} md:gap-6 md:py-7`}
                >
                  <span className="font-serif text-sm italic text-ink-muted">
                    {entry.glyph}
                  </span>
                  <div className="flex-1">
                    <h2 className="font-serif text-xl font-light group-hover:text-clay transition-colors duration-500">
                      {entry.label}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">{entry.desc}</p>
                  </div>
                  <ArrowRight
                    size={16}
                    className="mt-2 hidden text-ink-muted opacity-0 transition-all duration-500 group-hover:translate-x-1 group-hover:opacity-100 md:block"
                  />
                </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
