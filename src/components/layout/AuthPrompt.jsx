"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Music2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { useUI } from "@/store/ui";

export default function AuthPrompt() {
  const prompt = useUI((s) => s.authPrompt);
  const close = useUI((s) => s.closeAuthPrompt);
  const pathname = usePathname();
  const next = encodeURIComponent(pathname || "/");
  return (
    <Modal open={!!prompt} onClose={close} title="Your library lives here" size="sm">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-2">
          <Music2 className="h-7 w-7" />
        </div>
        <p className="text-muted">{prompt?.reason || "Sign in to save music."}</p>
        <p className="mt-1 text-sm text-subtle">Listening to previews is free — no account required.</p>
        <div className="mt-6 flex flex-col gap-2">
          <Link href={`/signup?next=${next}`} onClick={close} className="rounded-full bg-accent px-5 py-2.5 font-semibold hover:bg-accent-soft">
            Create a free account
          </Link>
          <Link href={`/login?next=${next}`} onClick={close} className="rounded-full border border-white/20 px-5 py-2.5 font-semibold hover:border-white">
            Log in
          </Link>
        </div>
      </div>
    </Modal>
  );
}
