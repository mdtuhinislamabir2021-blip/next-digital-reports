"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { BRAND, whatsappLink } from "@/lib/brand";

const BUSINESS = ["অনলাইন শপ / ই-কমার্স", "ফ্যাশন ও পোশাক", "বিউটি ও স্কিনকেয়ার", "ফার্নিচার ও হোম", "রেস্টুরেন্ট ও খাবার", "শিক্ষা ও কোচিং", "রিয়েল এস্টেট", "সার্ভিস ব্যবসা", "অন্য কিছু"];
const GOALS = ["বেশি মেসেজ", "ওয়েবসাইটে বিক্রি", "লিড / ফোন নম্বর", "পেজের পরিচিতি বাড়ানো"];
const BUDGETS = ["এখনো ঠিক করিনি", "মাসে $১০০-এর কম", "মাসে $১০০ - $৩০০", "মাসে $৩০০ - $১০০০", "মাসে $১০০০-এর বেশি"];

const field =
  "mt-1.5 h-12 w-full rounded-xl border border-white/10 bg-ink-950 px-4 text-[15px] text-white placeholder:text-zinc-600 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30";

/**
 * "Free audit" request. Nothing is stored on our server: the answers are
 * turned into a ready-to-send WhatsApp message, and the visitor sends it.
 */
export function AuditForm() {
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim().slice(0, 300);
    const name = get("name");
    if (!name) { setError("আপনার নাম লিখুন।"); return; }
    setError("");
    const lines = [
      `হ্যালো ${BRAND.name}, আমি ফ্রি অ্যাড অডিট চাই।`,
      `নাম: ${name}`,
      get("business") && `ব্যবসার নাম: ${get("business")}`,
      get("type") && `ব্যবসার ধরন: ${get("type")}`,
      get("page") && `Facebook পেজ / ওয়েবসাইট: ${get("page")}`,
      get("goal") && `লক্ষ্য: ${get("goal")}`,
      get("budget") && `বিজ্ঞাপনের বাজেট: ${get("budget")}`,
    ].filter(Boolean);
    const link = whatsappLink(lines.join("\n"));
    if (link) window.open(link, "_blank", "noopener,noreferrer");
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-white/[.08] bg-white/[.03] p-6 sm:p-8" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-zinc-300">আপনার নাম *
          <input name="name" autoComplete="name" required maxLength={80} className={field} placeholder="যেমন: রাকিব হাসান" />
        </label>
        <label className="text-sm font-medium text-zinc-300">ব্যবসার নাম
          <input name="business" autoComplete="organization" maxLength={120} className={field} placeholder="যেমন: রাকিব ফ্যাশন" />
        </label>
        <label className="text-sm font-medium text-zinc-300">ব্যবসার ধরন
          <select name="type" className={field} defaultValue="">
            <option value="">বেছে নিন</option>
            {BUSINESS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-zinc-300">Facebook পেজ বা ওয়েবসাইটের লিংক
          <input name="page" type="url" inputMode="url" maxLength={300} className={field} placeholder="facebook.com/আপনার-পেজ" />
        </label>
        <label className="text-sm font-medium text-zinc-300">আপনি কী চান
          <select name="goal" className={field} defaultValue="">
            <option value="">বেছে নিন</option>
            {GOALS.map((g) => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-zinc-300">বিজ্ঞাপনের বাজেট
          <select name="budget" className={field} defaultValue="">
            <option value="">বেছে নিন</option>
            {BUDGETS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
      </div>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand">{error}</p>}
      <button type="submit" className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 text-base font-semibold text-white shadow-[0_12px_32px_-10px_rgba(227,6,19,.7)] transition hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <WhatsAppIcon className="h-5 w-5" /> WhatsApp-এ অডিটের অনুরোধ পাঠান <Send className="h-4 w-4" />
      </button>
      <p className="mt-3 text-center text-xs text-zinc-500">আপনার তথ্য আমাদের সাইটে জমা থাকে না। সরাসরি WhatsApp মেসেজ হিসেবে যায়।</p>
    </form>
  );
}
