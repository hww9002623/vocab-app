"use client";

import { type ReactNode } from "react";
import { clsx } from "clsx";

export type PillOption<V extends string = string> = {
  label: string;
  value: V;
  icon?: ReactNode;
};

interface PillProps<V extends string> {
  options: ReadonlyArray<PillOption<V> | V>;
  value: V;
  onChange: (next: V) => void;
  size?: "sm" | "md";
  className?: string;
}

function normalize<V extends string>(opt: PillOption<V> | V): PillOption<V> {
  return typeof opt === "string" ? { label: opt, value: opt } : opt;
}

/**
 * Pill — 通用按钮组（筛选/模式选择）。
 *
 * 用法：
 *   <Pill
 *     options={[{label:"全部",value:"all"},{label:"新词",value:"new"}]}
 *     value={filter}
 *     onChange={setFilter}
 *   />
 */
export function Pill<V extends string = string>({
  options,
  value,
  onChange,
  size = "md",
  className,
}: PillProps<V>) {
  const padding = size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-xs";
  return (
    <div className={clsx("flex flex-wrap gap-1", className)}>
      {options.map((raw) => {
        const opt = normalize(raw);
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={clsx(
              "transition-colors",
              padding,
              active
                ? "bg-ink text-paper"
                : "text-ink-muted hover:text-ink border border-rule/20",
            )}
          >
            {opt.icon ? <span className="mr-1 inline-flex align-middle">{opt.icon}</span> : null}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
