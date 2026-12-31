"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Modal } from "./ui/Modal";

interface JoinRoomProps {
  onClose: () => void;
  onJoinRoom: (room: {
    id: number;
    slug: string;
    createdAt: string;
    adminId: string;
  }) => void;
}

export default function JoinRoom({ onClose, onJoinRoom }: JoinRoomProps) {
  const [roomId, setRoomId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const joinExistingRoom = () => {
    const id = roomId.trim();
    if (!id) return;

    if (!/^\d+$/.test(id)) {
      setError("A room id is a number. Check the link you were sent.");
      return;
    }

    onJoinRoom({
      id: Number(id),
      slug: `Room ${id}`,
      createdAt: new Date().toISOString(),
      adminId: "",
    });
    router.push(`/canvas/${id}`);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Join a room"
      description="Paste the room id from the link you were sent."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          joinExistingRoom();
        }}
        className="flex flex-col gap-4"
      >
        <Input
          label="Room id"
          value={roomId}
          onChange={(event) => {
            setRoomId(event.target.value);
            setError(null);
          }}
          placeholder="42"
          inputMode="numeric"
          autoFocus
          error={error ?? undefined}
        />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!roomId.trim()}>
            Join room
          </Button>
        </div>
      </form>
    </Modal>
  );
}
