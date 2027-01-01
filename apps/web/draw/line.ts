import type { Shape } from "./types";
import { roughCanvas, roughOptions, seedFromId } from "./rough";
import { resolveStyle, styleAlpha } from "./style";

export type LineShape = Extract<Shape, { type: "line" }>;

/** Stroke width of the line, in px. */
export const LINE_STROKE_WIDTH = 2;

/** How far (in px) from the line still counts as a hit. */
export const LINE_HIT_TOLERANCE = 5;

/** Below this length (in px) the line is treated as a stray click. */
export const LINE_MIN_LENGTH = 4;

/** Builds a line between two points. */
export function createLine(
  id: string | null,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): LineShape {
  return { id, type: "line", fromX, fromY, toX, toY };
}

/** True when the line is long enough to be worth keeping. */
export function isLineLongEnough(shape: LineShape): boolean {
  return (
    Math.hypot(shape.toX - shape.fromX, shape.toY - shape.fromY) >=
    LINE_MIN_LENGTH
  );
}

/** Shortest distance from a point to the line segment. */
export function distanceToLine(
  px: number,
  py: number,
  shape: LineShape,
): number {
  const dx = shape.toX - shape.fromX;
  const dy = shape.toY - shape.fromY;
  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return Math.hypot(px - shape.fromX, py - shape.fromY);
  }

  let t = ((px - shape.fromX) * dx + (py - shape.fromY) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));

  return Math.hypot(px - (shape.fromX + t * dx), py - (shape.fromY + t * dy));
}

/** Hit test used by the eraser and the selection tool. */
export function isPointInLine(
  px: number,
  py: number,
  shape: LineShape,
  tolerance: number = LINE_HIT_TOLERANCE,
): boolean {
  return distanceToLine(px, py, shape) <= tolerance;
}

/** Paints the line using the shape's own style. */
export function drawLine(
  ctx: CanvasRenderingContext2D,
  shape: LineShape,
): void {
  const style = resolveStyle(shape.style);

  ctx.save();
  ctx.globalAlpha = styleAlpha(style);

  roughCanvas(ctx).line(
    shape.fromX,
    shape.fromY,
    shape.toX,
    shape.toY,
    roughOptions(style, seedFromId(shape.id)),
  );

  ctx.restore();
}
