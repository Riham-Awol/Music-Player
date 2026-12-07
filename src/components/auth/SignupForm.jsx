"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import AuthCard, { Field, safeNext } from "@/components/auth/AuthCard";
import { api } from "@/lib/fetcher";

function validate({ name, email, password }) {
  const e = {};
  if (!name.trim()) e.name = "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address.";
  if (password.length < 8) e.password = "Use at least 8 characters.";
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) e.password = "Include at least one letter and one number.";
  return e;
}

export default function SignupForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = safeNext(sp.get("next"));
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/register", { method: "POST", body: { ...form, email: form.email.trim() } });
      const res = await signIn("credentials", { email: form.email.trim(), password: form.password, redirect: false });
      if (res?.error) throw new Error("Account created, but automatic sign-in failed. Please log in.");
      router.replace(next);
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthCard
      title="Sign up to start listening"
      subtitle="Free account · save playlists, favorites and history"
      footer={
        <>
          Already have an account?{" "}
          <Link href={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-white underline hover:text-accent-soft">
            Log in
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
        <Field id="name" label="Name" autoComplete="name" maxLength={80} value={form.name} onChange={set("name")} error={errors.name} placeholder="What should we call you?" />
        <Field id="email" label="Email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} placeholder="you@example.com" />
        <Field id="password" label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password} hint="At least 8 characters, with a letter and a number." />
        <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 font-bold transition hover:bg-accent-soft disabled:opacity-50">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Create account
        </button>
      </form>
    </AuthCard>
  );
}
