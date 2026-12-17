"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { CampaignStatus } from "@/lib/types";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
export function Button({
  variant = "primary",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary: "bg-brand text-white hover:bg-brand-600 shadow-[0_8px_24px_-8px_rgba(227,6,19,.6)]",
    secondary: "bg-white/[.06] text-white ring-1 ring-white/10 hover:bg-white/10",
    ghost: "text-zinc-300 hover:bg-white/5 hover:text-white",
    danger: "bg-transparent text-red-400 ring-1 ring-red-500/30 hover:bg-red-500/10",
  };
  return (
    <button
      {...props}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        styles[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-white/[.07] bg-ink-800 p-5", className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <span aria-hidden="true" className="mb-3 block h-1 w-10 rounded-full bg-brand" />
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const statusStyle: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  active: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  success: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  PAUSED: "bg-amber-500/10 text-amber-300 ring-amber-500/20",
  paused: "bg-amber-500/10 text-amber-300 ring-amber-500/20",
  partial: "bg-amber-500/10 text-amber-300 ring-amber-500/20",
  IN_REVIEW: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  ARCHIVED: "bg-zinc-500/10 text-zinc-400 ring-zinc-500/20",
  revoked: "bg-red-500/10 text-red-400 ring-red-500/20",
  failed: "bg-red-500/10 text-red-400 ring-red-500/20",
  expired: "bg-zinc-500/10 text-zinc-400 ring-zinc-500/20",
  running: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  PENDING_REVIEW: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  IN_PROCESS: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  PREAPPROVED: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  CAMPAIGN_PAUSED: "bg-amber-500/10 text-amber-300 ring-amber-500/20",
  ADSET_PAUSED: "bg-amber-500/10 text-amber-300 ring-amber-500/20",
  WITH_ISSUES: "bg-amber-500/10 text-amber-300 ring-amber-500/20",
  DISAPPROVED: "bg-red-500/10 text-red-400 ring-red-500/20",
  DELETED: "bg-zinc-500/10 text-zinc-400 ring-zinc-500/20",
  disabled: "bg-zinc-500/10 text-zinc-400 ring-zinc-500/20",
  unknown: "bg-zinc-500/10 text-zinc-400 ring-zinc-500/20",
  PROCESSING: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  COMPLETED: "bg-zinc-500/10 text-zinc-300 ring-zinc-500/20",
  REJECTED: "bg-red-500/10 text-red-400 ring-red-500/20",
  ERROR: "bg-red-500/10 text-red-400 ring-red-500/20",
  OFF: "bg-zinc-500/10 text-zinc-400 ring-zinc-500/20",
};
const statusLabel: Record<string, string> = {
  // Campaign statuses from Meta stay in English, as in Ads Manager.
  ACTIVE: "Active", PAUSED: "Paused", IN_REVIEW: "In review", ARCHIVED: "Archived",
  active: "চালু", paused: "বিরতিতে", success: "সফল", partial: "আংশিক", failed: "ব্যর্থ", revoked: "বাতিল", expired: "মেয়াদ শেষ", running: "চলছে",
  PENDING_REVIEW: "In review", IN_PROCESS: "Processing", PREAPPROVED: "Processing", CAMPAIGN_PAUSED: "Paused",
  ADSET_PAUSED: "Paused", WITH_ISSUES: "With issues", DISAPPROVED: "Rejected", DELETED: "Deleted",
  disabled: "বন্ধ", unknown: "অজানা",
  PROCESSING: "Processing", COMPLETED: "Completed", REJECTED: "Rejected", ERROR: "Error", OFF: "Off",
};

export function StatusBadge({ status }: { status: CampaignStatus | string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        statusStyle[status] ?? statusStyle.ARCHIVED,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusLabel[status] ?? status}
    </span>
  );
}

export function PrototypeBanner() {
  return (
    <div className="flex items-center justify-center gap-2 bg-brand px-4 py-1.5 text-center text-xs font-semibold text-white">
      নমুনা প্রিভিউ। এই পেজের সব সংখ্যা নমুনা, আসল Meta ফলাফল নয়।
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border border-white/10 bg-ink-800 p-6 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-white" aria-label="বন্ধ করুন">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-300">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "h-11 w-full rounded-lg border border-white/10 bg-ink-900 px-3.5 text-base text-white placeholder:text-zinc-600 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30 sm:text-sm";

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  const ref = useRef<HTMLTableSectionElement>(null);
  // On phones each row becomes a small card; every cell shows its column name.
  useEffect(() => {
    ref.current?.querySelectorAll("tr").forEach((tr) => {
      Array.from(tr.children).forEach((td, i) => (td as HTMLElement).setAttribute("data-label", head[i] ?? ""));
    });
  });
  return (
    <div className="rtable overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-white/[.07] text-xs text-zinc-500">
            {head.map((h, i) => (
              <th key={h || i} className="px-4 py-3 font-medium first:pl-0 last:pr-0">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody ref={ref} className="divide-y divide-white/[.05] [&_td]:px-4 [&_td]:py-3.5 [&_td:first-child]:pl-0 [&_td:last-child]:pr-px">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-ink-900 shadow-xl">
      {message}
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setMsg(null), 2200);
  }, []);
  return { toast: msg, show };
}
