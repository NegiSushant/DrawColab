"use client";

import { InputHTMLAttributes, forwardRef, useId } from "react";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, className = "", id, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = error
    ? `${inputId}-error`
    : hint
      ? `${inputId}-hint`
      : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13px] font-medium text-ink-200">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={
          "h-10 w-full rounded-(--radius-control) bg-ink-850 px-3 text-sm text-ink-100 " +
          "placeholder:text-ink-500 transition-shadow duration-150 " +
          "shadow-[0_0_0_1px_var(--hairline-strong)] " +
          "hover:shadow-[0_0_0_1px_var(--hairline-strong)] " +
          "focus:outline-none focus:shadow-[0_0_0_2px_var(--color-accent-500)] " +
          (error ? "shadow-[0_0_0_1px_var(--color-bad-500)] " : "") +
          className
        }
        {...rest}
      />
      {error ? (
        <p id={`${inputId}-error`} className="text-[13px] text-bad-500">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-[13px] text-ink-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
