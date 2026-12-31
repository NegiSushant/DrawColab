"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

const TOKEN_KEY = "authorization";

/**
 * Reads the JWT out of localStorage. Returns null on the server and on the
 * first client render, so callers must treat null as "not known yet".
 */
export function useAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setToken(localStorage.getItem(TOKEN_KEY));
    setReady(true);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    router.push("/");
  }, [router]);

  return { token, ready, isSignedIn: Boolean(token), signOut };
}
