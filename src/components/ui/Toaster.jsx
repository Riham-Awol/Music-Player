"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useUI } from "@/store/ui";

const ICON = { success: CheckCircle2, error: AlertCircle, info: Info };

export default function Toaster() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--player-h)+72px)] z-[90] flex flex-col items-center gap-2 px-4 md:bottom-[calc(var(--player-h)+16px)]" aria-live="polite" role="status">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = ICON[t.type] || Info;
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-medium text-black shadow-2xl"
            >
              <Icon className={`h-4 w-4 shrink-0 ${t.type === "error" ? "text-red-600" : t.type === "success" ? "text-violet-600" : "text-zinc-600"}`} aria-hidden />
              <span>{t.message}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="ml-1 rounded p-0.5 text-zinc-500 hover:text-black">
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
