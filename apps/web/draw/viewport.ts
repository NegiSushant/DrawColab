import type { Point } from "./types";

/**
 * The camera. Shapes are stored in world coordinates; the viewport decides
 * which part of that world is on screen and at what scale.
 *
 * screen = (world + scroll) * zoom
 * world  = screen / zoom - scroll
 */
export type Viewport = {
  scrollX: number;
  scrollY: number;
  zoom: number;
};

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8;

/** Multiplier applied per wheel notch / zoom step. */
export const ZOOM_STEP = 1.1;

export const DEFAULT_VIEWPORT: Viewport = {
  scrollX: 0,
  scrollY: 0,
  zoom: 1,
};

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** World point -> screen (client) point. */
export function worldToScreen(
  viewport: Viewport,
  x: number,
  y: number,
): Point {
  return {
    x: (x + viewport.scrollX) * viewport.zoom,
    y: (y + viewport.scrollY) * viewport.zoom,
  };
}

/** Screen (client) point -> world point. */
export function screenToWorld(
  viewport: Viewport,
  x: number,
  y: number,
): Point {
  return {
    x: x / viewport.zoom - viewport.scrollX,
    y: y / viewport.zoom - viewport.scrollY,
  };
}

/** Pans by a screen-space delta, so dragging tracks the cursor 1:1. */
export function panBy(
  viewport: Viewport,
  screenDx: number,
  screenDy: number,
): Viewport {
  return {
    ...viewport,
    scrollX: viewport.scrollX + screenDx / viewport.zoom,
    scrollY: viewport.scrollY + screenDy / viewport.zoom,
  };
}

/**
 * Zooms about a fixed screen point, so whatever sits under the cursor stays
 * under the cursor.
 */
export function zoomAt(
  viewport: Viewport,
  screenX: number,
  screenY: number,
  factor: number,
): Viewport {
  const zoom = clampZoom(viewport.zoom * factor);
  if (zoom === viewport.zoom) return viewport;

  // The world point under the cursor must not move.
  const world = screenToWorld(viewport, screenX, screenY);

  return {
    zoom,
    scrollX: screenX / zoom - world.x,
    scrollY: screenY / zoom - world.y,
  };
}

/** Applies the camera to the context so subsequent draws use world coords. */
export function applyViewport(
  ctx: CanvasRenderingContext2D,
  viewport: Viewport,
): void {
  ctx.setTransform(
    viewport.zoom,
    0,
    0,
    viewport.zoom,
    viewport.scrollX * viewport.zoom,
    viewport.scrollY * viewport.zoom,
  );
}

/** Restores the identity transform, for screen-space overlays. */
export function resetTransform(ctx: CanvasRenderingContext2D): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
