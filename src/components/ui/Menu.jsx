"use client";
/** Lightweight accessible popover menu rendered in a portal. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";

export function useMenu() {
  const [anchor, setAnchor] = useState(null);
  return {
    anchor,
    open: (e) => {
      e.stopPropagation();
      e.preventDefault();
      setAnchor(anchor ? null : e.currentTarget);
    },
    openAt: (el) => setAnchor(el),
    close: () => setAnchor(null),
  };
}

export function Menu({ anchor, onClose, children, width = 240, label = "Options" }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);

  useLayoutEffect(() => {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const h = ref.current?.offsetHeight || 300;
    let left = Math.min(r.right - width, window.innerWidth - width - 8);
    left = Math.max(8, left);
    let top = r.bottom + 6;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
    setPos({ top, left });
  }, [anchor, width]);

  useEffect(() => {
    if (!anchor) return;
    const onDown = (e) => {
      if (!ref.current?.contains(e.target) && !anchor.contains(e.target)) onClose();
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
        anchor.focus?.();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const items = [...ref.current.querySelectorAll('[role="menuitem"]:not([disabled])')];
        const i = items.indexOf(document.activeElement);
        const n = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[n]?.focus();
      }
    };
    const onScroll = () => onClose();
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onScroll);
    document.addEventListener("scroll", onScroll, true);
    setTimeout(() => ref.current?.querySelector('[role="menuitem"]')?.focus(), 10);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [anchor, onClose]);

  if (!anchor || typeof document === "undefined") return null;
  return createPortal(
    <motion.div
      ref={ref}
      role="menu"
      aria-label={label}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.12 }}
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width }}
      className="fixed z-[85] max-h-[70vh] overflow-y-auto rounded-lg bg-elevated p-1 shadow-2xl ring-1 ring-white/10"
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </motion.div>,
    document.body
  );
}

export function MenuItem({ icon: Icon, children, onClick, danger, disabled, href }) {
  const cls = `flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm outline-none transition hover:bg-white/10 focus:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent ${danger ? "text-red-400" : "text-white/90"}`;
  if (href)
    return (
      <a role="menuitem" href={href} onClick={onClick} className={cls} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
        {Icon && <Icon className="h-4 w-4 shrink-0 text-muted" aria-hidden />}
        {children}
      </a>
    );
  return (
    <button role="menuitem" type="button" onClick={onClick} disabled={disabled} className={cls}>
      {Icon && <Icon className="h-4 w-4 shrink-0 text-muted" aria-hidden />}
      {children}
    </button>
  );
}

export const MenuDivider = () => <div className="my-1 h-px bg-white/10" role="separator" />;
