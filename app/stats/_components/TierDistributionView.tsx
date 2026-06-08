"use client";

import type { TierDistribution } from "@/lib/hooks";

interface TierDistributionViewProps {
  data: TierDistribution;
}

const ROWS: Array<{ key: keyof TierDistribution; label: string }> = [
  { key: "tier1", label: "初中基础 (Tier 1)" },
  { key: "tier2", label: "高中必备 (Tier 2)" },
  { key: "tier3", label: "职高专业 (Tier 3)" },
];

/**
 * TierDistributionView — 三级词库进度条。
 */
export function TierDistributionView({ data }: TierDistributionViewProps) {
  return (
    <div className="max-w-lg reveal reveal-2">
      <div className="smallcaps mb-4">词库分布</div>
      {ROWS.map((row) => {
        const tier = data[row.key];
        const pct =
          tier.total > 0 ? Math.round((tier.mastered / tier.total) * 100) : 0;
        return (
          <div key={row.key} className="mb-3">
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-sm">{row.label}</span>
              <span className="text-xs text-ink-soft">
                {tier.mastered}/{tier.total}
              </span>
            </div>
            <div className="h-1.5 bg-rule/15">
              <div
                className="h-1.5 bg-clay transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
