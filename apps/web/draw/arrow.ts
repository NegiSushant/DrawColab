import type { Point, Shape } from "./types";
import { roughCanvas, roughOptions, seedFromId } from "./rough";
import { resolveStyle, styleAlpha, type ArrowType } from "./style";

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

/**
 * The shaft as a list of points. Straight and curved arrows are a single
 * segment; an elbow arrow turns once, at the corner nearest the start.
 */
export function arrowPath(shape: ArrowShape, type: ArrowType): Point[] {
  const from = { x: shape.fromX, y: shape.fromY };
  const to = { x: shape.toX, y: shape.toY };

  if (type === "elbow") {
    return [from, { x: to.x, y: from.y }, to];
  }

  return [from, to];
}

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

/** Shortest distance from a point to a single segment. */
function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) return Math.hypot(px - ax, py - ay);

  let t = ((px - ax) * dx + (py - ay) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));

  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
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
  const points = arrowPath(shape, resolveStyle(shape.style).arrowType);

  let best = Infinity;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    best = Math.min(best, distanceToSegment(px, py, a.x, a.y, b.x, b.y));
  }

  return best;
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
  const style = resolveStyle(shape.style);
  const points = arrowPath(shape, style.arrowType);
  const options = roughOptions(style, seedFromId(shape.id));

  ctx.save();
  ctx.globalAlpha = styleAlpha(style);

  const rough = roughCanvas(ctx);

  if (style.arrowType === "curved") {
    rough.curve(
      points.map((p) => [p.x, p.y]),
      options,
    );
  } else {
    rough.linearPath(
      points.map((p) => [p.x, p.y]),
      options,
    );
  }

  if (style.arrowheads === "end") {
    const [left, right] = arrowHeadPoints(shape);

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
  }

  ctx.restore();
}
