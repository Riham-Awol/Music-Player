"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import AuthCard, { Field } from "@/components/auth/AuthCard";
import { api } from "@/lib/fetcher";

export default function ResetPasswordForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const token = sp.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!token)
    return (
      <AuthCard title="Invalid reset link" subtitle="This link is missing its token.">
        <Link href="/forgot-password" className="block rounded-full bg-accent py-3 text-center font-bold">Request a new link</Link>
      </AuthCard>
    );

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return setError("Passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/reset-password", { method: "POST", body: { token, password } });
      router.replace("/login?reset=1");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={submit} className="space-y-4">
        {error && <p role="alert" className="rounded-md bg-red-500/15 px-4 py-3 text-sm text-red-300">{error}</p>}
        <Field id="password" label="New password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters, with a letter and a number." />
        <Field id="confirm" label="Confirm password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <button type="submit" disabled={busy || !password} className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 font-bold hover:bg-accent-soft disabled:opacity-50">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Update password
        </button>
      </form>
    </AuthCard>
  );
}
