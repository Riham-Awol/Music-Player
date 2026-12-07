"use client";
import { useState } from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";
import AuthCard, { Field } from "@/components/auth/AuthCard";
import { api } from "@/lib/fetcher";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle");
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setState("busy");
    setError(null);
    try {
      await api("/api/auth/forgot-password", { method: "POST", body: { email: email.trim() } });
      setState("sent");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  };
  return (
    <AuthCard title="Reset your password" subtitle="Enter your email and we'll send you a link to choose a new password." footer={<Link href="/login" className="underline hover:text-white">Back to log in</Link>}>
      {state === "sent" ? (
        <div className="text-center" role="status">
          <MailCheck className="mx-auto h-12 w-12 text-accent" />
          <p className="mt-4">If an account exists for <strong>{email}</strong>, a reset link is on its way. It expires in 1 hour.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <p role="alert" className="rounded-md bg-red-500/15 px-4 py-3 text-sm text-red-300">{error}</p>}
          <Field id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" disabled={state === "busy" || !email} className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 font-bold hover:bg-accent-soft disabled:opacity-50">
            {state === "busy" && <Loader2 className="h-4 w-4 animate-spin" />} Send reset link
          </button>
        </form>
      )}
    </AuthCard>
  );
}
