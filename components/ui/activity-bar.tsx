"use client";

import { useMemo } from "react";

export interface ActivityBarDatum {
  label: string;
  value: number;
}

interface ActivityBarProps {
  data: ReadonlyArray<ActivityBarDatum>;
  maxValue?: number;
  height?: number;
  className?: string;
}

/**
 * ActivityBar — 7 日活动柱状图（纯 SVG，不引新依赖）。
 *
 * - data: [{label, value}] 数组（通常 7 项）
 * - maxValue: 外部指定上限；缺省时取数据最大值
 * - height: SVG viewBox 高度（默认 128）
 *
 * 视觉：clay 强调色柱体 + 顶部数值 + 底部 smallcaps 标签
 */
export function ActivityBar({
  data,
  maxValue,
  height = 128,
  className,
}: ActivityBarProps) {
  const max = useMemo(() => {
    if (typeof maxValue === "number") return Math.max(maxValue, 1);
    return Math.max(...data.map((d) => d.value), 1);
  }, [data, maxValue]);

  return (
    <div className={"w-full " + (className ?? "")}>
      <svg
        viewBox={`0 0 ${data.length * 40} ${height + 30}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height: height + 30 }}
        role="img"
        aria-label="近 7 日活动"
      >
        {data.map((d, i) => {
          const x = i * 40 + 8;
          const w = 24;
          const usableH = height - 16;
          const ratio = d.value / max;
          const h = Math.max(2, Math.round(ratio * usableH));
          const y = height - h;
          return (
            <g key={i}>
              <text
                x={x + w / 2}
                y={y - 4}
                textAnchor="middle"
                fontSize="9"
                fill="var(--color-ink-muted)"
                fontFamily="var(--font-sans)"
              >
                {d.value}
              </text>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill="var(--color-clay)"
                opacity={0.8}
              />
              <text
                x={x + w / 2}
                y={height + 18}
                textAnchor="middle"
                fontSize="9"
                fill="var(--color-ink-muted)"
                fontFamily="var(--font-sans)"
                letterSpacing="0.12em"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
