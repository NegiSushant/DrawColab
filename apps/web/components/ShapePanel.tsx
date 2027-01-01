"use client";

import { useEffect, useState } from "react";
import {
  BACKGROUND_COLORS,
  STROKE_COLORS,
  STROKE_WIDTHS,
  type ArrowType,
  type Arrowheads,
  type Edges,
  type FontFamily,
  type FontSize,
  type Pressure,
  type ShapeStyle,
  type Sloppiness,
  type StrokeStyle,
  type TextAlign,
} from "../draw/style";
import type { Tool } from "./Canvas";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ArrowCurvedIcon,
  ArrowElbowIcon,
  ArrowheadEndIcon,
  ArrowheadNoneIcon,
  ArrowStraightIcon,
  BringForwardIcon,
  BringToFrontIcon,
  CalmIcon,
  FontCodeIcon,
  FontHandIcon,
  FontNormalIcon,
  FontSerifIcon,
  FontSizeLargeIcon,
  FontSizeMediumIcon,
  FontSizeSmallIcon,
  FontSizeXLargeIcon,
  PressureOffIcon,
  PressureOnIcon,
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
 *
 * Which sections appear depends on the active tool: a pen has no edges to
 * round, an arrow has no background to fill, and text has no stroke width.
 * Showing a control that cannot affect the shape is worse than hiding it.
 */

/** Every section the panel can render, in the order they appear. */
type SectionId =
  | "stroke"
  | "background"
  | "strokeWidth"
  | "strokeStyle"
  | "sloppiness"
  | "edges"
  | "pressure"
  | "arrowType"
  | "arrowheads"
  | "fontFamily"
  | "fontSize"
  | "textAlign"
  | "opacity"
  | "layers";

const FULL_SECTIONS: SectionId[] = [
  "stroke",
  "background",
  "strokeWidth",
  "strokeStyle",
  "sloppiness",
  "edges",
  "opacity",
  "layers",
];

/**
 * The sections each tool shows. `select` and `hand` fall back to the full
 * set, which is what a selection made with the select tool needs.
 */
const SECTIONS_BY_TOOL: Partial<Record<Tool, SectionId[]>> = {
  pencil: ["stroke", "background", "strokeWidth", "pressure", "opacity"],
  rect: FULL_SECTIONS,
  circle: [
    "stroke",
    "background",
    "strokeWidth",
    "strokeStyle",
    "sloppiness",
    "opacity",
    "layers",
  ],
  line: FULL_SECTIONS,
  arrow: [
    "stroke",
    "strokeWidth",
    "strokeStyle",
    "sloppiness",
    "arrowType",
    "arrowheads",
    "opacity",
    "layers",
  ],
  text: [
    "stroke",
    "fontFamily",
    "fontSize",
    "textAlign",
    "opacity",
    "layers",
  ],
};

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

const PRESSURE: { id: Pressure; label: string; Icon: typeof PressureOnIcon }[] = [
  { id: "none", label: "Constant width", Icon: PressureOffIcon },
  { id: "simulated", label: "Simulated pressure", Icon: PressureOnIcon },
];

const ARROW_TYPES: { id: ArrowType; label: string; Icon: typeof ArrowStraightIcon }[] = [
  { id: "straight", label: "Straight", Icon: ArrowStraightIcon },
  { id: "curved", label: "Curved", Icon: ArrowCurvedIcon },
  { id: "elbow", label: "Elbow", Icon: ArrowElbowIcon },
];

const ARROWHEADS: { id: Arrowheads; label: string; Icon: typeof ArrowheadEndIcon }[] = [
  { id: "none", label: "No arrowhead", Icon: ArrowheadNoneIcon },
  { id: "end", label: "Arrowhead at end", Icon: ArrowheadEndIcon },
];

const FONT_FAMILIES: { id: FontFamily; label: string; Icon: typeof FontHandIcon }[] = [
  { id: "hand", label: "Hand-drawn", Icon: FontHandIcon },
  { id: "normal", label: "Normal", Icon: FontNormalIcon },
  { id: "code", label: "Code", Icon: FontCodeIcon },
  { id: "serif", label: "Serif", Icon: FontSerifIcon },
];

const FONT_SIZES: { id: FontSize; label: string; Icon: typeof FontSizeSmallIcon }[] = [
  { id: "S", label: "Small", Icon: FontSizeSmallIcon },
  { id: "M", label: "Medium", Icon: FontSizeMediumIcon },
  { id: "L", label: "Large", Icon: FontSizeLargeIcon },
  { id: "XL", label: "Extra large", Icon: FontSizeXLargeIcon },
];

const TEXT_ALIGN: { id: TextAlign; label: string; Icon: typeof AlignLeftIcon }[] = [
  { id: "left", label: "Align left", Icon: AlignLeftIcon },
  { id: "center", label: "Align centre", Icon: AlignCenterIcon },
  { id: "right", label: "Align right", Icon: AlignRightIcon },
];

