import Logo from "@/components/layout/Logo";

export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto w-full max-w-md py-8 md:py-14">
      <div className="rounded-2xl bg-gradient-to-b from-card to-sidebar p-6 shadow-2xl ring-1 ring-white/5 sm:p-10">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <h1 className="text-center text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 text-center text-sm text-muted">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
      {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
    </div>
  );
}

export function Field({ label, error, id, hint, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={`w-full rounded-md bg-white/[0.07] px-4 py-3 outline-none ring-1 transition placeholder:text-subtle focus:ring-2 focus:ring-accent ${error ? "ring-red-500" : "ring-white/15 hover:ring-white/30"}`}
        {...props}
      />
      {error ? (
        <p id={`${id}-err`} className="mt-1 text-xs text-red-400">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

export function safeNext(next) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}
