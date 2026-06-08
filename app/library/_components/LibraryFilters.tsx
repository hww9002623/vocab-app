"use client";

import { Search } from "lucide-react";
import { Pill } from "@/components/ui";
import type { TierFilter, StatusFilter } from "@/lib/hooks";

const TIER_OPTIONS = [
  { label: "全部", value: "all" },
  { label: "初中", value: "tier1" },
  { label: "高中", value: "tier2" },
  { label: "职高", value: "tier3" },
] as const;

const STATUS_OPTIONS = [
  { label: "全部", value: "all" },
  { label: "新词", value: "new" },
  { label: "学习中", value: "learning" },
  { label: "已掌握", value: "mastered" },
] as const;

interface LibraryFiltersProps {
  search: string;
  tier: TierFilter;
  status: StatusFilter;
  onSearchChange: (v: string) => void;
  onTierChange: (v: TierFilter) => void;
  onStatusChange: (v: StatusFilter) => void;
}

export function LibraryFilters({
  search,
  tier,
  status,
  onSearchChange,
  onTierChange,
  onStatusChange,
}: LibraryFiltersProps) {
  return (
    <>
      <div className="mb-6 space-y-3 reveal reveal-1">
        <div className="relative w-full">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            placeholder="搜索单词或释义..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full border border-rule/30 bg-paper-soft py-2.5 pl-9 pr-3 text-sm outline-none transition-colors focus:border-ink/40"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Pill<TierFilter>
            options={TIER_OPTIONS as unknown as ReadonlyArray<{ label: string; value: TierFilter }>}
            value={tier}
            onChange={onTierChange}
            size="sm"
          />
          <Pill<StatusFilter>
            options={STATUS_OPTIONS as unknown as ReadonlyArray<{ label: string; value: StatusFilter }>}
            value={status}
            onChange={onStatusChange}
            size="sm"
          />
        </div>
      </div>
    </>
  );
}
