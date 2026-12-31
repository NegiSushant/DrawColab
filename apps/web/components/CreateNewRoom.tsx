"use client";

import axios from "axios";
import { useState } from "react";
import { HTTP_BACKEND } from "../config";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Modal } from "./ui/Modal";

interface CreateRoomProps {
  onClose: () => void;
  onRoomCreated: (room: {
    id: number;
    slug: string;
    createdAt: string;
    adminId: string;
  }) => void;
}

export default function CreateRoom({
  onClose,
  onRoomCreated,
}: CreateRoomProps) {
  const [roomName, setRoomName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createRoom = async () => {
    if (!roomName.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("authorization");
      const response = await axios.post(
        `${HTTP_BACKEND}/api/room/create`,
        { name: roomName.trim() },
        { headers: { Authorization: token } },
      );

      onRoomCreated({
        id: response.data.roomId,
        slug: roomName.trim(),
        createdAt: new Date().toISOString(),
        adminId: "",
      });
    } catch {
      setError("Could not create the room. Try a different name.");
      setLoading(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Create a room"
      description="Anyone with the link can draw on it."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          createRoom();
        }}
        className="flex flex-col gap-4"
      >
        <Input
          label="Room name"
          value={roomName}
          onChange={(event) => setRoomName(event.target.value)}
          placeholder="Design review"
          autoFocus
          error={error ?? undefined}
        />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            disabled={!roomName.trim()}
          >
            Create room
          </Button>
        </div>
      </form>
    </Modal>
  );
}
