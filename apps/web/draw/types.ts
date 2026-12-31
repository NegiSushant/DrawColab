export type Point = { x: number; y: number };

export type Shape =
  | {
      id: string | null;
      type: "rect";
      startX: number;
      startY: number;
      width: number;
      height: number;
    }
  | {
      id: string | null;
      type: "circle";
      startX: number;
      startY: number;
      height: number;
      width: number;
    }
  | {
      id: string | null;
      type: "line";
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
    }
  | {
      id: string | null;
      type: "arrow";
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
    }
  | {
      id: string | null;
      type: "pencil";
      points: Point[];
    }
  | {
      id: string | null;
      type: "erase";
      points: Point[];
    }
  | {
      id: string | null;
      type: "text";
      x: number;
      y: number;
      text: string;
      fontSize: number;
    };
