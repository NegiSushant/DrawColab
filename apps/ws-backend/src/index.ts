import jwt from "jsonwebtoken";
import { WebSocket, WebSocketServer } from "ws";
import { JWT_SECRET } from "@repo/backend-config/config";
import { prismaClient } from "@repo/db/client";

const wss = new WebSocketServer({ port: 8080 });

interface User {
  ws: WebSocket;
  rooms: string[];
  userId: string;
}

const users: User[] = [];

/**
 * Tells everyone in a room how many people are on the board. Sent after any
 * join or disconnect so the count is never stale.
 */
const broadcastPresence = (roomId: string) => {
  const count = users.filter((user) => user.rooms.includes(roomId)).length;
  const payload = JSON.stringify({ type: "presence", users: count });

  users.forEach((user) => {
    if (user.rooms.includes(roomId) && user.ws.readyState === WebSocket.OPEN) {
      user.ws.send(payload);
    }
  });
};

//authanticat user
const checkUser = (token: string): string | null => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (typeof decoded === "string") return null;

    if (!decoded || !decoded.userId) return null;

    return decoded.userId;
  } catch {
    return null;
  }
};

wss.on("connection", function connection(ws, request) {
  const url = request.url;
  if (!url) return;

  const queryParams = new URLSearchParams(url.split("?")[1]);
  const token = queryParams.get("token") || "";

  //decode token and get userId
  const userId = checkUser(token);

  if (userId == null) {
    ws.close();
    return null;
  }

  users.push({
    userId,
    rooms: [],
    ws,
  });

  ws.on("message", async function message(data) {
    let parsedData;

    if (typeof data !== "string") {
      parsedData = JSON.parse(data.toString());
    } else {
      parsedData = JSON.parse(data);
    }

    if (parsedData.type === "join_room") {
      const user = users.find((x) => x.ws === ws);
      if (!user) return;
      if (!user.rooms.includes(parsedData.roomId)) {
        user.rooms.push(parsedData.roomId);
      }
      broadcastPresence(parsedData.roomId);
    }

    if (parsedData.data === "leave_room") {
      const user = users.find((x) => x.ws === ws);
      if (!user) return;

      user.rooms = user?.rooms.filter((x) => x === parsedData.room);
    }

    if (parsedData.type === "chat") {
      const roomId = parsedData.roomId;
      const message = parsedData.message;
      const shapeId = JSON.parse(message).shape?.id;

      // New shapes go on top, so the next z-index is one past the current max.
      const top = await prismaClient.chat.aggregate({
        where: { roomId: Number(roomId) },
        _max: { zIndex: true },
      });

      await prismaClient.chat.create({
        data: {
          roomId: Number(roomId),
          message,
          userId,
          zIndex: (top._max.zIndex ?? 0) + 1,
          ...(shapeId ? { id: shapeId } : {}),
        },
      });

      users.forEach((user) => {
        if (user.rooms.includes(roomId)) {
          user.ws.send(
            JSON.stringify({
              type: "chat",
              message: message,
              roomId,
            }),
          );
        }
      });
    }

    if (parsedData.type === "update") {
      const roomId = parsedData.roomId;
      const message = parsedData.message;
      const shape = JSON.parse(message).shape;

      if (!shape?.id) return;

      await prismaClient.chat.updateMany({
        where: {
          id: shape.id,
          roomId: Number(roomId),
        },
        data: { message },
      });

      users.forEach((user) => {
        if (user.rooms.includes(roomId)) {
          user.ws.send(
            JSON.stringify({
              type: "update",
              message,
              roomId,
            }),
          );
        }
      });
    }

    if (parsedData.type === "reorder") {
      const roomId = parsedData.roomId;
      const shapeIds: string[] = parsedData.shapeIds ?? [];

      if (shapeIds.length === 0) return;

      // The client sends the full paint order, so the index in the array is
      // the z-index. One transaction keeps the order consistent.
      await prismaClient.$transaction(
        shapeIds.map((id, index) =>
          prismaClient.chat.updateMany({
            where: { id, roomId: Number(roomId) },
            data: { zIndex: index },
          }),
        ),
      );

      users.forEach((user) => {
        if (user.rooms.includes(roomId)) {
          user.ws.send(
            JSON.stringify({
              type: "reorder",
              shapeIds,
              roomId,
            }),
          );
        }
      });
    }

    if (parsedData.type === "erase") {
      const roomId = parsedData.roomId;
      const shapeIds: string[] = parsedData.shapeIds ?? [];

      if (shapeIds.length === 0) return;

      await prismaClient.chat.deleteMany({
        where: {
          id: { in: shapeIds },
          roomId: Number(roomId),
        },
      });

      users.forEach((user) => {
        if (user.rooms.includes(roomId)) {
          user.ws.send(
            JSON.stringify({
              type: "erase",
              shapeIds,
              roomId,
            }),
          );
        }
      });
    }
  });

  ws.on("close", () => {
    const index = users.findIndex((user) => user.ws === ws);
    if (index === -1) return;

    const leaving = users[index];
    if (!leaving) return;

    users.splice(index, 1);
    // Every room the socket was in needs a fresh count.
    new Set(leaving.rooms).forEach(broadcastPresence);
  });
});
