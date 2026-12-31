"use client";

import { SignInSchema } from "@repo/common/types";
import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import AuthShell from "../../components/AuthShell";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { HTTP_BACKEND } from "../../config";

export default function SignIn() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const data = {
      username: String(formData.get("username")),
      password: String(formData.get("password")),
    };

    if (!SignInSchema.safeParse(data).success) {
      setError("Enter an email address and a password.");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${HTTP_BACKEND}/api/user/signIn`,
        data,
      );
      localStorage.setItem("authorization", response.data.token);
      router.push("/canvas");
    } catch {
      setError("That email and password do not match an account.");
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Your rooms and everything drawn in them are waiting."
      footer={
        <>
          No account yet?{" "}
          <Link href="/signup" className="text-accent-400 hover:text-accent-300">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={signIn} className="flex flex-col gap-4" noValidate>
        <Input
          label="Email address"
          name="username"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          required
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />

        {error && (
          <p role="alert" className="text-[13px] text-bad-500">
            {error}
          </p>
        )}

        <Button type="submit" variant="primary" loading={loading}>
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
