import type { Point, Shape } from "./types";
import { isPointInShape } from "./eraser";
import { ellipseGeometry } from "./ellipse";
import { rectCorners } from "./rectangle";
import { measureText } from "./text";

/** Axis-aligned bounding box in world coordinates. */
export type Bounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

/** How far (in world px) outside a shape still counts as a hit. */
export const SELECT_TOLERANCE = 6;

/** Padding (in world px) drawn around a selected shape's bounds. */
export const SELECT_PADDING = 6;

/** Corner handle size, in world px. */
export const HANDLE_SIZE = 8;

/** Below this drag distance (in screen px) a drag counts as a click. */
export const DRAG_THRESHOLD = 3;

/** The bounds of a single shape, ignoring stroke width. */
export function getShapeBounds(shape: Shape): Bounds {
  switch (shape.type) {
    case "rect":
      return rectCorners(shape);

    case "circle": {
      const { centerX, centerY, radiusX, radiusY } = ellipseGeometry(shape);
      return {
        minX: centerX - radiusX,
        minY: centerY - radiusY,
        maxX: centerX + radiusX,
        maxY: centerY + radiusY,
      };
    }

    case "line":
    case "arrow":
      return {
        minX: Math.min(shape.fromX, shape.toX),
        minY: Math.min(shape.fromY, shape.toY),
        maxX: Math.max(shape.fromX, shape.toX),
        maxY: Math.max(shape.fromY, shape.toY),
      };

    case "text": {
      const { width, height } = measureText(shape.text, shape.fontSize);
      return {
        minX: shape.x,
        minY: shape.y,
        maxX: shape.x + width,
        maxY: shape.y + height,
      };
    }

    case "pencil":
    case "erase": {
      const points = shape.points;
      if (points.length === 0) {
        return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
      }

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      for (const point of points) {
        if (point.x < minX) minX = point.x;
        if (point.y < minY) minY = point.y;
        if (point.x > maxX) maxX = point.x;
        if (point.y > maxY) maxY = point.y;
      }

      return { minX, minY, maxX, maxY };
    }

    default:
      return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
}

/** The union of several shapes' bounds, or null when the list is empty. */
export function getSelectionBounds(shapes: Shape[]): Bounds | null {
  if (shapes.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const shape of shapes) {
    const bounds = getShapeBounds(shape);
    if (bounds.minX < minX) minX = bounds.minX;
    if (bounds.minY < minY) minY = bounds.minY;
    if (bounds.maxX > maxX) maxX = bounds.maxX;
    if (bounds.maxY > maxY) maxY = bounds.maxY;
  }

  return { minX, minY, maxX, maxY };
}

/** True when `inner` is fully inside `outer`. */
export function boundsContain(outer: Bounds, inner: Bounds): boolean {
  return (
    inner.minX >= outer.minX &&
    inner.maxX <= outer.maxX &&
    inner.minY >= outer.minY &&
    inner.maxY <= outer.maxY
  );
}

/** True when the two boxes overlap at all. */
export function boundsIntersect(a: Bounds, b: Bounds): boolean {
  return (
    a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY
  );
}

/** Normalises two corners into a bounds box. */
export function boundsFromPoints(a: Point, b: Point): Bounds {
  return {
    minX: Math.min(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxX: Math.max(a.x, b.x),
    maxY: Math.max(a.y, b.y),
  };
}

/**
 * The topmost shape under a world point, or null. Later shapes are painted on
 * top, so the search runs back-to-front.
 */
export function findShapeAt(
  shapes: Shape[],
  x: number,
  y: number,
  ctx?: CanvasRenderingContext2D | null,
): Shape | null {
  for (let i = shapes.length - 1; i >= 0; i--) {
    const shape = shapes[i]!;
    if (isPointInShape(x, y, shape, SELECT_TOLERANCE, ctx)) return shape;
  }

  return null;
}

/**
 * Every shape caught by a marquee. `contain` requires the shape to be fully
 * enclosed (Excalidraw's default); otherwise any overlap counts.
 */
export function findShapesInBounds(
  shapes: Shape[],
  box: Bounds,
  mode: "contain" | "intersect" = "contain",
): Shape[] {
  return shapes.filter((shape) => {
    const bounds = getShapeBounds(shape);
    return mode === "contain"
      ? boundsContain(box, bounds)
      : boundsIntersect(box, bounds);
  });
}

/** Moves a shape by a world-space delta, returning a new shape. */
export function translateShape(shape: Shape, dx: number, dy: number): Shape {
  switch (shape.type) {
    case "rect":
    case "circle":
      return { ...shape, startX: shape.startX + dx, startY: shape.startY + dy };

    case "line":
    case "arrow":
      return {
        ...shape,
        fromX: shape.fromX + dx,
        fromY: shape.fromY + dy,
        toX: shape.toX + dx,
        toY: shape.toY + dy,
      };

    case "text":
      return { ...shape, x: shape.x + dx, y: shape.y + dy };

    case "pencil":
    case "erase":
      return {
        ...shape,
        points: shape.points.map((point) => ({
          x: point.x + dx,
          y: point.y + dy,
        })),
      };

    default:
      return shape;
  }
}

/** Moves every shape in `ids` by a world-space delta. */
export function translateShapes(
  shapes: Shape[],
  ids: Set<string>,
  dx: number,
  dy: number,
): Shape[] {
  if (ids.size === 0 || (dx === 0 && dy === 0)) return shapes;

  return shapes.map((shape) =>
    shape.id && ids.has(shape.id) ? translateShape(shape, dx, dy) : shape,
  );
}

/**
 * Paints the selection chrome: a hairline box around the selection plus a
 * corner handle at each of its four corners. Drawn in screen space so the
 * chrome keeps a constant weight at any zoom.
 */
export function drawSelection(
  ctx: CanvasRenderingContext2D,
  bounds: Bounds,
  toScreen: (x: number, y: number) => Point,
): void {
  const topLeft = toScreen(bounds.minX, bounds.minY);
  const bottomRight = toScreen(bounds.maxX, bounds.maxY);

  const x = topLeft.x - SELECT_PADDING;
  const y = topLeft.y - SELECT_PADDING;
  const width = bottomRight.x - topLeft.x + SELECT_PADDING * 2;
  const height = bottomRight.y - topLeft.y + SELECT_PADDING * 2;

  ctx.save();
  ctx.setLineDash([]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(120, 170, 255, 0.9)";
  ctx.strokeRect(x + 0.5, y + 0.5, width, height);

  ctx.fillStyle = "rgba(120, 170, 255, 0.9)";
  const half = HANDLE_SIZE / 2;
  const corners: Point[] = [
    { x, y },
    { x: x + width, y },
    { x, y: y + height },
    { x: x + width, y: y + height },
  ];

  for (const corner of corners) {
    ctx.fillRect(corner.x - half, corner.y - half, HANDLE_SIZE, HANDLE_SIZE);
  }

  ctx.restore();
}

/** Paints the marquee rectangle while dragging on empty canvas. */
export function drawMarquee(
  ctx: CanvasRenderingContext2D,
  start: Point,
  end: Point,
): void {
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const width = Math.abs(end.x - start.x);
  const height = Math.abs(end.y - start.y);

  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(120, 170, 255, 0.9)";
  ctx.strokeRect(x + 0.5, y + 0.5, width, height);

  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(120, 170, 255, 0.08)";
  ctx.fillRect(x, y, width, height);
  ctx.restore();
}
