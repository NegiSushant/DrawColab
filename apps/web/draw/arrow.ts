import type { Shape } from "./types";
import { roughCanvas, roughOptions, seedFromId } from "./rough";
import { resolveStyle, styleAlpha } from "./style";

export type ArrowShape = Extract<Shape, { type: "arrow" }>;

/** Stroke width of the shaft, in px. */
export const ARROW_STROKE_WIDTH = 2;

/** Length of each barb of the head, in px. */
export const ARROW_HEAD_LENGTH = 14;

/** Half-angle between the shaft and each barb, in radians (30 degrees). */
export const ARROW_HEAD_ANGLE = Math.PI / 6;

/** How far (in px) from the shaft still counts as a hit. */
export const ARROW_HIT_TOLERANCE = 6;

/** Below this length (in px) the arrow is treated as a stray click. */
export const ARROW_MIN_LENGTH = 4;

/** The two barbs of the head, as absolute points. */
export function arrowHeadPoints(
  shape: ArrowShape,
): [{ x: number; y: number }, { x: number; y: number }] {
  const angle = Math.atan2(shape.toY - shape.fromY, shape.toX - shape.fromX);

  const left = angle + Math.PI - ARROW_HEAD_ANGLE;
  const right = angle + Math.PI + ARROW_HEAD_ANGLE;

  return [
    {
      x: shape.toX + Math.cos(left) * ARROW_HEAD_LENGTH,
      y: shape.toY + Math.sin(left) * ARROW_HEAD_LENGTH,
    },
    {
      x: shape.toX + Math.cos(right) * ARROW_HEAD_LENGTH,
      y: shape.toY + Math.sin(right) * ARROW_HEAD_LENGTH,
    },
  ];
}

/** True when the arrow is long enough to be worth keeping. */
export function isArrowLongEnough(shape: ArrowShape): boolean {
  return (
    Math.hypot(shape.toX - shape.fromX, shape.toY - shape.fromY) >=
    ARROW_MIN_LENGTH
  );
}

/**
 * Shortest distance from a point to the arrow's shaft. The head is not
 * measured separately: it sits at the end of the shaft, so a hit near the
 * tip is already within tolerance of the shaft itself.
 */
export function distanceToArrow(
  px: number,
  py: number,
  shape: ArrowShape,
): number {
  const dx = shape.toX - shape.fromX;
  const dy = shape.toY - shape.fromY;
  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return Math.hypot(px - shape.fromX, py - shape.fromY);
  }

  let t = ((px - shape.fromX) * dx + (py - shape.fromY) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));

  return Math.hypot(
    px - (shape.fromX + t * dx),
    py - (shape.fromY + t * dy),
  );
}

/** Hit test used by the eraser. */
export function isPointInArrow(
  px: number,
  py: number,
  shape: ArrowShape,
  tolerance: number = ARROW_HIT_TOLERANCE,
): boolean {
  return distanceToArrow(px, py, shape) <= tolerance;
}

/**
 * Paints the arrow using the shape's own style. The head is filled with the
 * stroke colour so the tip reads as solid.
 */
export function drawArrow(
  ctx: CanvasRenderingContext2D,
  shape: ArrowShape,
): void {
  const [left, right] = arrowHeadPoints(shape);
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

  // The head is drawn straight, not hand-drawn: a wobbling arrowhead reads
  // as a mistake rather than as a style.
  ctx.strokeStyle = style.stroke;
  ctx.fillStyle = style.stroke;
  ctx.lineWidth = style.strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(shape.toX, shape.toY);
  ctx.lineTo(left.x, left.y);
  ctx.lineTo(right.x, right.y);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
