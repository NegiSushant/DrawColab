import { DEFAULT_STYLE, type ShapeStyle } from "./style";

/**
 * The style new shapes are drawn with.
 *
 * This lives outside React because the canvas reads it on every mousedown,
 * and a React state read there would be a stale closure. The panel writes to
 * it and subscribes for re-renders.
 */

let current: ShapeStyle = { ...DEFAULT_STYLE };

const listeners = new Set<(style: ShapeStyle) => void>();

/** The style a new shape should be created with. */
export function getCurrentStyle(): ShapeStyle {
  return current;
}

/** Replaces the current style and notifies the panel. */
export function setCurrentStyle(patch: Partial<ShapeStyle>): ShapeStyle {
  current = { ...current, ...patch };
  listeners.forEach((listener) => listener(current));
  return current;
}

/** Subscribes to style changes. Returns an unsubscribe function. */
export function subscribeToStyle(
  listener: (style: ShapeStyle) => void,
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Adopts the style of an existing shape, so editing a shape and then drawing
 * a new one keeps the look you just chose.
 */
export function adoptStyle(style: ShapeStyle): void {
  setCurrentStyle(style);
}
