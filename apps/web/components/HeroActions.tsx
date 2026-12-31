"use client";

import Link from "next/link";
import { ArrowRightIcon } from "./ui/icons";
import { useAuth } from "./useAuth";

const primary =
  "inline-flex h-10 items-center gap-2 rounded-(--radius-control) bg-accent-500 px-4 text-sm font-medium text-white shadow-[0_1px_2px_var(--shadow-soft)] transition-colors duration-150 hover:bg-accent-400";
const secondary =
  "inline-flex h-10 items-center rounded-(--radius-control) bg-ink-800 px-4 text-sm font-medium text-ink-100 shadow-[0_0_0_1px_var(--hairline-strong)] transition-colors duration-150 hover:bg-ink-700";

export default function HeroActions() {
  const { ready, isSignedIn } = useAuth();

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      {!ready ? (
        <span className="h-10" aria-hidden />
      ) : isSignedIn ? (
        <Link href="/canvas" className={primary}>
          Open your rooms
          <ArrowRightIcon className="size-4" />
        </Link>
      ) : (
        <>
          <Link href="/signup" className={primary}>
            Create a room
            <ArrowRightIcon className="size-4" />
          </Link>
          <Link href="/signin" className={secondary}>
            Sign in
          </Link>
        </>
      )}
    </div>
  );
}
