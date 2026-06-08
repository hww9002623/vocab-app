"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { clsx } from "clsx";

export type ButtonVariant = "ink" | "ghost" | "outline";
export type ButtonSize = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT: Record<ButtonVariant, string> = {
  ink: "btn-ink",
  ghost: "btn-ghost",
  outline:
    "border border-rule/30 bg-transparent text-ink hover:border-ink/60 px-5 py-2.5 text-sm",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "",
};

/**
 * Button — 封装 .btn-ink / .btn-ghost 的统一按钮。
 *
 * - variant: ink | ghost | outline
 * - size: sm | md（md 走 .btn-ink 内部 padding；sm 走小一号的 padding）
 * - loading: true 时禁用并显示文字 loading…
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "ink",
    size = "md",
    loading,
    disabled,
    leftIcon,
    rightIcon,
    className,
    children,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || loading}
      className={clsx(
        "inline-flex items-center justify-center gap-2 transition-all",
        VARIANT[variant],
        SIZE[size],
        loading && "opacity-70",
        className,
      )}
      {...rest}
    >
      {leftIcon ? <span className="inline-flex">{leftIcon}</span> : null}
      <span>{loading ? "处理中…" : children}</span>
      {rightIcon ? <span className="inline-flex">{rightIcon}</span> : null}
    </button>
  );
});
