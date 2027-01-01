import type { Shape } from "./types";
import { roughCanvas, roughOptions, seedFromId } from "./rough";
import { resolveStyle, styleAlpha } from "./style";

export type EllipseShape = Extract<Shape, { type: "circle" }>;

/** Stroke width of the outline, in px. */
export const ELLIPSE_STROKE_WIDTH = 2;

/** How far (in px) outside the outline still counts as a hit. */
export const ELLIPSE_HIT_TOLERANCE = 5;

/**
 * Builds an ellipse from two opposite corners of its bounding box. The
 * corners may be given in any order.
 */
export function createEllipse(
  id: string | null,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): EllipseShape {
  return {
    id,
    type: "circle",
    startX: Math.min(fromX, toX),
    startY: Math.min(fromY, toY),
    width: Math.abs(toX - fromX),
    height: Math.abs(toY - fromY),
  };
}

/** Centre and radii, derived from the bounding box. */
export function ellipseGeometry(shape: EllipseShape): {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
} {
  return {
    centerX: shape.startX + shape.width / 2,
    centerY: shape.startY + shape.height / 2,
    radiusX: shape.width / 2,
    radiusY: shape.height / 2,
  };
}

/**
 * Hit test used by the eraser and the selection tool. The ellipse is treated
 * as a filled shape, so clicking anywhere inside it counts.
 */
export function isPointInEllipse(
  px: number,
  py: number,
  shape: EllipseShape,
  tolerance: number = ELLIPSE_HIT_TOLERANCE,
): boolean {
  const { centerX, centerY, radiusX, radiusY } = ellipseGeometry(shape);

  const rx = radiusX + tolerance;
  const ry = radiusY + tolerance;

  if (rx <= 0 || ry <= 0) return false;

  const dx = px - centerX;
  const dy = py - centerY;

  return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1;
}

/** Paints the ellipse using the shape's own style. */
export function drawEllipse(
  ctx: CanvasRenderingContext2D,
  shape: EllipseShape,
): void {
  const { centerX, centerY, radiusX, radiusY } = ellipseGeometry(shape);
  const style = resolveStyle(shape.style);

  ctx.save();
  ctx.globalAlpha = styleAlpha(style);

  roughCanvas(ctx).ellipse(
    centerX,
    centerY,
    radiusX * 2,
    radiusY * 2,
    roughOptions(style, seedFromId(shape.id)),
  );

  ctx.restore();
}
