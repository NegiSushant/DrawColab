import getStroke from "perfect-freehand";
import type { Point, Shape } from "./types";
import { distanceToSegment } from "./eraser";
import { resolveStyle, styleAlpha } from "./style";

export type PencilShape = Extract<Shape, { type: "pencil" }>;

/** Stroke width passed to perfect-freehand, in px. */
export const PENCIL_SIZE = 5;

/** How far (in px) from the stroke still counts as a hit. */
export const PENCIL_HIT_TOLERANCE = 5;

/** Below this many points the stroke is treated as a stray click. */
export const PENCIL_MIN_POINTS = 2;

/** Builds a pencil shape from a list of world-space points. */
export function createPencil(
  id: string | null,
  points: Point[],
): PencilShape {
  return { id, type: "pencil", points };
}

/** True when the stroke has enough points to be worth keeping. */
export function isPencilLongEnough(shape: PencilShape): boolean {
  return shape.points.length >= PENCIL_MIN_POINTS;
}

/**
 * Hit test used by the eraser and the selection tool. The stroke is measured
 * as a chain of segments, so a hit anywhere along it counts.
 */
export function isPointInPencil(
  px: number,
  py: number,
  shape: PencilShape,
  tolerance: number = PENCIL_HIT_TOLERANCE,
): boolean {
  const points = shape.points;
  if (points.length === 0) return false;

  if (points.length === 1) {
    const only = points[0]!;
    return Math.hypot(only.x - px, only.y - py) <= tolerance;
  }

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    if (distanceToSegment(px, py, a.x, a.y, b.x, b.y) <= tolerance) {
      return true;
    }
  }

  return false;
}

/**
 * Paints the stroke using the shape's own style. The outline produced by
 * perfect-freehand is filled, so the stroke colour becomes the fill.
 */
export function drawPencil(
  ctx: CanvasRenderingContext2D,
  shape: PencilShape,
): void {
  const points = shape.points;
  if (points.length < PENCIL_MIN_POINTS) return;

  const style = resolveStyle(shape.style);
  const pressure = style.pressure === "simulated";

  const outline = getStroke(
    points.map((p) => [p.x, p.y]),
    {
      size: PENCIL_SIZE * (style.strokeWidth / 2),
      thinning: pressure ? 0.6 : 0,
      smoothing: 0.5,
      streamline: 0.5,
      easing: (t) => Math.sin((t * Math.PI) / 2),
      simulatePressure: pressure,
      last: true,
    },
  );

  ctx.save();
  ctx.globalAlpha = styleAlpha(style);
  ctx.fillStyle = style.stroke;

  ctx.beginPath();

  outline.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x!, y!);
    else ctx.lineTo(x!, y!);
  });

  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
