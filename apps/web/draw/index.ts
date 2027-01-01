import { Tool } from "../components/Canvas";
import { getExistingShapes } from "./http";
import getStroke from "perfect-freehand";
import { v4 as uuidv4 } from "uuid";
import type { Point, Shape } from "./types";
import { applyErase, eraseAlongPath as eraseAlongPathUtil, eraseAt } from "./eraser";
import { drawArrow, isArrowLongEnough } from "./arrow";
import {
  TEXT_FONT_SIZE,
  drawText,
  findTextAt,
  fontString,
  lineHeight,
  measureText,
  updateText,
} from "./text";
import {
  DEFAULT_VIEWPORT,
  applyViewport,
  panBy,
  resetTransform,
  screenToWorld,
  worldToScreen,
  zoomAt,
  type Viewport,
} from "./viewport";
import {
  DRAG_THRESHOLD,
  boundsFromPoints,
  drawMarquee,
  drawSelection,
  findShapeAt,
  findShapesInBounds,
  getSelectionBounds,
  translateShapes,
} from "./selection";

export type { Point, Shape } from "./types";

export class Draw {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private startX: number = 0;
  private startY: number = 0;
  private startPrint: boolean;
  private roomId: string;
  private existingShape: Shape[];
  private selectedTool: Tool = "pencil";
  private currentPencilPoints: Point[] = [];
  private lastEraseX: number | null = null;
  private lastEraseY: number | null = null;

  private textEditor: HTMLTextAreaElement | null = null;
  private editingTextId: string | null = null;
  private textEditorX = 0;
  private textEditorY = 0;
  private textEditorFocused = false;

  private viewport: Viewport = { ...DEFAULT_VIEWPORT };

  /** True while the hand tool is panning, or space is held. */
  private isPanning = false;
  private panLastX = 0;
  private panLastY = 0;

  /** The tool to restore when a temporary hand (space) is released. */
  private toolBeforeSpace: Tool | null = null;

  private selectedIds = new Set<string>();
  private isMarquee = false;
  private marqueeStart: Point = { x: 0, y: 0 };
  private marqueeEnd: Point = { x: 0, y: 0 };
  private marqueeIntersect = false;

  /** Set once a drag on a selected shape passes the threshold. */
  private isMovingSelection = false;
  private moveLastWorld: Point = { x: 0, y: 0 };
  private moveStartWorld: Point = { x: 0, y: 0 };
  private moveOriginals: Shape[] = [];
  private movePending = false;

  private socket: WebSocket;

  constructor(canvas: HTMLCanvasElement, roomId: string, socket: WebSocket) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.socket = socket;
    this.roomId = roomId;
    this.startPrint = false;
    this.existingShape = [];

