"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import CreateRoom from "../../components/CreateNewRoom";
import JoinRoom from "../../components/JoinRoom";
import AppHeader from "../../components/AppHeader";
import { Button } from "../../components/ui/Button";
import { PlusIcon, SpinnerIcon } from "../../components/ui/icons";
import { HTTP_BACKEND } from "../../config";

interface RoomData {
  id: number;
  slug: string;
  createdAt: string;
  adminId: string;
}

export default function Canvas() {
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isJoinRoom, setIsRoomJoin] = useState(false);
  const [isCreateRoom, setIsCreateRoom] = useState(false);
  const router = useRouter();

  const getRooms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("authorization");
      const response = await axios.get(`${HTTP_BACKEND}/api/room/room`, {
        headers: { Authorization: token },
      });
      setRooms(response.data.data ?? []);
    } catch {
      setError("Could not load your rooms.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getRooms();
  }, [getRooms]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-280 flex-col px-6">
      <AppHeader />

      <section className="flex-1 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.02em]">
              Your rooms
            </h1>
            <p className="mt-2 text-[13px] text-ink-400">
              {loading
                ? "Loading"
                : rooms.length === 0
                  ? "Nothing here yet."
                  : `${rooms.length} ${rooms.length === 1 ? "room" : "rooms"}.`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => setIsRoomJoin(true)}>
              Join a room
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsCreateRoom(true)}
            >
              <PlusIcon className="size-4" />
              New room
            </Button>
          </div>
        </div>

        <div className="mt-7">
          {loading ? (
            <div className="flex items-center gap-2 py-10 text-[13px] text-ink-400">
              <SpinnerIcon className="size-4 animate-spin" />
              Loading your rooms
            </div>
          ) : error ? (
            <div className="surface flex items-center justify-between gap-4 p-4">
              <p className="text-[13px] text-ink-300">{error}</p>
              <Button size="sm" onClick={getRooms}>
                Try again
              </Button>
            </div>
          ) : rooms.length === 0 ? (
            <div className="surface flex flex-col items-start gap-4 p-6">
              <div>
                <h2 className="text-sm font-medium text-ink-100">
                  No rooms yet
                </h2>
                <p className="mt-1 max-w-[46ch] text-[13px] leading-relaxed text-ink-400">
                  A room is one shared board. Create one and send the link to
                  whoever you are drawing with.
                </p>
              </div>
              <Button variant="primary" onClick={() => setIsCreateRoom(true)}>
                <PlusIcon className="size-4" />
                Create a room
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {rooms.map((room) => (
                <li key={room.id}>
                  <button
                    type="button"
                    onClick={() => router.push(`/canvas/${room.id}`)}
                    className="surface flex w-full items-center justify-between gap-4 p-4 text-left transition-colors duration-150 hover:bg-ink-850"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium text-ink-100">
                        {room.slug}
                      </span>
                      <span className="mt-0.5 text-[12px] text-ink-500">
                        Created{" "}
                        {new Date(room.createdAt).toLocaleDateString(undefined, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </span>
                    <span className="tnum shrink-0 text-[12px] text-ink-500">
                      #{room.id}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {isCreateRoom && (
        <CreateRoom
          onClose={() => setIsCreateRoom(false)}
          onRoomCreated={(room) => {
            setRooms((prev) => [room, ...prev]);
            setIsCreateRoom(false);
            router.push(`/canvas/${room.id}`);
          }}
        />
      )}

      {isJoinRoom && (
        <JoinRoom
          onClose={() => setIsRoomJoin(false)}
          onJoinRoom={() => setIsRoomJoin(false)}
        />
      )}
    </main>
  );
}
