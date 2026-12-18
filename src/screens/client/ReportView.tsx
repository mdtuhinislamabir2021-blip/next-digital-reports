"use client";

import {
  CalendarCheck, CalendarClock, CalendarRange, Clock, ShoppingBag, Wallet, Banknote, DollarSign, Eye, Heart, Link2, MessageCircle, MousePointerClick, Percent, RefreshCw, Tag, TrendingUp, Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BrandMessageBand } from "@/components/Brand";
import { ClientShell } from "@/components/layout/ClientShell";
import { InstallAppButton } from "@/components/InstallAppButton";
import { LiveRefresh } from "@/components/report/LiveRefresh";
import { cn, StatusBadge } from "@/components/ui";
import { campaignResultIndicator, computeTotals, dayResults, fmt, resultLabel } from "@/lib/metrics";
import type { DailyInsight } from "@/lib/types";

/**
 * The client's campaign report. It gets its data as props (from Supabase in
 * the real app, from mock data only in the prototype). With liveToken it
 * also keeps itself live via <LiveRefresh>, which asks the server to pull
 * fresh numbers from Meta.
 */
export interface ReportData {
  clientName: string;
  campaign: {
    name: string;
    metaCampaignId: string;
    status: string;
    lastSyncedAt: string | null;
    lifetimeReach: number;
    /** From Ads Manager. Missing until the next sync after this was added. */
    startTime?: string | null;
    endTime?: string | null;
    lifetimeBudget?: number | null;
    dailyBudget?: number | null;
    currency?: string;
  };
  /** One row per day, oldest first. */
  daily: DailyInsight[];
  /** De-duplicated reach per period, straight from Meta (not summed). */
  periodReach: Partial<Record<"today" | "last_7d" | "last_30d" | "lifetime", number>>;
  /** "Today" in the report's time zone, YYYY-MM-DD. */
  today: string;
}

type PeriodKey = "today" | "last_7d" | "last_30d" | "lifetime" | "custom";
const PERIODS: { key: PeriodKey; label: string; days: number }[] = [
  { key: "lifetime", label: "শুরু থেকে এখন পর্যন্ত", days: 0 },
  { key: "today", label: "আজ", days: 1 },
  { key: "last_7d", label: "গত ৭ দিন", days: 7 },
  { key: "last_30d", label: "গত ৩০ দিন", days: 30 },
  { key: "custom", label: "তারিখ বেছে নিন", days: 0 },
];
const SERIES = [
  { key: "spendUsd", label: "খরচ", format: fmt.usd },
  { key: "results", label: "রেজাল্ট", format: fmt.int },
  { key: "linkClicks", label: "লিংক ক্লিক", format: fmt.int },
  { key: "impressions", label: "ইম্প্রেশন", format: fmt.int },
] as const;

const dhakaDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", month: "short", day: "numeric", year: "numeric" });

function money(n: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n);
  } catch {
    return fmt.usd(n);
  }
}

