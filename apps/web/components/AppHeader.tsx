"use client";

import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "./useAuth";
import { Button } from "./ui/Button";
import { LogOutIcon } from "./ui/icons";

/**
 * The one header every page shares. Keeps the wordmark, the theme switch
 * and the account action in the same place so they never drift apart.
 */
export default function AppHeader() {
  const { isSignedIn, ready, signOut } = useAuth();

  return (
    <header className="flex h-16 items-center justify-between gap-4">
      <Link
        href="/"
        className="text-sm font-semibold tracking-tight text-ink-100"
      >
        DrawColab
      </Link>

      <div className="flex items-center gap-2">
        <ThemeToggle />

        {/* Render nothing until the token is known, so the header does not
            flash "Sign in" at someone who is already signed in. */}
        {ready &&
          (isSignedIn ? (
            <Button size="sm" variant="ghost" onClick={signOut}>
              <LogOutIcon className="size-4" />
              Sign out
            </Button>
          ) : (
            <Link
              href="/signin"
              className="inline-flex h-8 items-center rounded-(--radius-control) px-3 text-[13px] font-medium text-ink-300 transition-colors duration-150 hover:bg-ink-800 hover:text-ink-100"
            >
              Sign in
            </Link>
          ))}
      </div>
    </header>
  );
}
