"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Draw } from "../draw";
import { getCurrentStyle, setCurrentStyle, subscribeToStyle } from "../draw/styleStore";
import type { ShapeStyle } from "../draw/style";
import BoardMenu from "./BoardMenu";
import CanvasTopBar from "./CanvasTopBar";
import ShapePanel from "./ShapePanel";

export type Tool =
  | "circle"
  | "rect"
  | "pencil"
  | "line"
  | "arrow"
  | "erase"
  | "text"
  | "hand"
  | "select";

/** The tools that draw a shape, and so have a style worth editing. */
const SHAPE_TOOLS: Tool[] = ["rect", "circle", "line", "arrow", "pencil", "text"];

export const Canvas = ({
  roomId,
  socket,
}: {
  roomId: string;
  socket: WebSocket;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<Draw | null>(null);
  const [draw, setDraw] = useState<Draw>();
  const [selectedTool, setSelectedTool] = useState<Tool>("pencil");
  const [peers, setPeers] = useState(1);
  const [style, setStyle] = useState<ShapeStyle>(getCurrentStyle);
  const [hasSelection, setHasSelection] = useState(false);

  useEffect(() => {
    draw?.setSelectedTool(selectedTool);
  }, [selectedTool, draw]);

  // The panel follows the store, so a change made anywhere is reflected.
  useEffect(() => subscribeToStyle(setStyle), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const drawing = new Draw(canvas, roomId, socket);
    drawRef.current = drawing;
    setDraw(drawing);

    // The canvas is sized in device pixels, so it must follow the viewport.
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      drawing.clearCanvas();
    };
    resize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      drawing.destroy();
      drawRef.current = null;
    };
  }, [roomId, socket]);

  // Presence is derived from the server's user count broadcasts.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data);
        if (typeof message.users === "number") setPeers(message.users);
      } catch {
        // Ignore anything that is not JSON we understand.
      }
    };
    socket.addEventListener("message", onMessage);
    return () => socket.removeEventListener("message", onMessage);
  }, [socket]);

  // The selection lives inside Draw, so poll it while the select tool is on.
  useEffect(() => {
    if (selectedTool !== "select") {
      setHasSelection(false);
      return;
    }

    const timer = window.setInterval(() => {
      const ids = drawRef.current?.getSelectedIds() ?? [];
      setHasSelection(ids.length > 0);

      // Adopt the selection's style so the panel shows what is selected.
      if (ids.length > 0) {
        const selected = drawRef.current?.getActiveStyle();
        if (selected) setCurrentStyle(selected);
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [selectedTool]);

  const changeStyle = useCallback((patch: Partial<ShapeStyle>) => {
    setCurrentStyle(patch);
    drawRef.current?.applyStyleToSelection(patch);
  }, []);

  const reorder = useCallback(
    (direction: "front" | "back" | "forward" | "backward") => {
      drawRef.current?.reorderSelection(direction);
    },
    [],
  );

  const resetCanvas = useCallback(() => {
    drawRef.current?.clearAll();
  }, []);

  const showPanel = SHAPE_TOOLS.includes(selectedTool) || hasSelection;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-board">
      <canvas ref={canvasRef} className="block touch-none" />
      <CanvasTopBar
        selectedTool={selectedTool}
        setSelectedTool={setSelectedTool}
        menu={
          <BoardMenu
            roomId={roomId}
            peers={peers}
            onResetCanvas={resetCanvas}
          />
        }
      />
      {showPanel && (
        <ShapePanel
          tool={selectedTool}
          style={style}
          hasSelection={hasSelection}
          onChange={changeStyle}
          onReorder={reorder}
        />
      )}
    </div>
  );
};