export default function ShapePanel({
  tool,
  style,
  hasSelection,
  onChange,
  onReorder,
}: {
  tool: Tool;
  style: ShapeStyle;
  hasSelection: boolean;
  onChange: (patch: Partial<ShapeStyle>) => void;
  onReorder: (direction: "front" | "back" | "forward" | "backward") => void;
}) {
  const sections = SECTIONS_BY_TOOL[tool] ?? FULL_SECTIONS;
  const last = sections[sections.length - 1];

  const render = (id: SectionId) => {
    switch (id) {
      case "stroke":
        return (
          <Section key={id} label="Stroke" last={id === last}>
            <Swatches
              colors={STROKE_COLORS}
              value={style.stroke}
              onSelect={(stroke) => onChange({ stroke })}
              labelFor={(color) => `Stroke ${color}`}
            />
          </Section>
        );

      case "background":
        return (
          <Section key={id} label="Background" last={id === last}>
            <Swatches
              colors={BACKGROUND_COLORS}
              value={style.background}
              onSelect={(background) => onChange({ background })}
              labelFor={(color) =>
                color === "transparent" ? "No fill" : `Background ${color}`
              }
            />
          </Section>
        );

      case "strokeWidth":
        return (
          <Section key={id} label="Stroke width" last={id === last}>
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
        );

      case "strokeStyle":
        return (
          <Section key={id} label="Stroke style" last={id === last}>
            <IconRow
              options={STROKE_STYLES}
              value={style.strokeStyle}
              onSelect={(strokeStyle) => onChange({ strokeStyle })}
            />
          </Section>
        );

      case "sloppiness":
        return (
          <Section key={id} label="Sloppiness" last={id === last}>
            <IconRow
              options={SLOPPINESS}
              value={style.sloppiness}
              onSelect={(sloppiness) => onChange({ sloppiness })}
            />
          </Section>
        );

      case "edges":
        return (
          <Section key={id} label="Edges" last={id === last}>
            <IconRow
              options={EDGES}
              value={style.edges}
              onSelect={(edges) => onChange({ edges })}
            />
          </Section>
        );

      case "pressure":
        return (
          <Section key={id} label="Pressure" last={id === last}>
            <IconRow
              options={PRESSURE}
              value={style.pressure}
              onSelect={(pressure) => onChange({ pressure })}
            />
          </Section>
        );

      case "arrowType":
        return (
          <Section key={id} label="Arrow type" last={id === last}>
            <IconRow
              options={ARROW_TYPES}
              value={style.arrowType}
              onSelect={(arrowType) => onChange({ arrowType })}
            />
          </Section>
        );

      case "arrowheads":
        return (
          <Section key={id} label="Arrowheads" last={id === last}>
            <IconRow
              options={ARROWHEADS}
              value={style.arrowheads}
              onSelect={(arrowheads) => onChange({ arrowheads })}
            />
          </Section>
        );

      case "fontFamily":
        return (
          <Section key={id} label="Font family" last={id === last}>
            <IconRow
              options={FONT_FAMILIES}
              value={style.fontFamily}
              onSelect={(fontFamily) => onChange({ fontFamily })}
            />
          </Section>
        );

      case "fontSize":
        return (
          <Section key={id} label="Font size" last={id === last}>
            <IconRow
              options={FONT_SIZES}
              value={style.fontSize}
              onSelect={(fontSize) => onChange({ fontSize })}
            />
          </Section>
        );

      case "textAlign":
        return (
          <Section key={id} label="Text align" last={id === last}>
            <IconRow
              options={TEXT_ALIGN}
              value={style.textAlign}
              onSelect={(textAlign) => onChange({ textAlign })}
            />
          </Section>
        );

      case "opacity":
        return (
          <Section key={id} label="Opacity" last={id === last}>
            <OpacitySlider
              value={style.opacity}
              onChange={(opacity) => onChange({ opacity })}
            />
          </Section>
        );

      case "layers":
        return (
          <Section key={id} label="Layers" last={id === last}>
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
        );
    }
  };

  return (
    <aside
      aria-label="Shape properties"
      className="pointer-events-auto fixed left-4 top-24 z-20 w-56 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-surface bg-ink-900/90 p-3 backdrop-blur-md shadow-[0_0_0_1px_var(--hairline-strong),0_12px_32px_-8px_var(--shadow-deep)]"
    >
      {sections.map(render)}
    </aside>
  );
}

/** A row of mutually exclusive icon buttons. */
function IconRow<T extends string>({
  options,
  value,
  onSelect,
}: {
  options: { id: T; label: string; Icon: (props: { className?: string }) => React.ReactElement }[];
  value: T;
  onSelect: (id: T) => void;
}) {
  return (
    <div className="flex gap-1.5">
      {options.map(({ id, label, Icon }) => (
        <IconButton
          key={id}
          label={label}
          active={value === id}
          onClick={() => onSelect(id)}
        >
          <Icon className="size-4" />
        </IconButton>
      ))}
    </div>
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
