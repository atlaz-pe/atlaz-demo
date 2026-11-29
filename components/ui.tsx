"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success" | "whatsapp";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary: "bg-surface-2 text-ink ring-1 ring-line hover:bg-[#37373d] hover:text-ink-strong",
  ghost: "text-ink-soft hover:bg-hover hover:text-ink-strong",
  danger: "text-err-text ring-1 ring-err/40 hover:bg-err/10",
  success: "bg-[#16825d] text-white hover:bg-[#1b9469]",
  whatsapp: "bg-[#25D366] text-[#08260f] hover:bg-[#2ee372]",
};

const SIZES = { sm: "h-8 px-2.5 text-[13px]", md: "h-10 px-3.5 text-sm", lg: "h-12 px-5 text-[15px]" };
const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZES }) {
  return <button {...props} className={cn(BASE, SIZES[size], VARIANTS[variant], className)} />;
}

export function LinkButton({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: keyof typeof SIZES }) {
  return <a target="_blank" rel="noopener noreferrer" {...props} className={cn(BASE, SIZES[size], VARIANTS[variant], className)} />;
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-lg border border-line bg-surface", className)}>{children}</div>;
}

export type Tone = "gray" | "green" | "amber" | "red" | "blue";
const TONES: Record<Tone, string> = {
  gray: "bg-white/5 text-ink-soft ring-white/10",
  green: "bg-ok/10 text-ok ring-ok/25",
  amber: "bg-warn/15 text-warn-text ring-warn/30",
  red: "bg-err/15 text-err-text ring-err/30",
  blue: "bg-info/15 text-[#75beff] ring-info/30",
};

export function Badge({ tone = "gray", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[11.5px] font-semibold ring-1", TONES[tone], className)}>{children}</span>;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
  stretch,
  size = "md",
}: {
  value: T;
  options: { value: T; label: string; icon?: React.ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
  stretch?: boolean;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn(stretch ? "flex w-full" : "inline-flex", "rounded-md bg-surface-2 p-0.5 ring-1 ring-line", className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded font-semibold transition",
            size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
            stretch && "flex-1 px-2",
            value === o.value ? "bg-[#37373d] text-ink-strong shadow-[inset_0_-2px_0_0_var(--color-accent)]" : "text-ink-soft hover:text-ink-strong",
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn("flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-xl border border-line bg-surface shadow-[0_8px_40px_rgba(0,0,0,.6)] sm:rounded-lg", wide ? "sm:max-w-2xl" : "sm:max-w-md")}
      >
        <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-2.5">
          <h2 className="text-sm font-semibold text-ink-strong">{title}</h2>
          <button onClick={onClose} className="rounded p-1 text-ink-soft hover:bg-hover hover:text-ink-strong" aria-label="Cerrar">
            <X className="size-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-4 sm:p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "h-10 w-full rounded-md border border-input bg-input px-3 text-[15px] text-ink-strong outline-none transition placeholder:text-ink-faint focus:border-accent";

export function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="rounded-lg bg-white/5 p-3 text-ink-soft">{icon}</div>
      <p className="font-semibold text-ink-strong">{title}</p>
      <p className="max-w-xs text-sm text-ink-soft">{text}</p>
    </div>
  );
}

/** Encabezado de módulo con una línea de "código" decorativa, al estilo del editor. */
export function ModuleHeader({ fn, comment, title, subtitle, actions }: { fn: string; comment: string; title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="font-mono text-[12.5px] leading-relaxed">
          <span className="text-syn-com">{`// ${comment}`}</span>
          <br />
          <span className="text-syn-kw">export function </span>
          <span className="text-syn-fn">{fn}</span>
          <span className="text-ink-soft">() {"{"}</span>
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-strong">{title}</h1>
        {subtitle && <p className="text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