/** Start, end, budget and total spent: the campaign at a glance. */
function CampaignDetails({ campaign, totalSpend, today }: { campaign: ReportData["campaign"]; totalSpend: number; today: string }) {
  const cur = campaign.currency || "USD";
  const budgetParts = [
    campaign.lifetimeBudget ? `মোট ${money(campaign.lifetimeBudget, cur)}` : null,
    campaign.dailyBudget ? `প্রতিদিন ${money(campaign.dailyBudget, cur)}` : null,
  ].filter(Boolean);
  const dhakaDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));
  const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
  const startDay = campaign.startTime ? dhakaDay(campaign.startTime) : null;
  const endDay = campaign.endTime ? dhakaDay(campaign.endTime) : null;
  const ended = endDay ? endDay < today : false;
  const started = startDay ? startDay <= today : false;
  // "Day 5 of 10" style line, like the schedule in Ads Manager.
  const totalDays = startDay && endDay ? dayDiff(startDay, endDay) + 1 : null;
  const daysRun = startDay && started ? Math.min(dayDiff(startDay, ended && endDay ? endDay : today) + 1, totalDays ?? Infinity) : 0;
  const daysLeft = endDay && !ended ? dayDiff(today, endDay) : null;
  const schedule = !startDay ? null
    : !started ? `${dayDiff(today, startDay)} দিন পরে শুরু হবে`
    : ended ? `মোট ${daysRun} দিন চলেছে`
    : daysLeft !== null ? `${daysRun} দিন ধরে চলছে · আর ${daysLeft === 0 ? "আজই শেষ দিন" : `${daysLeft} দিন বাকি`}`
    : `${daysRun} দিন ধরে চলছে`;
  const used = campaign.lifetimeBudget ? Math.min(100, Math.round((totalSpend / campaign.lifetimeBudget) * 100)) : null;
  const items = [
    { label: "শুরু হয়েছে", value: campaign.startTime ? dhakaDate(campaign.startTime) : "—", icon: CalendarClock, sub: undefined as string | undefined },
    {
      label: ended ? "শেষ হয়েছে" : "শেষ হবে",
      value: campaign.endTime ? dhakaDate(campaign.endTime) : "শেষের তারিখ নেই",
      icon: CalendarCheck,
      sub: campaign.endTime ? undefined : "বন্ধ না করা পর্যন্ত চলবে",
    },
    { label: "বাজেট", value: budgetParts[0] ?? "—", icon: Wallet, sub: budgetParts[1] ?? undefined },
    {
      label: "এখন পর্যন্ত মোট খরচ",
      value: fmt.usd(totalSpend),
      icon: DollarSign,
      sub: used !== null ? `বাজেটের ${used}% খরচ হয়েছে` : undefined,
    },
  ];
  return (
    <div className="mt-6 rounded-2xl border border-white/[.07] bg-ink-800 p-5">
      <h2 className="mb-4 font-semibold">ক্যাম্পেইনের বিস্তারিত</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map(({ label, value, icon: Icon, sub }) => (
          <div key={label}>
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-400"><Icon className="h-4 w-4 text-brand" /> {label}</div>
            <div className="mt-1.5 text-lg font-bold tracking-tight text-white">{value}</div>
            {sub && <div className="text-xs text-zinc-500">{sub}</div>}
          </div>
        ))}
      </div>
      {(schedule || used !== null) && (
        <div className="mt-5 space-y-3 border-t border-white/[.07] pt-4">
          {schedule && <p className="text-sm text-zinc-300">{schedule}</p>}
          {used !== null && (
            <div>
              <div className="mb-1.5 flex justify-between text-xs text-zinc-400">
                <span>বাজেট খরচ</span>
                <span>{fmt.usd(totalSpend)} / {money(campaign.lifetimeBudget!, cur)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/[.07]" role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={100} aria-label="বাজেট খরচ">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand" style={{ width: `${used}%` }} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function ReportView({ data, banner = false, liveToken }: { data: ReportData; banner?: boolean; liveToken?: string }) {
  const { campaign, daily, today } = data;
  const [period, setPeriod] = useState<PeriodKey>("lifetime");
  const [series, setSeries] = useState<(typeof SERIES)[number]>(SERIES[0]);
  const firstDate = daily[0]?.date ?? today;
  const [from, setFrom] = useState(addDays(today, -13) < firstDate ? firstDate : addDays(today, -13));
  const [to, setTo] = useState(today);

  const range = useMemo(() => {
    const p = PERIODS.find((x) => x.key === period)!;
    if (period === "custom") return from <= to ? { from, to } : { from: to, to: from };
    if (!p.days) return { from: firstDate, to: today };
    return { from: addDays(today, -(p.days - 1)), to: today };
  }, [period, from, to, firstDate, today]);

  const rows = useMemo(() => daily.filter((r) => r.date >= range.from && r.date <= range.to), [daily, range]);
  // "Today" is one bar, so the chart shows the last 14 days for context.
  const chartRows = (period === "today" ? daily.filter((r) => r.date >= addDays(today, -13) && r.date <= today) : rows)
    .map((r) => ({ ...r, results: dayResults(r) }));
  // What Ads Manager counts as a "result" for this campaign (messages, purchases, ...).
  const result = resultLabel(campaignResultIndicator(daily));
  const isMessages = result.unit === "মেসেজ";
  const seriesLabel = (s: (typeof SERIES)[number]) => (s.key === "results" ? result.label : s.label);

  // Reach can't be added up across days, so only Meta's own per-period
  // numbers are shown. A custom range has no such number.
  const reach: number | null =
    period === "custom" ? null
    : period === "lifetime" ? (data.periodReach.lifetime ?? (campaign.lifetimeReach || null))
    : (data.periodReach[period] ?? null);
  const t = computeTotals(rows, reach ?? 0);
  const periodText = period === "lifetime" ? "শুরু থেকে এখন পর্যন্ত"
    : period === "today" ? "আজ"
    : period === "custom" ? `${fmt.date(range.from)} থেকে ${fmt.date(range.to)} পর্যন্ত`
    : PERIODS.find((p) => p.key === period)!.label + "ে";
  const totalSpend = useMemo(() => daily.reduce((a, r) => a + r.spendUsd, 0), [daily]);

  const updated = campaign.lastSyncedAt ? `আপডেট: ${fmt.dateTime(campaign.lastSyncedAt)}` : "এখনো আপডেট হয়নি";
  const hero = [
    { label: "মোট বিজ্ঞাপন খরচ (USD)", value: fmt.usd(t.spendUsd), icon: DollarSign, sub: undefined as string | undefined },
    { label: `রেজাল্ট: ${result.label}`, value: fmt.int(t.results), icon: isMessages ? MessageCircle : result.unit === "পারচেজ" ? ShoppingBag : TrendingUp, sub: undefined },
    {
      // Ads Manager's "Cost per result": spend ÷ results.
      label: `প্রতি ${result.unit}-এর খরচ (Cost per result)`,
      value: t.results ? fmt.usd(t.spendUsd / t.results) : "—",
      icon: Tag,
      sub: !t.results ? `এই সময়ে এখনো কোনো ${result.unit} আসেনি`
        : t.spendUsd / t.results < 1 ? `প্রতিটি ${result.unit} প্রায় ${Math.round((t.spendUsd / t.results) * 100)} সেন্টে`
        : `খরচ ÷ ${result.unit}-এর সংখ্যা`,
    },
  ];
  const currency = campaign.currency || "USD";
  const extra = [
    ...(t.purchases > 0 || result.unit === "পারচেজ"
      ? [
          { label: "পারচেজ", value: fmt.int(t.purchases), icon: ShoppingBag, hint: "ওয়েবসাইট বা শপে কতগুলো কেনাকাটা হয়েছে" },
          { label: "পারচেজ ভ্যালু", value: money(t.purchaseValue, currency), icon: Banknote, hint: "কেনাকাটার মোট দাম (Meta-র হিসাবে)" },
          { label: "ROAS", value: t.spendUsd && t.purchaseValue ? `${(t.purchaseValue / t.spendUsd).toFixed(2)}x` : "—", icon: TrendingUp, hint: "প্রতি ১ ডলার খরচে কত টাকার বিক্রি" },
        ]
      : []),
    ...(!isMessages && t.messages > 0 ? [{ label: "মেসেজ", value: fmt.int(t.messages), icon: MessageCircle, hint: "নতুন মেসেজ কথোপকথন" }] : []),
  ];
  const kpis = [
    ...extra,
    { label: "রিচ", value: reach === null ? "—" : fmt.int(reach), icon: Users, hint: "কতজন মানুষ বিজ্ঞাপন দেখেছে" },
    { label: "ইম্প্রেশন", value: fmt.int(t.impressions), icon: Eye, hint: "মোট কতবার বিজ্ঞাপন দেখানো হয়েছে" },
    { label: "এনগেজমেন্ট", value: fmt.int(t.engagement), icon: Heart, hint: "লাইক, কমেন্ট, শেয়ার, ক্লিক" },
    { label: "সব ক্লিক", value: fmt.int(t.clicks), icon: MousePointerClick, hint: "বিজ্ঞাপনে যেকোনো ক্লিক" },
    { label: "লিংক ক্লিক", value: fmt.int(t.linkClicks), icon: Link2, hint: "লিংক বা বাটনে ক্লিক" },
    { label: "CTR", value: fmt.pct(t.ctr), icon: Percent, hint: "যারা দেখেছে তাদের কত % ক্লিক করেছে" },
    { label: "CPC", value: fmt.usd(t.cpc), icon: Tag, hint: "প্রতি ক্লিকের খরচ" },
    { label: "CPM", value: fmt.usd(t.cpm), icon: TrendingUp, hint: "প্রতি ১০০০ বার দেখানোর খরচ" },
  ];

  return (
    <ClientShell
      banner={banner}
      footerContacts={false}
      right={liveToken ? undefined : <span className="hidden items-center gap-1.5 text-xs text-zinc-400 sm:inline-flex"><Clock className="h-3.5 w-3.5" /> {updated}</span>}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand">{data.clientName}</p>
          <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight sm:text-[36px]">{campaign.name || "আপনার ক্যাম্পেইন"}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-zinc-400">
            <StatusBadge status={campaign.status} />
            <span className="font-mono text-xs">আইডি {campaign.metaCampaignId}</span>
            {liveToken
              ? <LiveRefresh token={liveToken} lastSyncedAt={campaign.lastSyncedAt} />
              : <span className="inline-flex items-center gap-1.5 sm:hidden"><Clock className="h-3.5 w-3.5" /> {updated}</span>}
          </div>
        </div>
        {daily.length > 0 && (
          <div className="flex flex-wrap gap-1 self-start rounded-lg bg-ink-800 p-1 ring-1 ring-white/[.07] lg:self-auto" role="group" aria-label="রিপোর্টের সময়কাল">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                aria-pressed={period === p.key}
                className={cn("h-9 shrink-0 whitespace-nowrap rounded-md px-3 text-sm font-semibold transition sm:px-4", period === p.key ? "bg-brand text-white" : "text-zinc-400 hover:text-white")}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <InstallAppButton variant="card" className="mt-6" />

      <CampaignDetails campaign={campaign} totalSpend={totalSpend} today={today} />

      {daily.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/[.07] bg-ink-800 px-6 py-14 text-center">
          <RefreshCw className="mx-auto h-9 w-9 text-brand" />
          <h2 className="mt-4 text-xl font-bold">আপনার ফলাফল শিগগিরই আসছে</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            এই ক্যাম্পেইনের তথ্য এখনো Meta থেকে আসেনি। তথ্য আসার পর আপনার খরচ, মেসেজ, রিচ আর
            প্রতিদিনের ফলাফল এখানে নিজে থেকেই দেখা যাবে। একটু পরে আবার দেখুন।
          </p>
        </div>
      ) : (
        <>
          {period === "custom" && (
            <div className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-white/[.07] bg-ink-800 p-4">
              <CalendarRange className="mb-2.5 h-5 w-5 text-zinc-400" />
              <label className="text-xs text-zinc-400">শুরু
                <input type="date" value={from} min={firstDate} max={today} onChange={(e) => e.target.value && setFrom(e.target.value)} className="mt-1 block h-10 rounded-lg border border-white/10 bg-ink-900 px-3 text-sm text-white [color-scheme:dark]" />
              </label>
              <label className="text-xs text-zinc-400">শেষ
                <input type="date" value={to} min={firstDate} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} className="mt-1 block h-10 rounded-lg border border-white/10 bg-ink-900 px-3 text-sm text-white [color-scheme:dark]" />
              </label>
              <p className="mb-2.5 text-xs text-zinc-500">রিচ শুধু উপরের নির্দিষ্ট সময়গুলোর জন্য দেখানো হয়, কারণ Meta প্রতিটি সময়ে একজন মানুষকে একবারই গোনে।</p>
            </div>
          )}

          <p className="mt-8 rounded-xl border border-brand/20 bg-brand/[.06] px-4 py-3 text-sm leading-relaxed text-zinc-200">
            <span className="font-semibold text-white">{periodText}</span>{" "}
            {t.spendUsd > 0 || t.results > 0
              ? <>{fmt.usd(t.spendUsd)} খরচে <b className="text-white">{fmt.int(t.results)}টি {result.unit}</b> এসেছে{t.results ? <>, প্রতিটি {result.unit}-এর খরচ <b className="text-white">{fmt.usd(t.spendUsd / t.results)}</b></> : null}।</>
              : <>এখনো কোনো খরচ বা {result.unit} হয়নি।</>}
            {period === "today" && <span className="text-zinc-400"> আজকের সংখ্যা প্রতি ঘণ্টায় আপডেট হয়।</span>}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {hero.map(({ label, value, icon: Icon, sub }) => (
              <div key={label} className="rounded-2xl bg-gradient-to-br from-brand to-brand-600 p-5 sm:p-6">
                <div className="flex items-center gap-2 text-sm font-medium text-white/85"><Icon className="h-4 w-4" /> {label}</div>
                <div className="mt-2 text-[32px] font-extrabold tracking-tight text-white sm:text-[34px] lg:text-[44px]">{value}</div>
                {sub && <div className="mt-1 text-sm text-white/80">{sub}</div>}
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {kpis.map(({ label, value, icon: Icon, hint }) => (
              <div key={label} className="rounded-2xl border border-white/[.07] bg-ink-800 p-4 sm:p-5">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-400"><Icon className="h-4 w-4" /> {label}</div>
                <div className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">{value}</div>
                <div className="mt-1 text-[11px] leading-snug text-zinc-500">{hint}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-white/[.07] bg-ink-800 p-5">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">প্রতিদিনের ফলাফল</h2>
                <p className="text-xs text-zinc-500">
                  {period === "today" ? "গত ১৪ দিন" : `${fmt.date(range.from)} – ${fmt.date(range.to)}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SERIES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setSeries(s)}
                    className={cn("h-8 rounded-full px-3 text-xs font-semibold ring-1 transition", series.key === s.key ? "bg-brand text-white ring-brand" : "text-zinc-400 ring-white/10 hover:text-white")}
                  >
                    {seriesLabel(s)}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-72">
              {chartRows.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-zinc-500">এই সময়ে কোনো ফলাফল নেই।</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartRows} margin={{ left: -8, right: 4 }}>
                    <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={fmt.shortDate} tick={{ fill: "#71717a", fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={18} />
                    <YAxis tickFormatter={(v) => (series.key === "spendUsd" ? `$${v}` : fmt.compact(v))} tick={{ fill: "#71717a", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,.04)" }}
                      contentStyle={{ background: "#121821", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12 }}
                      labelFormatter={(l) => fmt.date(String(l))}
                      formatter={(v) => [series.format(Number(v)), seriesLabel(series)]}
                    />
                    <Bar dataKey={series.key} fill="#E30613" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/[.07] bg-ink-800 p-5">
            <h2 className="mb-3 font-semibold">দিন অনুযায়ী হিসাব</h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-500">এই সময়ে কোনো ফলাফল নেই।</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right sm:min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-white/[.07] text-xs text-zinc-500">
                      {["তারিখ", "খরচ", result.label, `প্রতি ${result.unit}`, "রিচ", "ইম্প্রেশন", "এনগেজমেন্ট"].map((h, i) => (
                        <th key={h} className={cn("px-3 py-2.5 font-medium first:pl-0 first:text-left last:pr-0", i > 3 && "hidden sm:table-cell")}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[.05] [&_td]:px-3 [&_td]:py-2.5 [&_td:first-child]:pl-0 [&_td:first-child]:text-left [&_td:last-child]:pr-0">
                    {[...rows].reverse().map((r) => (
                      <tr key={r.date} className="text-zinc-300">
                        <td className="text-white">{fmt.shortDate(r.date)}</td>
                        <td>{fmt.usd(r.spendUsd)}</td>
                        <td>{fmt.int(dayResults(r))}</td>
                        <td>{dayResults(r) ? fmt.usd(r.spendUsd / dayResults(r)) : "—"}</td>
                        <td className="hidden sm:table-cell">{fmt.int(r.reach)}</td>
                        <td className="hidden sm:table-cell">{fmt.int(r.impressions)}</td>
                        <td className="hidden sm:table-cell">{fmt.int(r.engagement)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
      <div className="mt-8">
        <BrandMessageBand context={campaign.name ? `আমার ক্যাম্পেইন "${campaign.name}"` : "আমার ক্যাম্পেইন"} />
      </div>
    </ClientShell>
  );
}
