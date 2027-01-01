import type { Shape } from "./types";
import { isPointInArrow } from "./arrow";
import { isPointInEllipse } from "./ellipse";
import { isPointInLine } from "./line";
import { isPointInPencil } from "./pencil";
import { isPointInRect } from "./rectangle";
import { isPointInText } from "./text";

export type Point = { x: number; y: number };

/** How far (in px) from a shape's edge still counts as a hit. */
export const ERASE_TOLERANCE = 5;

/** Spacing (in px) between sampled points while dragging the eraser. */
export const ERASE_STEP_SIZE = 5;

/**
 * Shortest distance from point (px, py) to the line segment (ax, ay)-(bx, by).
 */
export function distanceToSegment(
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
 * Hit test: is the point (x, y) close enough to `shape` to erase it?
 * Each shape type has its own geometry; `tolerance` grows the hit area.
 *
 * `ctx` is only needed for text, which must be measured to know its bounds.
 * Without it, text falls back to an estimated width.
 */
export function isPointInShape(
  x: number,
  y: number,
  shape: Shape,
  tolerance: number = ERASE_TOLERANCE,
  ctx?: CanvasRenderingContext2D | null,
): boolean {
  switch (shape.type) {
    case "rect":
      return isPointInRect(x, y, shape, tolerance);

    case "circle":
      return isPointInEllipse(x, y, shape, tolerance);

    case "line":
      return isPointInLine(x, y, shape, tolerance);

    case "arrow":
      return isPointInArrow(x, y, shape, tolerance);

    case "text":
      return isPointInText(x, y, shape, ctx, tolerance);

    case "pencil":
      return isPointInPencil(x, y, shape, tolerance);

    default:
      return false;
  }
}

/**
 * Removes every shape hit at (x, y) and returns the ids of what was removed.
 * Shapes without an id are removed locally but cannot be reported for sync.
 */
export function eraseAt(
  shapes: Shape[],
  x: number,
  y: number,
  tolerance: number = ERASE_TOLERANCE,
  ctx?: CanvasRenderingContext2D | null,
): { remaining: Shape[]; erasedIds: string[] } {
  const erasedIds: string[] = [];

  const remaining = shapes.filter((shape) => {
    if (isPointInShape(x, y, shape, tolerance, ctx)) {
      if (shape.id) erasedIds.push(shape.id);
      return false;
    }
    return true;
  });

  return { remaining, erasedIds };
}

/**
 * Erases along the drag path from (lastX, lastY) to (currentX, currentY) by
 * sampling points at ERASE_STEP_SIZE intervals, so fast drags don't skip shapes.
 * Passing null for the previous point erases only at the current point.
 */
export function eraseAlongPath(
  shapes: Shape[],
  lastX: number | null,
  lastY: number | null,
  currentX: number,
  currentY: number,
  tolerance: number = ERASE_TOLERANCE,
  stepSize: number = ERASE_STEP_SIZE,
  ctx?: CanvasRenderingContext2D | null,
): { remaining: Shape[]; erasedIds: string[] } {
  if (lastX === null || lastY === null) {
    return eraseAt(shapes, currentX, currentY, tolerance, ctx);
  }

  const dx = currentX - lastX;
  const dy = currentY - lastY;

  const distance = Math.sqrt(dx * dx + dy * dy);
  const steps = Math.max(1, Math.ceil(distance / stepSize));

  let remaining = shapes;
  const erasedIds = new Set<string>();

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = lastX + dx * t;
    const y = lastY + dy * t;

    const result = eraseAt(remaining, x, y, tolerance, ctx);
    remaining = result.remaining;
    result.erasedIds.forEach((id) => erasedIds.add(id));
  }

  return { remaining, erasedIds: [...erasedIds] };
}

/**
 * Applies an incoming erase broadcast to the local shape list.
 */
export function applyErase(shapes: Shape[], erasedIds: string[]): Shape[] {
  if (erasedIds.length === 0) return shapes;

  return shapes.filter((shape) => !shape.id || !erasedIds.includes(shape.id));
}