    this.init();
    this.initHandlers();
    this.initMouseHandlers();
    this.initKeyboardHandlers();
    this.initWheelHandler();
  }

  destroy() {
    this.canvas.removeEventListener("mousedown", this.mouseDownHandler);
    this.canvas.removeEventListener("mouseup", this.mouseUpHandler);
    this.canvas.removeEventListener("mousemove", this.mouseMoveHandler);
    this.canvas.removeEventListener("dblclick", this.doubleClickHandler);
    this.canvas.removeEventListener("wheel", this.wheelHandler);
    window.removeEventListener("keydown", this.keyDownHandler);
    window.removeEventListener("keyup", this.keyUpHandler);
    this.closeTextEditor(false);
  }

  initMouseHandlers() {
    this.canvas.addEventListener("mousedown", this.mouseDownHandler);
    this.canvas.addEventListener("mouseup", this.mouseUpHandler);
    this.canvas.addEventListener("mousemove", this.mouseMoveHandler);
    this.canvas.addEventListener("dblclick", this.doubleClickHandler);
  }

  initWheelHandler() {
    this.canvas.addEventListener("wheel", this.wheelHandler, { passive: false });
  }

  initKeyboardHandlers() {
    window.addEventListener("keydown", this.keyDownHandler);
    window.addEventListener("keyup", this.keyUpHandler);
  }

  async init() {
    this.existingShape = await getExistingShapes(this.roomId);
    console.log(this.existingShape);
    this.clearCanvas();
  }

  initHandlers() {
    this.socket.onmessage = (event) => {
      const message = JSON.parse(event.data);

      if (message.type === "chat") {
        const parseData = JSON.parse(message.message);
        this.existingShape.push(parseData.shape);
        this.clearCanvas();
      } else if (message.type === "erase") {
        const erasedIds: string[] = message.shapeIds ?? [];
        this.existingShape = applyErase(this.existingShape, erasedIds);
        this.clearCanvas();
      } else if (message.type === "update") {
        const shape = JSON.parse(message.message).shape;
        if (shape?.id) {
          // A text edit carries only { id, text }; a move carries the whole
          // shape. Merge either into the local copy.
          this.existingShape = this.existingShape.map((existing) =>
            existing.id === shape.id ? { ...existing, ...shape } : existing,
          );
          this.clearCanvas();
        }
      }
    };
  }

  setSelectedTool(
    tool:
      | "circle"
      | "pencil"
      | "rect"
      | "line"
      | "arrow"
      | "erase"
      | "text"
      | "hand"
      | "select",
  ) {
    if (tool !== "text") {
      this.closeTextEditor(true);
    }

    // Leaving the selection tool drops the selection.
    if (tool !== "select" && this.selectedIds.size > 0) {
      this.selectedIds.clear();
      this.clearCanvas();
    }

    this.selectedTool = tool;
    this.updateCursor();
  }

  /** The cursor reflects what a drag would do right now. */
  private updateCursor() {
    if (this.isPanning || this.selectedTool === "hand") {
      this.canvas.style.cursor = this.isPanning ? "grabbing" : "grab";
      return;
    }

    if (this.selectedTool === "select") {
      this.canvas.style.cursor = "default";
      return;
    }

    this.canvas.style.cursor = "crosshair";
  }

  clearCanvas() {
    resetTransform(this.ctx);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.fillStyle = "rgba(0, 0, 0)";
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Everything below is drawn in world coordinates.
    applyViewport(this.ctx, this.viewport);

    this.existingShape.map((shape) => {
      if (shape.type === "rect") {
        this.ctx.strokeStyle = "rgba(255, 255, 255)";
        this.drawRectangle(
          shape.startX,
          shape.startY,
          shape.width,
          shape.height,
        );
      } else if (shape.type === "circle") {
        this.drawEllipse(shape.startX, shape.startY, shape.height, shape.width);
      } else if (shape.type === "line") {
        this.drawLine(shape.fromX, shape.fromY, shape.toX, shape.toY);
      } else if (shape.type === "arrow") {
        this.ctx.strokeStyle = "rgba(255, 255, 255)";
        this.ctx.fillStyle = "rgba(255, 255, 255)";
        drawArrow(this.ctx, shape);
      } else if (
        shape.type === "pencil" &&
        Array.isArray(shape.points) &&
        shape.points.length > 0
      ) {
        this.drawPencil(shape.points);
      } else if (shape.type === "text") {
        // Skip the shape currently being edited; the textarea shows it instead.
        if (shape.id && shape.id === this.editingTextId) return;

        this.ctx.fillStyle = "rgba(255, 255, 255)";
        drawText(this.ctx, shape);
      }
    });

    // Selection chrome and the marquee are screen-space overlays.
    resetTransform(this.ctx);
    this.drawSelectionChrome();
  }

  /** Paints the selection box and, while dragging, the marquee. */
  private drawSelectionChrome() {
    if (this.selectedIds.size > 0) {
      const selected = this.existingShape.filter(
        (shape) => shape.id && this.selectedIds.has(shape.id),
      );
      const bounds = getSelectionBounds(selected);

      if (bounds) {
        drawSelection(this.ctx, bounds, (x, y) =>
          worldToScreen(this.viewport, x, y),
        );
      }
    }

    if (this.isMarquee) {
      drawMarquee(this.ctx, this.marqueeStart, this.marqueeEnd);
    }
  }

  //when mouseclick on canvas
  mouseDownHandler = (event: MouseEvent) => {
    const x = event.clientX;
    const y = event.clientY;

    // Middle mouse always pans, whatever tool is active.
    if (event.button === 1 || this.selectedTool === "hand") {
      event.preventDefault();
      this.isPanning = true;
      this.panLastX = x;
      this.panLastY = y;
      this.updateCursor();
      return;
    }

    if (event.button !== 0) return;

    if (this.selectedTool === "select") {
      this.handleSelectMouseDown(x, y, event.shiftKey);
      return;
    }

    if (this.selectedTool === "text") {
      // Clicking away from the active editor commits it.
      if (this.textEditor) {
        this.closeTextEditor(true);
        return;
      }

      const world = screenToWorld(this.viewport, x, y);
      const hit = findTextAt(this.existingShape, world.x, world.y, this.ctx);
      this.openTextEditor(hit ? hit.id : null, x, y, hit?.text ?? "");
      return;
    }

    this.startPrint = true;

    // Shapes are stored in world coordinates, so the anchor is converted once
    // here and every later comparison happens in world space.
    const world = screenToWorld(this.viewport, x, y);

    this.startX = world.x;
    this.startY = world.y;

    if (this.selectedTool === "pencil") {
      this.currentPencilPoints = [{ x: world.x, y: world.y }];
    }

    if (this.selectedTool === "erase") {
      this.lastEraseX = world.x;
      this.lastEraseY = world.y;

      // Optional: erase immediately on click
      this.broadcastErase(this.EraseItem(world.x, world.y));
    }
  };
  /**
   * Selection mousedown: clicking a shape selects it (shift adds), clicking
   * empty canvas starts a marquee. Dragging a selected shape moves it.
   */
  private handleSelectMouseDown(x: number, y: number, shiftKey: boolean) {
    const world = screenToWorld(this.viewport, x, y);
    const hit = findShapeAt(this.existingShape, world.x, world.y, this.ctx);

    if (!hit || !hit.id) {
      if (!shiftKey) this.selectedIds.clear();
      this.isMarquee = true;
      this.marqueeStart = { x, y };
      this.marqueeEnd = { x, y };
      this.clearCanvas();
      return;
    }

    if (shiftKey) {
      if (this.selectedIds.has(hit.id)) this.selectedIds.delete(hit.id);
      else this.selectedIds.add(hit.id);
    } else if (!this.selectedIds.has(hit.id)) {
      this.selectedIds.clear();
      this.selectedIds.add(hit.id);
    }

    // Arm a move; it only becomes one once the drag passes the threshold.
    this.movePending = true;
    this.isMovingSelection = false;
    this.moveStartWorld = world;
    this.moveLastWorld = world;
    this.moveOriginals = this.existingShape.filter(
      (shape) => shape.id && this.selectedIds.has(shape.id),
    );

    this.clearCanvas();
  }

  /** Selection mouseup: commits a marquee or a move. */
  private handleSelectMouseUp(x: number, y: number) {
    if (this.isMarquee) {
      this.isMarquee = false;

      const box = boundsFromPoints(
        screenToWorld(this.viewport, this.marqueeStart.x, this.marqueeStart.y),
        screenToWorld(this.viewport, x, y),
      );

      // Alt switches to intersect mode, matching Excalidraw.
      const mode = this.marqueeIntersect ? "intersect" : "contain";
      const caught = findShapesInBounds(this.existingShape, box, mode);

      for (const shape of caught) {
        if (shape.id) this.selectedIds.add(shape.id);
      }

      this.marqueeIntersect = false;
      this.clearCanvas();
      return;
    }

    if (this.isMovingSelection) {
      this.commitMove();
      return;
    }

    this.movePending = false;
    this.moveOriginals = [];
  }

  /** Broadcasts the final position of every moved shape. */
  private commitMove() {
    const moved = this.existingShape.filter(
      (shape) => shape.id && this.selectedIds.has(shape.id),
    );

    const originals = new Map(
      this.moveOriginals
        .filter((shape) => shape.id)
        .map((shape) => [shape.id as string, shape]),
    );

    for (const shape of moved) {
      const original = originals.get(shape.id as string);
      if (!original) continue;

      // Skip shapes that did not actually move.
      if (JSON.stringify(original) === JSON.stringify(shape)) continue;

      this.send({
        type: "update",
        message: JSON.stringify({ shape }),
        roomId: this.roomId,
      });
    }

    this.isMovingSelection = false;
    this.movePending = false;
    this.moveOriginals = [];
  }

  //double click on an existing text to edit it, regardless of active tool
  doubleClickHandler = (event: MouseEvent) => {
    const world = screenToWorld(this.viewport, event.clientX, event.clientY);

    const hit = findTextAt(this.existingShape, world.x, world.y, this.ctx);

    if (!hit) return;

    this.openTextEditor(hit.id, hit.x, hit.y, hit.text);
  };

  //when mousereliease from the canvas
  mouseUpHandler = (event: MouseEvent) => {
    if (this.isPanning) {
      this.isPanning = false;
      this.updateCursor();
      return;
    }

    if (this.selectedTool === "select") {
      this.handleSelectMouseUp(event.clientX, event.clientY);
      return;
    }

    if (!this.startPrint) return;
    if (this.selectedTool === "text") return;

    this.startPrint = false;

    const world = screenToWorld(this.viewport, event.clientX, event.clientY);

    const endX = world.x;
    const endY = world.y;

    const x = Math.min(this.startX, endX);
    const y = Math.min(this.startY, endY);

    const width = Math.abs(endX - this.startX);
    const height = Math.abs(endY - this.startY);

    const selectedTool: Tool = this.selectedTool;

    let shape: Shape | null = null;

    if (selectedTool === "rect") {
      shape = {
        id: uuidv4(),
        type: "rect",
        startX: x,
        startY: y,
        width: width,
        height: height,
      };
    } else if (selectedTool === "circle") {
      shape = {
        id: uuidv4(),
        type: "circle",
        startX: x,
        startY: y,
        height: height,
        width: width,
      };
    } else if (selectedTool === "line") {
      shape = {
        id: uuidv4(),
        type: "line",
        fromX: this.startX,
        fromY: this.startY,
        toX: endX,
        toY: endY,
      };
    } else if (selectedTool === "arrow") {
      const arrow = {
        id: uuidv4(),
        type: "arrow" as const,
        fromX: this.startX,
        fromY: this.startY,
        toX: endX,
        toY: endY,
      };

      // A click without a drag would leave an invisible arrow behind.
      if (!isArrowLongEnough(arrow)) return;

      shape = arrow;
    } else if (selectedTool === "pencil") {
      shape = {
        id: uuidv4(),
        type: "pencil",
        points: this.currentPencilPoints,
      };
      this.currentPencilPoints = [];
    } else if (selectedTool === "erase") {
      this.startX = 0;
      this.startY = 0;
      return;
    }
    if (!shape) return;

    this.existingShape.push(shape);
    this.send({
      type: "chat",
      message: JSON.stringify({ shape }),
      roomId: this.roomId,
    });
  };

  //when mouse move after the click on the canvas
  mouseMoveHandler = (event: MouseEvent) => {
    if (this.isPanning) {
      const dx = event.clientX - this.panLastX;
      const dy = event.clientY - this.panLastY;

      this.panLastX = event.clientX;
      this.panLastY = event.clientY;

      this.viewport = panBy(this.viewport, dx, dy);
      this.clearCanvas();
      return;
    }

    if (this.selectedTool === "select") {
      this.handleSelectMouseMove(event.clientX, event.clientY, event.altKey);
      return;
    }

    if (this.selectedTool === "text") return;

    if (this.startPrint) {
      const world = screenToWorld(this.viewport, event.clientX, event.clientY);

      const currentX = world.x;
      const currentY = world.y;

      const x = Math.min(this.startX, currentX);
      const y = Math.min(this.startY, currentY);

      const width = Math.abs(currentX - this.startX);
      const height = Math.abs(currentY - this.startY);

      this.clearCanvas();
      this.drawPencil(this.currentPencilPoints);
      this.ctx.strokeStyle = "rgba(255,255,255)";

      const selectedTool = this.selectedTool;

      if (selectedTool === "rect") {
        this.drawRectangle(x, y, width, height);
      } else if (selectedTool === "circle") {
        this.drawEllipse(x, y, height, width);
      } else if (selectedTool === "line") {
        this.drawLine(this.startX, this.startY, currentX, currentY);
      } else if (selectedTool === "arrow") {
        this.ctx.fillStyle = "rgba(255,255,255)";
        drawArrow(this.ctx, {
          id: null,
          type: "arrow",
          fromX: this.startX,
          fromY: this.startY,
          toX: currentX,
          toY: currentY,
        });
      } else if (selectedTool === "pencil") {
        this.currentPencilPoints.push({
          x: currentX,
          y: currentY,
        });
        return;
      } else if (selectedTool === "erase") {
        const erasedIds = this.eraseAlongPath(
          this.lastEraseX,
          this.lastEraseY,
          currentX,
          currentY,
        );

        this.lastEraseX = currentX;
        this.lastEraseY = currentY;

        this.broadcastErase(erasedIds);
      }
    }
  };

  /** Selection mousemove: grows the marquee or drags the selection. */
  private handleSelectMouseMove(x: number, y: number, altKey: boolean) {
    if (this.isMarquee) {
      this.marqueeEnd = { x, y };
      this.marqueeIntersect = altKey;
      this.clearCanvas();
      return;
    }

    if (!this.movePending) return;

    const world = screenToWorld(this.viewport, x, y);

    if (!this.isMovingSelection) {
      // Compare in screen space so the threshold feels the same at any zoom.
      const startScreen = worldToScreen(
        this.viewport,
        this.moveStartWorld.x,
        this.moveStartWorld.y,
      );

      if (Math.hypot(x - startScreen.x, y - startScreen.y) < DRAG_THRESHOLD) {
        return;
      }

      this.isMovingSelection = true;
    }

    const dx = world.x - this.moveLastWorld.x;
    const dy = world.y - this.moveLastWorld.y;

    this.moveLastWorld = world;

    this.existingShape = translateShapes(
      this.existingShape,
      this.selectedIds,
      dx,
      dy,
    );

    this.clearCanvas();
  }

  /**
   * Wheel: plain scroll pans, Ctrl/Cmd+scroll zooms about the cursor. This
   * matches Excalidraw and keeps trackpad two-finger scrolling as panning.
   */
  wheelHandler = (event: WheelEvent) => {
    event.preventDefault();

    if (event.ctrlKey || event.metaKey) {
      const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
      this.viewport = zoomAt(
        this.viewport,
        event.clientX,
        event.clientY,
        factor,
      );
    } else {
      this.viewport = panBy(this.viewport, -event.deltaX, -event.deltaY);
    }

    this.clearCanvas();
  };

  /**
   * Space held engages the hand temporarily and restores the previous tool on
   * release. Delete/Backspace removes the selection.
   */
  keyDownHandler = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable)
    ) {
      return;
    }

    if (event.code === "Space" && !event.repeat) {
      if (this.selectedTool !== "hand") {
        event.preventDefault();
        this.toolBeforeSpace = this.selectedTool;
        this.selectedTool = "hand";
        this.updateCursor();
      }
      return;
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      if (this.selectedIds.size === 0) return;
      event.preventDefault();
      this.deleteSelection();
      return;
    }

    if (event.key === "Escape" && this.selectedIds.size > 0) {
      this.selectedIds.clear();
      this.clearCanvas();
    }
  };

  keyUpHandler = (event: KeyboardEvent) => {
    if (event.code !== "Space") return;
    if (!this.toolBeforeSpace) return;

    this.selectedTool = this.toolBeforeSpace;
    this.toolBeforeSpace = null;
    this.updateCursor();
  };

  /** Removes every selected shape locally and tells the room. */
  private deleteSelection() {
    const ids = [...this.selectedIds];
    if (ids.length === 0) return;

    this.existingShape = applyErase(this.existingShape, ids);
    this.selectedIds.clear();
    this.broadcastErase(ids);
    this.clearCanvas();
  }

  //Drawing Rectangle shape
  drawRectangle(startX: number, startY: number, width: number, height: number) {
    this.ctx.strokeRect(startX, startY, width, height);
  }

  //Drawing the line shape
  drawLine(fromX: number, fromY: number, toX: number, toY: number) {
    this.ctx.beginPath();
    this.ctx.moveTo(fromX, fromY);
    this.ctx.lineTo(toX, toY);
    this.ctx.stroke();
  }
  //drawing ellipse/circle
  drawEllipse(startX: number, startY: number, height: number, width: number) {
    // const radius = Math.max(height, width) / 2;
    // this.ctx.beginPath();
    // this.ctx.ellipse(
    //   startX,
    //   startY,
    //   width < 0 ? 1 : width,
    //   height < 0 ? 1 : height,
    //   0,
    //   0,
    //   2 * Math.PI,
    // );
    // this.ctx.stroke();

    const centerX = startX + width / 2;
    const centerY = startY + height / 2;

    const radiusX = width / 2;
    const radiusY = height / 2;

    this.ctx.beginPath();
    this.ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
    this.ctx.stroke();
  }

  //drawing pencil/free drawing
  drawPencil(points: Point[]) {
    if (points.length < 2) return;

    const stroke = getStroke(
      points.map((p) => [p.x, p.y]),
      {
        size: 5,
        thinning: 0.6,
        smoothing: 0.5,
        streamline: 0.5,
        easing: (t) => Math.sin((t * Math.PI) / 2),
        simulatePressure: true,
        last: true,
      },
    );

    const ctx = this.ctx;
    ctx.fillStyle = "white";
    ctx.beginPath();

    stroke.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.closePath();
    ctx.fill();
  }

  /**
   * Opens the inline text editor at (x, y). When `id` is null a new text shape
   * is created on commit; otherwise the existing shape is updated.
   *
   * `x`/`y` are screen coordinates for placing the textarea; the shape itself
   * is stored in world coordinates.
   */
  openTextEditor(id: string | null, x: number, y: number, initial: string) {
    this.closeTextEditor(true);

    const fontSize = TEXT_FONT_SIZE;

    // The textarea lives in the DOM, so it is positioned and scaled in screen
    // space while the shape it edits stays in world space.
    const world = screenToWorld(this.viewport, x, y);
    const zoom = this.viewport.zoom;

    const textarea = document.createElement("textarea");
    textarea.value = initial;
    textarea.spellcheck = false;

    Object.assign(textarea.style, {
      position: "fixed",
      top: `${y}px`,
      left: `${x}px`,
      margin: "0",
      padding: "0",
      border: "none",
      outline: "none",
      resize: "none",
      overflow: "hidden",
      background: "transparent",
      color: "white",
      caretColor: "white",
      font: fontString(fontSize * zoom),
      lineHeight: `${lineHeight(fontSize) * zoom}px`,
      whiteSpace: "pre",
      zIndex: "10",
    });

    // Keep clicks inside the editor from reaching the canvas, which would
    // commit the edit on the very first click.
    textarea.addEventListener("mousedown", (event) => {
      event.stopPropagation();
    });

    document.body.appendChild(textarea);

    this.textEditor = textarea;
    this.editingTextId = id;
    this.textEditorX = world.x;
    this.textEditorY = world.y;

    const resize = () => {
      const { width, height } = measureText(
        textarea.value || " ",
        fontSize,
        this.ctx,
      );
      textarea.style.width = `${(width + fontSize) * zoom}px`;
      textarea.style.height = `${height * zoom}px`;
    };

    resize();
    textarea.addEventListener("input", resize);

    textarea.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.closeTextEditor(false);
      } else if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        this.closeTextEditor(true);
      }
    });

    // Commit when focus moves elsewhere (e.g. clicking another tool).
    // The click that opened the editor also blurs it, so ignore blurs until
    // the editor has actually received focus.
    textarea.addEventListener("blur", () => {
      if (this.textEditor === textarea && this.textEditorFocused) {
        this.closeTextEditor(true);
      }
    });

    textarea.addEventListener("focus", () => {
      this.textEditorFocused = true;
    });

    // Hide the underlying shape while it is being edited.
    this.clearCanvas();

    // Focus on the next frame: the mousedown that opened the editor is still
    // being dispatched, and focusing synchronously would be undone by it.
    requestAnimationFrame(() => {
      if (this.textEditor !== textarea) return;
      textarea.focus();
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    });
  }

  /**
   * Closes the editor. When `commit` is true the typed value is saved and
   * broadcast; otherwise the edit is discarded.
   */
  closeTextEditor(commit: boolean) {
    const textarea = this.textEditor;
    if (!textarea) return;

    const id = this.editingTextId;
    const value = textarea.value;

    this.textEditor = null;
    this.editingTextId = null;
    this.textEditorFocused = false;

    textarea.remove();

    if (commit) {
      this.commitText(id, value);
    }

    this.clearCanvas();
  }

  /** Persists a text edit locally and notifies the room. */
  commitText(id: string | null, value: string) {
    const text = value.replace(/\s+$/, "");

    if (id) {
      const existing = this.existingShape.find((s) => s.id === id);
      if (!existing || existing.type !== "text") return;

      // Nothing changed, so skip the round trip.
      if (existing.text === text) return;

      if (text.length === 0) {
        this.existingShape = applyErase(this.existingShape, [id]);
        this.broadcastErase([id]);
        return;
      }

      this.existingShape = updateText(this.existingShape, id, text);
      this.send({
        type: "update",
        message: JSON.stringify({ shape: { id, text } }),
        roomId: this.roomId,
      });
      return;
    }

    if (text.length === 0) return;

    const shape: Shape = {
      id: uuidv4(),
      type: "text",
      x: this.textEditorX,
      y: this.textEditorY,
      text,
      fontSize: TEXT_FONT_SIZE,
    };

    this.existingShape.push(shape);
    this.send({
      type: "chat",
      message: JSON.stringify({ shape }),
      roomId: this.roomId,
    });
  }

  /**
   * Sends a payload to the room. Silently drops the message when the socket
   * isn't open, so a dropped connection can't break local drawing.
   */
  private send(payload: unknown) {
    if (this.socket.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify(payload));
  }

  //Erase items or figures
  EraseItem(x: number, y: number): string[] {
    const { remaining, erasedIds } = eraseAt(
      this.existingShape,
      x,
      y,
      undefined,
      this.ctx,
    );
    this.existingShape = remaining;

    if (erasedIds.length > 0) {
      this.clearCanvas();
    }

    return erasedIds;
  }

  eraseAlongPath(
    lastX: number | null,
    lastY: number | null,
    currentX: number,
    currentY: number,
  ): string[] {
    const { remaining, erasedIds } = eraseAlongPathUtil(
      this.existingShape,
      lastX,
      lastY,
      currentX,
      currentY,
      undefined,
      undefined,
      this.ctx,
    );

    this.existingShape = remaining;

    if (erasedIds.length > 0) {
      this.clearCanvas();
    }

    return erasedIds;
  }

  broadcastErase(shapeIds: string[]) {
    if (shapeIds.length === 0) return;

    this.send({
      type: "erase",
      shapeIds,
      roomId: this.roomId,
    });
  }
}
