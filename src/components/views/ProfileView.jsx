"use client";
import { useRef, useState } from "react";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { Camera, Loader2, Check } from "lucide-react";
import RequireAuth from "@/components/layout/RequireAuth";
import Artwork from "@/components/ui/Artwork";
import { Button } from "@/components/ui/Buttons";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { Field } from "@/components/auth/AuthCard";
import { api } from "@/lib/fetcher";
import { resizeImage } from "@/lib/image-resize";
import { formatDate } from "@/lib/format";
import { toast } from "@/store/ui";

function Card({ title, description, children }) {
  return (
    <section className="rounded-xl bg-card/70 p-5 md:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ProfileForm({ user, onSaved }) {
  const { update } = useSession();
  const [form, setForm] = useState({ name: user.name, bio: user.bio || "", country: user.country || "" });
  const [avatar, setAvatar] = useState(user.avatar);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const fileRef = useRef(null);

  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setAvatar(await resizeImage(f, 320));
    } catch (er) {
      setError(er.message);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { user: u } = await api("/api/me", { method: "PUT", body: { name: form.name.trim(), bio: form.bio, country: form.country.trim(), avatar: avatar || null } });
      if (u.name !== user.name) await update({ name: u.name });
      onSaved(u);
      toast("Profile saved", { type: "success" });
    } catch (er) {
      setError(er.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-6 sm:flex-row">
      <div className="flex flex-col items-center gap-2">
        <button type="button" onClick={() => fileRef.current?.click()} className="group relative" aria-label="Change profile image">
          <Artwork src={avatar} alt={form.name} kind="artist" className="h-36 w-36 shadow-xl" />
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full bg-black/60 text-xs font-semibold opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <Camera className="h-6 w-6" /> Choose photo
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
        {avatar && (
          <button type="button" onClick={() => setAvatar(null)} className="text-xs font-semibold text-muted hover:text-white">
            Remove photo
          </button>
        )}
      </div>
      <div className="flex-1 space-y-4">
        <Field id="name" label="Display name" value={form.name} maxLength={80} required onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        <div>
          <label htmlFor="bio" className="mb-1.5 block text-sm font-semibold">Bio</label>
          <textarea id="bio" value={form.bio} maxLength={500} rows={3} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} className="w-full resize-none rounded-md bg-white/[0.07] px-4 py-3 outline-none ring-1 ring-white/15 focus:ring-2 focus:ring-accent" placeholder="Tell people what you're into" />
        </div>
        <Field id="country" label="Country code" value={form.country} maxLength={2} placeholder="e.g. US" hint="Two-letter ISO code (optional)." onChange={(e) => setForm((f) => ({ ...f, country: e.target.value.toUpperCase() }))} />
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <Button type="submit" disabled={busy || !form.name.trim()}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save profile</Button>
      </div>
    </form>
  );
}

function Preferences() {
  const { data: genres } = useSWR("/api/music/genres");
  const { data: prefs, mutate } = useSWR("/api/me/preferences");
  if (!prefs || !genres) return <Skeleton className="h-32" />;
  return <PreferencesForm genres={genres} prefs={prefs} mutate={mutate} />;
}

function PreferencesForm({ genres, prefs, mutate }) {
  const [selected, setSelected] = useState(prefs.favoriteGenres);
  const [explicit, setExplicit] = useState(prefs.allowExplicit);
  const [busy, setBusy] = useState(false);
  const has = (id) => selected.some((g) => g.id === id);
  const toggle = (g) => setSelected((s) => (has(g.id) ? s.filter((x) => x.id !== g.id) : s.length >= 10 ? s : [...s, { id: g.id, name: g.name }]));
  const save = async () => {
    setBusy(true);
    try {
      await mutate(await api("/api/me/preferences", { method: "PUT", body: { favoriteGenres: selected, allowExplicit: explicit } }), false);
      import("swr").then(({ mutate: m }) => m("/api/music/recommendations"));
      toast("Preferences saved", { type: "success" });
    } catch (e) {
      toast(e.message, { type: "error" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <p className="mb-3 text-sm font-semibold">Favorite genres <span className="font-normal text-muted">(up to 10)</span></p>
      <div className="flex flex-wrap gap-2">
        {genres.genres.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => toggle(g)}
            aria-pressed={has(g.id)}
            className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${has(g.id) ? "bg-accent text-white" : "bg-white/[0.08] hover:bg-white/[0.15]"}`}
          >
            {has(g.id) && <Check className="h-3.5 w-3.5" />} {g.name}
          </button>
        ))}
      </div>
      <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" checked={explicit} onChange={(e) => setExplicit(e.target.checked)} className="h-4 w-4 accent-[#a855f7]" />
        Allow explicit content in recommendations
      </label>
      <Button className="mt-5" onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save preferences</Button>
    </div>
  );
}

function PasswordForm() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return setError("New passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      await api("/api/me/password", { method: "PUT", body: { currentPassword: form.currentPassword, newPassword: form.newPassword } });
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
      toast("Password changed", { type: "success" });
    } catch (er) {
      setError(er.message);
    } finally {
      setBusy(false);
    }
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <form onSubmit={submit} className="max-w-md space-y-4">
      <Field id="current" label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={set("currentPassword")} required />
      <Field id="new" label="New password" type="password" autoComplete="new-password" value={form.newPassword} onChange={set("newPassword")} required hint="At least 8 characters, with a letter and a number." />
      <Field id="confirm" label="Confirm new password" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} required />
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <Button type="submit" variant="outline" disabled={busy || !form.currentPassword || !form.newPassword}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Change password</Button>
    </form>
  );
}

function Inner() {
  const { data, error, mutate } = useSWR("/api/me");
  if (error) return <ErrorState error={error} onRetry={() => mutate()} />;
  if (!data) return <Skeleton className="h-64" />;
  const u = data.user;
  const stats = [
    ["Playlists", u.stats.playlists],
    ["Liked songs", u.stats.favoriteTracks],
    ["Saved albums", u.stats.favoriteAlbums],
    ["Following", u.stats.favoriteArtists],
    ["Plays", u.stats.recentlyPlayed],
  ];
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Profile</p>
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{u.name}</h1>
        <p className="mt-1 text-sm text-muted">{u.email} · Member since {formatDate(u.createdAt)}</p>
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {stats.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="text-lg font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Card title="Your profile">
        <ProfileForm user={u} onSaved={(nu) => mutate({ user: nu }, false)} />
      </Card>
      <Card title="Listening preferences" description="Used by the recommendation engine together with your favorites and listening history.">
        <Preferences />
      </Card>
      <Card title="Password">
        <PasswordForm />
      </Card>
    </div>
  );
}

export default function ProfileView() {
  return (
    <div className="mx-auto max-w-4xl pt-2">
      <RequireAuth title="Sign in to see your profile">
        <Inner />
      </RequireAuth>
    </div>
  );
}
