"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import AuthCard, { Field, safeNext } from "@/components/auth/AuthCard";

export default function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = safeNext(sp.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await signIn("credentials", { email, password, redirect: false });
      if (res?.error) {
        setError(res.code === "rate_limited" ? "Too many attempts. Please wait a few minutes and try again." : "Incorrect email or password.");
        setBusy(false);
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection.");
      setBusy(false);
    }
  };

  return (
    <AuthCard
      title="Log in to Melody"
      subtitle={sp.get("reset") === "1" ? "Password updated — log in with your new password." : undefined}
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href={`/signup${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-white underline hover:text-accent-soft">
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <p role="alert" className="rounded-md bg-red-500/15 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        )}
        <Field id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <Field id="password" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm text-muted underline hover:text-white">
            Forgot your password?
          </Link>
        </div>
        <button type="submit" disabled={busy || !email || !password} className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 font-bold transition hover:bg-accent-soft disabled:opacity-50">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Log in
        </button>
      </form>
    </AuthCard>
  );
}
