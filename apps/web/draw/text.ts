import type { Shape } from "./types";
import {
  FONT_FAMILIES,
  FONT_SIZES,
  resolveStyle,
  styleAlpha,
  type ShapeStyle,
  type TextAlign,
} from "./style";

/** Excalidraw's default font size for the "S" (small) text preset. */
export const TEXT_FONT_SIZE = FONT_SIZES.M;

/** Excalidraw's default font stack for hand-drawn text. */
export const TEXT_FONT_FAMILY = FONT_FAMILIES.hand;

/** Multiplier applied to fontSize to get the baseline-to-baseline distance. */
export const TEXT_LINE_HEIGHT = 1.25;

/** Padding (in px) added around the text box for hit testing. */
export const TEXT_HIT_PADDING = 4;

export type TextShape = Extract<Shape, { type: "text" }>;

/** Builds the canvas font string for a given size and face. */
export function fontString(
  fontSize: number,
  fontFamily: string = TEXT_FONT_FAMILY,
): string {
  return `${fontSize}px ${fontFamily}`;
}

/** The px size and font stack a shape's style asks for. */
export function textFont(style: ShapeStyle): {
  fontSize: number;
  fontFamily: string;
} {
  return {
    fontSize: FONT_SIZES[style.fontSize],
    fontFamily: FONT_FAMILIES[style.fontFamily],
  };
}

/** The x a line starts at, given the box's left edge and its width. */
export function alignOffset(
  align: TextAlign,
  boxWidth: number,
  lineWidth: number,
): number {
  if (align === "center") return (boxWidth - lineWidth) / 2;
  if (align === "right") return boxWidth - lineWidth;
  return 0;
}

/** Distance between the top of one line and the top of the next. */
export function lineHeight(fontSize: number): number {
  return fontSize * TEXT_LINE_HEIGHT;
}

/**
 * Splits text into rendered lines. An empty string still yields one line so
 * the caret has somewhere to sit.
 */
export function splitLines(text: string): string[] {
  return text.split("\n");
}

/**
 * Measures a text block. Uses the provided context when available so the
 * result matches what will actually be painted; falls back to a rough
 * per-character estimate when no context is supplied (e.g. in tests).
 */
export function measureText(
  text: string,
  fontSize: number,
  ctx?: CanvasRenderingContext2D | null,
  fontFamily: string = TEXT_FONT_FAMILY,
): { width: number; height: number } {
  const lines = splitLines(text);

  let width = 0;

  if (ctx) {
    const previousFont = ctx.font;
    ctx.font = fontString(fontSize, fontFamily);
    for (const line of lines) {
      width = Math.max(width, ctx.measureText(line).width);
    }
    ctx.font = previousFont;
  } else {
    // Rough fallback: average glyph width is ~0.55em for the default stack.
    for (const line of lines) {
      width = Math.max(width, line.length * fontSize * 0.55);
    }
  }

  return { width, height: lines.length * lineHeight(fontSize) };
}

/** Measures a text shape using its own style. */
export function measureTextShape(
  shape: TextShape,
  ctx?: CanvasRenderingContext2D | null,
): { width: number; height: number } {
  const { fontSize, fontFamily } = textFont(resolveStyle(shape.style));
  return measureText(shape.text, fontSize, ctx, fontFamily);
}

/**
 * Hit test for a text shape. Text is anchored at its top-left corner, so the
 * box spans from (x, y) to (x + width, y + height).
 */
export function isPointInText(
  px: number,
  py: number,
  shape: TextShape,
  ctx?: CanvasRenderingContext2D | null,
  padding: number = TEXT_HIT_PADDING,
): boolean {
  const { width, height } = measureTextShape(shape, ctx);

  return (
    px >= shape.x - padding &&
    px <= shape.x + width + padding &&
    py >= shape.y - padding &&
    py <= shape.y + height + padding
  );
}

/**
 * Finds the topmost text shape under the point, or null. Later shapes are
 * drawn on top, so the search runs back-to-front.
 */
export function findTextAt(
  shapes: Shape[],
  px: number,
  py: number,
  ctx?: CanvasRenderingContext2D | null,
): TextShape | null {
  for (let i = shapes.length - 1; i >= 0; i--) {
    const shape = shapes[i]!;
    if (shape.type === "text" && isPointInText(px, py, shape, ctx)) {
      return shape;
    }
  }

  return null;
}

/**
 * Paints a text block using the shape's own style. Text is filled, so the
 * stroke colour becomes the glyph colour.
 */
export function drawText(
  ctx: CanvasRenderingContext2D,
  shape: TextShape,
): void {
  const lines = splitLines(shape.text);
  const style = resolveStyle(shape.style);
  const { fontSize, fontFamily } = textFont(style);
  const step = lineHeight(fontSize);

  ctx.save();
  ctx.globalAlpha = styleAlpha(style);
  ctx.fillStyle = style.stroke;

  ctx.font = fontString(fontSize, fontFamily);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  // The box is as wide as its longest line, so alignment is measured against
  // that rather than against each line's own width.
  const boxWidth = measureText(shape.text, fontSize, ctx, fontFamily).width;

  lines.forEach((line, index) => {
    const lineWidth = ctx.measureText(line).width;
    const x = shape.x + alignOffset(style.textAlign, boxWidth, lineWidth);
    ctx.fillText(line, x, shape.y + index * step);
  });

  ctx.restore();
}

/**
 * Replaces a text shape's content in place, returning a new array. Used when
 * an existing text is re-edited.
 */
export function updateText(
  shapes: Shape[],
  id: string,
  text: string,
): Shape[] {
  return shapes.map((shape) =>
    shape.type === "text" && shape.id === id ? { ...shape, text } : shape,
  );
}
