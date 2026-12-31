"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap " +
  "transition-[background-color,box-shadow,color] duration-150 ease-out " +
  "disabled:opacity-40 disabled:pointer-events-none select-none";

const variants: Record<Variant, string> = {
  // The one strongest control on a view.
  primary:
    "bg-accent-500 text-white shadow-[0_1px_2px_var(--shadow-soft)] hover:bg-accent-400 active:bg-accent-600",
  secondary:
    "bg-ink-800 text-ink-100 shadow-[0_0_0_1px_var(--hairline-strong)] hover:bg-ink-700 active:bg-ink-800",
  ghost: "text-ink-300 hover:bg-ink-800 hover:text-ink-100",
  danger: "bg-bad-500 text-white hover:brightness-110",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-[var(--radius-control)]",
  md: "h-10 px-4 text-sm rounded-[var(--radius-control)]",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "secondary",
      size = "md",
      loading = false,
      disabled,
      className = "",
      children,
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...rest}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {children}
      </button>
    );
  },
);
