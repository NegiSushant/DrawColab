"use client";

import { CreateUserSchema } from "@repo/common/types";
import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import AuthShell from "../../components/AuthShell";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { HTTP_BACKEND } from "../../config";

export default function SignUp() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const signUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const data = {
      username: String(formData.get("username")),
      name: String(formData.get("name")),
      password: String(formData.get("password")),
    };

    if (!CreateUserSchema.safeParse(data).success) {
      setError("Use a valid email, a name, and a password of 6 characters or more.");
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${HTTP_BACKEND}/api/user/signUp`, data);
      router.push("/signin");
    } catch {
      setError("An account with that email already exists.");
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Then open a room and share the link with whoever you are drawing with."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/signin" className="text-accent-400 hover:text-accent-300">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={signUp} className="flex flex-col gap-4" noValidate>
        <Input
          label="Email address"
          name="username"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          required
        />
        <Input
          label="Name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Sushant"
          required
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 6 characters."
          required
        />

        {error && (
          <p role="alert" className="text-[13px] text-bad-500">
            {error}
          </p>
        )}

        <Button type="submit" variant="primary" loading={loading}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
