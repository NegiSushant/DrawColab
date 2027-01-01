"use client";

import { useEffect, useRef, useState } from "react";
import { Draw } from "../draw";
import CanvasTopBar from "./CanvasTopBar";
import RoomHeader from "./RoomHeader";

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

export const Canvas = ({
  roomId,
  socket,
}: {
  roomId: string;
  socket: WebSocket;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [draw, setDraw] = useState<Draw>();
  const [selectedTool, setSelectedTool] = useState<Tool>("pencil");
  const [peers, setPeers] = useState(1);

  useEffect(() => {
    draw?.setSelectedTool(selectedTool);
  }, [selectedTool, draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const drawing = new Draw(canvas, roomId, socket);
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

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-board">
      <canvas ref={canvasRef} className="block touch-none" />
      <RoomHeader roomId={roomId} peers={peers} />
      <CanvasTopBar
        selectedTool={selectedTool}
        setSelectedTool={setSelectedTool}
      />
    </div>
  );
};
