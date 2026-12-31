"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "./useAuth";
import { CheckIcon, LinkIcon, LogOutIcon, UsersIcon } from "./ui/icons";

/**
 * The board's top chrome: which room you are in, how to share it, who else
 * is here, and the two global controls. Kept as a floating island so the
 * canvas stays edge to edge.
 */
export default function RoomHeader({
  roomId,
  peers,
}: {
  roomId: string;
  peers: number;
}) {
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");
  const { signOut } = useAuth();
  const router = useRouter();

  // Read the URL after mount so server and client markup agree.
  useEffect(() => {
    setUrl(window.location.href);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard can be blocked; the link is still visible in the address bar.
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-20 flex justify-center px-4">
      <div className="pointer-events-auto flex items-center gap-1 rounded-island bg-ink-900/85 p-1.5 pl-3.5 backdrop-blur-md shadow-[0_0_0_1px_var(--hairline-strong),0_12px_32px_-8px_var(--shadow-deep)]">
        <button
          type="button"
          onClick={() => router.push("/canvas")}
          className="mr-1 text-[13px] font-medium text-ink-100 transition-colors duration-150 hover:text-ink-300"
        >
          Room {roomId}
        </button>

        <span
          className="mr-1 flex items-center gap-1.5 rounded-full bg-ink-800 px-2.5 py-1 text-[12px] text-ink-300"
          title={`${peers} ${peers === 1 ? "person" : "people"} on this board`}
        >
          <UsersIcon className="size-3.5 text-ink-400" />
          <span className="tnum">{peers}</span>
        </span>

        <button
          type="button"
          onClick={copyLink}
          className="flex h-8 items-center gap-1.5 rounded-[calc(var(--radius-island)-0.375rem)] px-2.5 text-[13px] text-ink-300 transition-colors duration-150 hover:bg-ink-800 hover:text-ink-100"
        >
          {copied ? (
            <CheckIcon className="size-4 text-good-500" />
          ) : (
            <LinkIcon className="size-4" />
          )}
          {copied ? "Link copied" : "Copy link"}
        </button>

        <span
          aria-hidden="true"
          className="mx-0.5 h-5 w-px bg-ink-700"
        />

        <ThemeToggle />

        <button
          type="button"
          onClick={signOut}
          aria-label="Sign out"
          title="Sign out"
          className="grid size-8 place-items-center rounded-[calc(var(--radius-island)-0.375rem)] text-ink-300 transition-colors duration-150 hover:bg-ink-800 hover:text-ink-100"
        >
          <LogOutIcon className="size-4" />
        </button>
      </div>
    </div>
  );
}
