import type { ShapeStyle } from "./style";

export type Point = { x: number; y: number };

/**
 * Every shape carries an optional `style`. It is optional because shapes
 * persisted before the style model existed come back without one; read it
 * through `resolveStyle` rather than directly.
 */
type Styled = { style?: ShapeStyle };

export type Shape =
  | ({
      id: string | null;
      type: "rect";
      startX: number;
      startY: number;
      width: number;
      height: number;
    } & Styled)
  | ({
      id: string | null;
      type: "circle";
      startX: number;
      startY: number;
      height: number;
      width: number;
    } & Styled)
  | ({
      id: string | null;
      type: "line";
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
    } & Styled)
  | ({
      id: string | null;
      type: "arrow";
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
    } & Styled)
  | ({
      id: string | null;
      type: "pencil";
      points: Point[];
    } & Styled)
  | ({
      id: string | null;
      type: "erase";
      points: Point[];
    } & Styled)
  | ({
      id: string | null;
      type: "text";
      x: number;
      y: number;
      text: string;
      fontSize: number;
    } & Styled);
