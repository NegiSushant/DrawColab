"use client";

import { useEffect, useState } from "react";
import { WS } from "../config";
import { Canvas } from "./Canvas";
import { SpinnerIcon } from "./ui/icons";

export default function RoomCanvas({ roomId }: { roomId: string }) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("authorization");
    const ws = new WebSocket(`${WS}?token=${token}`);

    ws.onopen = () => {
      setSocket(ws);
      ws.send(JSON.stringify({ type: "join_room", roomId }));
    };

    ws.onerror = () => setFailed(true);

    return () => {
      ws.onopen = null;
      ws.onerror = null;
      ws.close();
      setSocket(null);
    };
  }, [roomId]);

  if (failed) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="max-w-[38ch] text-center">
          <h1 className="text-base font-semibold tracking-tight">
            Could not reach the board
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-400">
            The connection closed before it opened. Check that you are signed in
            and that the server is running, then reload this page.
          </p>
        </div>
      </div>
    );
  }

  if (!socket) {
    return (
      <div className="grid min-h-screen place-items-center">
        <span className="flex items-center gap-2 text-[13px] text-ink-400">
          <SpinnerIcon className="size-4 animate-spin" />
          Connecting to the board
        </span>
      </div>
    );
  }

  return <Canvas roomId={roomId} socket={socket} />;
}
