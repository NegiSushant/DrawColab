"use client";

import { useEffect, useState } from "react";
import { Tool } from "./Canvas";
import {
  ArrowIcon,
  CircleIcon,
  EraserIcon,
  HandIcon,
  LineIcon,
  PenIcon,
  RectIcon,
  SelectIcon,
  TextIcon,
} from "./ui/icons";

type ToolDef = {
  id: Tool;
  label: string;
  shortcut: string;
  Icon: (props: { className?: string }) => React.ReactElement;
};

const TOOLS: ToolDef[] = [
  { id: "select", label: "Select", shortcut: "V", Icon: SelectIcon },
  { id: "hand", label: "Hand", shortcut: "H", Icon: HandIcon },
  { id: "pencil", label: "Pen", shortcut: "P", Icon: PenIcon },
  { id: "rect", label: "Rectangle", shortcut: "R", Icon: RectIcon },
  { id: "circle", label: "Ellipse", shortcut: "O", Icon: CircleIcon },
  { id: "line", label: "Line", shortcut: "L", Icon: LineIcon },
  { id: "arrow", label: "Arrow", shortcut: "A", Icon: ArrowIcon },
  { id: "text", label: "Text", shortcut: "T", Icon: TextIcon },
  { id: "erase", label: "Eraser", shortcut: "E", Icon: EraserIcon },
];

export default function CanvasTopBar({
  selectedTool,
  setSelectedTool,
  menu,
}: {
  selectedTool: Tool;
  setSelectedTool: (s: Tool) => void;
  menu: React.ReactNode;
}) {
  const [hovered, setHovered] = useState<Tool | null>(null);
  const [focused, setFocused] = useState<Tool | null>(null);

  // Keyboard shortcuts, ignored while a text field has focus.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const match = TOOLS.find(
        (tool) => tool.shortcut.toLowerCase() === event.key.toLowerCase(),
      );
      if (match) {
        event.preventDefault();
        setSelectedTool(match.id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setSelectedTool]);

  const active = TOOLS.find((tool) => tool.id === selectedTool);
  const announced = TOOLS.find((tool) => tool.id === (hovered ?? focused));

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-20 flex justify-center px-4">
      <div className="pointer-events-auto flex flex-col items-center gap-2">
        <div className="flex items-start gap-2">
          {/* The menu sits to the left of the island, matching the reference. */}
          <div className="flex h-[3.25rem] items-center rounded-island bg-ink-900/85 px-1.5 backdrop-blur-md shadow-[0_0_0_1px_var(--hairline-strong),0_12px_32px_-8px_var(--shadow-deep)]">
            {menu}
          </div>

          <div
            role="toolbar"
            aria-label="Drawing tools"
            aria-orientation="horizontal"
            className="flex items-center gap-1 rounded-island bg-ink-900/85 p-1.5 backdrop-blur-md shadow-[0_0_0_1px_var(--hairline-strong),0_12px_32px_-8px_var(--shadow-deep)]"
          >
            {TOOLS.map(({ id, label, shortcut, Icon }) => {
              const isActive = id === selectedTool;
              return (
                <button
                  key={id}
                  type="button"
                  aria-label={`${label} (${shortcut})`}
                  aria-pressed={isActive}
                  onClick={() => setSelectedTool(id)}
                  onMouseEnter={() => setHovered(id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setFocused(id)}
                  onBlur={() => setFocused(null)}
                  className={
                    "relative grid size-10 place-items-center rounded-[calc(var(--radius-island)-0.375rem)] " +
                    "transition-[background-color,color] duration-150 ease-out " +
                    (isActive
                      ? "bg-ink-700 text-ink-50"
                      : "text-ink-400 hover:bg-ink-800 hover:text-ink-100")
                  }
                >
                  <Icon className="size-4.5" />
                  {/* The active marker is a ring, never a glow. */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[calc(var(--radius-island)-0.375rem)] shadow-[inset_0_0_0_1px_var(--hairline-strong)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* The tooltip sits below the island and never shifts it. */}
        <div
          aria-hidden="true"
          className="h-6 text-[12px] leading-6 text-ink-300 transition-opacity duration-150"
          style={{ opacity: announced ? 1 : 0 }}
        >
          {announced && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-900/90 px-2.5 shadow-[0_0_0_1px_var(--hairline-strong)] backdrop-blur">
              {announced.label}
              <kbd className="rounded bg-ink-800 px-1 font-sans text-[11px] text-ink-400">
                {announced.shortcut}
              </kbd>
            </span>
          )}
        </div>

        <p className="text-[12px] text-ink-400">
          Scroll to pan, Ctrl and scroll to zoom, or hold Space and drag.
        </p>

        {/* Screen readers get the current tool without the visual tooltip. */}
        <span className="sr-only" role="status">
          {active ? `${active.label} selected` : ""}
        </span>
      </div>
    </div>
  );
}
