"use client";

import { useEffect, useState } from "react";
import {
  BACKGROUND_COLORS,
  STROKE_COLORS,
  STROKE_WIDTHS,
  type Edges,
  type ShapeStyle,
  type Sloppiness,
  type StrokeStyle,
} from "../draw/style";
import {
  BringForwardIcon,
  BringToFrontIcon,
  CalmIcon,
  RoundCornersIcon,
  SendBackwardIcon,
  SendToBackIcon,
  SharpCornersIcon,
  SloppyIcon,
  StrokeDashedIcon,
  StrokeDottedIcon,
  StrokeSolidIcon,
  WildIcon,
} from "./ui/icons";

/**
 * The shape properties panel.
 *
 * It shows the style of the current selection, or the style the next shape
 * will be drawn with when nothing is selected. Every control writes through
 * `onChange`, which the board applies to the selection and to the store.
 */

const STROKE_STYLES: { id: StrokeStyle; label: string; Icon: typeof StrokeSolidIcon }[] = [
  { id: "solid", label: "Solid", Icon: StrokeSolidIcon },
  { id: "dashed", label: "Dashed", Icon: StrokeDashedIcon },
  { id: "dotted", label: "Dotted", Icon: StrokeDottedIcon },
];

const SLOPPINESS: { id: Sloppiness; label: string; Icon: typeof CalmIcon }[] = [
  { id: "architect", label: "Architect", Icon: CalmIcon },
  { id: "artist", label: "Artist", Icon: SloppyIcon },
  { id: "cartoonist", label: "Cartoonist", Icon: WildIcon },
];

const EDGES: { id: Edges; label: string; Icon: typeof SharpCornersIcon }[] = [
  { id: "sharp", label: "Sharp", Icon: SharpCornersIcon },
  { id: "round", label: "Round", Icon: RoundCornersIcon },
];

export default function ShapePanel({
  style,
  hasSelection,
  onChange,
  onReorder,
}: {
  style: ShapeStyle;
  hasSelection: boolean;
  onChange: (patch: Partial<ShapeStyle>) => void;
  onReorder: (direction: "front" | "back" | "forward" | "backward") => void;
}) {
  return (
    <aside
      aria-label="Shape properties"
      className="pointer-events-auto fixed left-4 top-24 z-20 w-56 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-surface bg-ink-900/90 p-3 backdrop-blur-md shadow-[0_0_0_1px_var(--hairline-strong),0_12px_32px_-8px_var(--shadow-deep)]"
    >
      <Section label="Stroke">
        <Swatches
          colors={STROKE_COLORS}
          value={style.stroke}
          onSelect={(stroke) => onChange({ stroke })}
          labelFor={(color) => `Stroke ${color}`}
        />
      </Section>

      <Section label="Background">
        <Swatches
          colors={BACKGROUND_COLORS}
          value={style.background}
          onSelect={(background) => onChange({ background })}
          labelFor={(color) =>
            color === "transparent" ? "No fill" : `Background ${color}`
          }
        />
      </Section>

      <Section label="Stroke width">
        <div className="flex gap-1.5">
          {STROKE_WIDTHS.map((width) => (
            <IconButton
              key={width}
              label={`${width}px`}
              active={style.strokeWidth === width}
              onClick={() => onChange({ strokeWidth: width })}
            >
              <span
                aria-hidden="true"
                className="block w-5 rounded-full bg-current"
                style={{ height: width }}
              />
            </IconButton>
          ))}
        </div>
      </Section>

      <Section label="Stroke style">
        <div className="flex gap-1.5">
          {STROKE_STYLES.map(({ id, label, Icon }) => (
            <IconButton
              key={id}
              label={label}
              active={style.strokeStyle === id}
              onClick={() => onChange({ strokeStyle: id })}
            >
              <Icon className="size-4" />
            </IconButton>
          ))}
        </div>
      </Section>

      <Section label="Sloppiness">
        <div className="flex gap-1.5">
          {SLOPPINESS.map(({ id, label, Icon }) => (
            <IconButton
              key={id}
              label={label}
              active={style.sloppiness === id}
              onClick={() => onChange({ sloppiness: id })}
            >
              <Icon className="size-4" />
            </IconButton>
          ))}
        </div>
      </Section>

      <Section label="Edges">
        <div className="flex gap-1.5">
          {EDGES.map(({ id, label, Icon }) => (
            <IconButton
              key={id}
              label={label}
              active={style.edges === id}
              onClick={() => onChange({ edges: id })}
            >
              <Icon className="size-4" />
            </IconButton>
          ))}
        </div>
      </Section>

      <Section label="Opacity">
        <OpacitySlider
          value={style.opacity}
          onChange={(opacity) => onChange({ opacity })}
        />
      </Section>

      <Section label="Layers" last>
        <div className="flex gap-1.5">
          <IconButton
            label="Send to back"
            disabled={!hasSelection}
            onClick={() => onReorder("back")}
          >
            <SendToBackIcon className="size-4" />
          </IconButton>
          <IconButton
            label="Send backward"
            disabled={!hasSelection}
            onClick={() => onReorder("backward")}
          >
            <SendBackwardIcon className="size-4" />
          </IconButton>
          <IconButton
            label="Bring forward"
            disabled={!hasSelection}
            onClick={() => onReorder("forward")}
          >
            <BringForwardIcon className="size-4" />
          </IconButton>
          <IconButton
            label="Bring to front"
            disabled={!hasSelection}
            onClick={() => onReorder("front")}
          >
            <BringToFrontIcon className="size-4" />
          </IconButton>
        </div>
      </Section>
    </aside>
  );
}

