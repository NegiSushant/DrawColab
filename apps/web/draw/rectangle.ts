import type { Shape } from "./types";
import { edgeRadius, roughCanvas, roughOptions, seedFromId } from "./rough";
import { hasBackground, resolveStyle, styleAlpha } from "./style";

export type RectShape = Extract<Shape, { type: "rect" }>;

/** Stroke width of the outline, in px. */
export const RECT_STROKE_WIDTH = 2;

/** How far (in px) outside the outline still counts as a hit. */
export const RECT_HIT_TOLERANCE = 5;

/**
 * Builds a rect from two opposite corners. The corners may be given in any
 * order; the result is always normalised so width and height are positive.
 */
export function createRect(
  id: string | null,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): RectShape {
  return {
    id,
    type: "rect",
    startX: Math.min(fromX, toX),
    startY: Math.min(fromY, toY),
    width: Math.abs(toX - fromX),
    height: Math.abs(toY - fromY),
  };
}

/** The four corners, normalised so the box is always positive. */
export function rectCorners(shape: RectShape): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  const x2 = shape.startX + shape.width;
  const y2 = shape.startY + shape.height;

  return {
    minX: Math.min(shape.startX, x2),
    minY: Math.min(shape.startY, y2),
    maxX: Math.max(shape.startX, x2),
    maxY: Math.max(shape.startY, y2),
  };
}

/**
 * Hit test used by the eraser and the selection tool. The rect is treated as
 * a filled box, so clicking anywhere inside it counts.
 */
export function isPointInRect(
  px: number,
  py: number,
  shape: RectShape,
  tolerance: number = RECT_HIT_TOLERANCE,
): boolean {
  const { minX, minY, maxX, maxY } = rectCorners(shape);

  return (
    px >= minX - tolerance &&
    px <= maxX + tolerance &&
    py >= minY - tolerance &&
    py <= maxY + tolerance
  );
}

/** Paints the rect using the shape's own style. */
export function drawRect(
  ctx: CanvasRenderingContext2D,
  shape: RectShape,
): void {
  const { minX, minY, maxX, maxY } = rectCorners(shape);
  const style = resolveStyle(shape.style);

  const width = maxX - minX;
  const height = maxY - minY;
  const radius = edgeRadius(style, Math.min(width, height));

  ctx.save();
  ctx.globalAlpha = styleAlpha(style);

  roughCanvas(ctx).rectangle(
    minX,
    minY,
    width,
    height,
    roughOptions(style, seedFromId(shape.id)),
  );

  // rough.js has no rounded-rectangle primitive, so a rounded edge is drawn
  // as a second pass over the same box.
  if (radius > 0) {
    ctx.beginPath();
    ctx.roundRect(minX, minY, width, height, radius);
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = style.strokeWidth;
    ctx.setLineDash([]);
    ctx.stroke();

    if (hasBackground(style)) {
      ctx.fillStyle = style.background;
      ctx.fill();
    }
  }

  ctx.restore();
}
