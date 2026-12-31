"use client";

import { useTheme } from "./ThemeProvider";
import { MoonIcon, SunIcon } from "./ui/icons";

/**
 * A two-way switch: a knob with material sliding in a recessed well.
 * The knob carries the icon of the theme it will switch to, so the
 * control says what it does rather than what is currently on.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label="Light mode"
      onClick={toggleTheme}
      className={
        "relative inline-flex h-8 w-[3.75rem] shrink-0 items-center rounded-full " +
        "bg-ink-800 p-1 transition-colors duration-200 ease-out " +
        "shadow-[inset_0_1px_2px_var(--shadow-soft),0_0_0_1px_var(--hairline)] " +
        "hover:bg-ink-700 " +
        className
      }
    >
      {/* Both icons sit in the well; the knob covers the inactive one. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-between px-2 text-ink-500"
      >
        <SunIcon className="size-3.5" />
        <MoonIcon className="size-3.5" />
      </span>

      <span
        aria-hidden="true"
        className={
          "relative z-10 grid size-6 place-items-center rounded-full " +
          "bg-ink-100 text-ink-900 " +
          "shadow-[0_1px_2px_var(--shadow-soft),0_2px_6px_-1px_var(--shadow-deep)] " +
          "transition-transform duration-200 ease-out " +
          (isLight ? "translate-x-[1.75rem]" : "translate-x-0")
        }
      >
        {isLight ? (
          <SunIcon className="size-3.5" />
        ) : (
          <MoonIcon className="size-3.5" />
        )}
      </span>
    </button>
  );
}