function Section({
  label,
  last,
  children,
}: {
  label: string;
  last?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={last ? "" : "pb-3"}>
      <p className="pb-1.5 text-[11px] uppercase tracking-wide text-ink-500">
        {label}
      </p>
      {children}
    </div>
  );
}

function Swatches({
  colors,
  value,
  onSelect,
  labelFor,
}: {
  colors: readonly string[];
  value: string;
  onSelect: (color: string) => void;
  labelFor: (color: string) => string;
}) {
  return (
    <div className="flex gap-1.5">
      {colors.map((color) => {
        const active = value === color;
        const transparent = color === "transparent";

        return (
          <button
            key={color}
            type="button"
            aria-label={labelFor(color)}
            aria-pressed={active}
            onClick={() => onSelect(color)}
            className={
              "grid size-7 place-items-center rounded-control transition-transform duration-150 ease-out " +
              (active
                ? "shadow-[0_0_0_2px_var(--color-ink-900),0_0_0_3.5px_var(--color-accent-400)]"
                : "shadow-[0_0_0_1px_var(--hairline-strong)] hover:scale-105")
            }
            style={{
              background: transparent ? "transparent" : color,
            }}
          >
            {transparent && (
              // A diagonal slash reads as "no fill" without a label.
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-7 text-ink-500"
              >
                <path
                  d="M5 19L19 5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}

function IconButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      title={label}
      onClick={onClick}
      className={
        "grid size-8 place-items-center rounded-control transition-colors duration-150 ease-out " +
        (disabled
          ? "cursor-not-allowed text-ink-600"
          : active
            ? "bg-ink-700 text-ink-50 shadow-[inset_0_0_0_1px_var(--hairline-strong)]"
            : "text-ink-400 hover:bg-ink-800 hover:text-ink-100")
      }
    >
      {children}
    </button>
  );
}

/**
 * Opacity runs 0-100. The value sits under the track rather than on the
 * thumb, so the digits never collide with the handle while dragging.
 */
function OpacitySlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const [live, setLive] = useState(value);

  // Follow the selection when it changes from outside.
  useEffect(() => {
    setLive(value);
  }, [value]);

  return (
    <div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={live}
        aria-label="Opacity"
        onChange={(event) => {
          const next = Number(event.target.value);
          setLive(next);
          onChange(next);
        }}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-700 accent-accent-500"
      />
      <div className="flex justify-between pt-1 text-[11px] text-ink-500">
        <span>0</span>
        <span className="tnum text-ink-300">{live}</span>
        <span>100</span>
      </div>
    </div>
  );
}
