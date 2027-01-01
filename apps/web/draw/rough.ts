import rough from "roughjs";
import type { RoughCanvas } from "roughjs/bin/canvas";
import type { Options } from "roughjs/bin/core";
import type { Edges, ShapeStyle, Sloppiness } from "./style";
import { dashPattern, hasBackground } from "./style";

/**
 * The hand-drawn renderer.
 *
 * rough.js draws to a canvas through a wrapper that owns its own state, so
 * one is created per canvas and reused. Everything here is a thin adapter
 * that turns a ShapeStyle into rough.js options.
 */

const cache = new WeakMap<CanvasRenderingContext2D, RoughCanvas>();

/** The rough.js canvas for a context, created on first use. */
export function roughCanvas(ctx: CanvasRenderingContext2D): RoughCanvas {
  let canvas = cache.get(ctx);
  if (!canvas) {
    canvas = rough.canvas(ctx.canvas);
    cache.set(ctx, canvas);
  }
  return canvas;
}

/**
 * How much the lines wobble. rough.js takes a 0-1 roughness and a 0-1
 * bowing; these are Excalidraw's own values for the three presets.
 */
const SLOPPINESS: Record<Sloppiness, { roughness: number; bowing: number }> = {
  architect: { roughness: 0.6, bowing: 0.6 },
  artist: { roughness: 1.4, bowing: 1.2 },
  cartoonist: { roughness: 2.2, bowing: 1.8 },
};

/** Corner rounding, as a fraction of the smaller side. */
const EDGE_RADIUS: Record<Edges, number> = {
  sharp: 0,
  round: 0.25,
};

/**
 * Builds the rough.js options for a style. `seed` keeps a shape's wobble
 * stable across repaints, so it does not shimmer while you drag or pan.
 */
export function roughOptions(
  style: ShapeStyle,
  seed: number,
): Options {
  const { roughness, bowing } = SLOPPINESS[style.sloppiness];

  return {
    seed,
    roughness,
    bowing,
    stroke: style.stroke,
    strokeWidth: style.strokeWidth,
    fill: hasBackground(style) ? style.background : undefined,
    fillStyle: "solid",
    fillWeight: style.strokeWidth / 2,
    strokeLineDash: dashPattern(style.strokeStyle, style.strokeWidth),
    disableMultiStroke: style.strokeStyle !== "solid",
  };
}

/** Corner radius in px for a box of the given size. */
export function edgeRadius(style: ShapeStyle, size: number): number {
  return EDGE_RADIUS[style.edges] * size;
}

/**
 * A stable seed from a shape's id, so the same shape always wobbles the same
 * way. Shapes without an id (the drag preview) get a fixed seed.
 */
export function seedFromId(id: string | null): number {
  if (!id) return 1;

  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }

  return Math.abs(hash) % 100000;
}
