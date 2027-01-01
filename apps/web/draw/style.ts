/**
 * The look of a shape, independent of its geometry.
 *
 * Every shape carries one of these. Shapes drawn before this existed have no
 * `style` field, so `resolveStyle` fills in the defaults rather than every
 * call site having to guard.
 */

export type StrokeStyle = "solid" | "dashed" | "dotted";
export type Sloppiness = "architect" | "artist" | "cartoonist";
export type Edges = "sharp" | "round";
export type Pressure = "none" | "simulated";
export type ArrowType = "straight" | "curved" | "elbow";
export type Arrowheads = "none" | "end";
export type FontFamily = "hand" | "normal" | "code" | "serif";
export type FontSize = "S" | "M" | "L" | "XL";
export type TextAlign = "left" | "center" | "right";

export type ShapeStyle = {
  /** Outline colour. */
  stroke: string;
  /** Fill colour, or "transparent" for no fill. */
  background: string;
  /** Outline width in px. */
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  /** 0-100. */
  opacity: number;
  sloppiness: Sloppiness;
  edges: Edges;
  /** Whether the pen varies its width with drawing speed. */
  pressure: Pressure;
  arrowType: ArrowType;
  arrowheads: Arrowheads;
  fontFamily: FontFamily;
  fontSize: FontSize;
  textAlign: TextAlign;
};

/** The palette offered by the panel. Index 0 is the default. */
export const STROKE_COLORS = [
  "#f4f6f8",
  "#e03131",
  "#2f9e44",
  "#1971c2",
  "#f08c00",
] as const;

/** Backgrounds are the same hues, muted, plus "no fill". */
export const BACKGROUND_COLORS = [
  "transparent",
  "#5c2b2b",
  "#2b4a33",
  "#1e3a5f",
  "#5c4419",
] as const;

export const STROKE_WIDTHS = [1, 2, 4] as const;

/** The four text sizes, in px. */
export const FONT_SIZES: Record<FontSize, number> = {
  S: 16,
  M: 20,
  L: 28,
  XL: 36,
};

/** The four text faces. `hand` is the default and matches Excalidraw. */
export const FONT_FAMILIES: Record<FontFamily, string> = {
  hand: "Virgil, Segoe UI Emoji, Helvetica, Arial, sans-serif",
  normal: "Helvetica, Segoe UI Emoji, Arial, sans-serif",
  code: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  serif: "Georgia, Times New Roman, serif",
};

export const DEFAULT_STYLE: ShapeStyle = {
  stroke: STROKE_COLORS[0],
  background: BACKGROUND_COLORS[0],
  strokeWidth: 2,
  strokeStyle: "solid",
  opacity: 100,
  sloppiness: "architect",
  edges: "sharp",
  pressure: "simulated",
  arrowType: "straight",
  arrowheads: "end",
  fontFamily: "hand",
  fontSize: "M",
  textAlign: "left",
};

/** Dash pattern per stroke style, scaled by the stroke width. */
export function dashPattern(
  strokeStyle: StrokeStyle,
  strokeWidth: number,
): number[] {
  if (strokeStyle === "dashed") return [strokeWidth * 4, strokeWidth * 3];
  if (strokeStyle === "dotted") return [strokeWidth * 0.1, strokeWidth * 2.5];
  return [];
}

/**
 * Reads a shape's style, filling in anything missing. Shapes persisted before
 * the style model existed come back without one.
 */
export function resolveStyle(style?: Partial<ShapeStyle> | null): ShapeStyle {
  return { ...DEFAULT_STYLE, ...(style ?? {}) };
}

/** True when the shape should be filled rather than left hollow. */
export function hasBackground(style: ShapeStyle): boolean {
  return style.background !== "transparent";
}

/** The global alpha a shape should be painted at. */
export function styleAlpha(style: ShapeStyle): number {
  return Math.max(0, Math.min(100, style.opacity)) / 100;
}
