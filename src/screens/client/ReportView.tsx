"use client";

import {
  CalendarCheck, CalendarClock, CalendarRange, Clock, Wallet, DollarSign, Eye, Heart, Link2, MessageCircle, MousePointerClick, Percent, RefreshCw, Tag, TrendingUp, Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BrandMessageBand } from "@/components/Brand";
import { ClientShell } from "@/components/layout/ClientShell";
import { cn, StatusBadge } from "@/components/ui";
import { computeTotals, fmt } from "@/lib/metrics";
import type { DailyInsight } from "@/lib/types";

/**
 * The client's campaign report. Pure display: it gets its data as props
 * (from Supabase in the real app, from mock data only in the prototype)
 * and never fetches anything itself.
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
  { key: "today", label: "Today", days: 1 },
  { key: "last_7d", label: "Last 7 days", days: 7 },
  { key: "last_30d", label: "Last 30 days", days: 30 },
  { key: "lifetime", label: "Lifetime", days: 0 },
  { key: "custom", label: "Custom", days: 0 },
];
const SERIES = [
  { key: "spendUsd", label: "Spend", format: fmt.usd },
  { key: "messages", label: "Messages", format: fmt.int },
  { key: "linkClicks", label: "Link clicks", format: fmt.int },
  { key: "impressions", label: "Impressions", format: fmt.int },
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
    campaign.lifetimeBudget ? `${money(campaign.lifetimeBudget, cur)} total` : null,
    campaign.dailyBudget ? `${money(campaign.dailyBudget, cur)} per day` : null,
  ].filter(Boolean);
  const ended = campaign.endTime ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(campaign.endTime)) < today : false;
  const items = [
    { label: "Started", value: campaign.startTime ? dhakaDate(campaign.startTime) : "—", icon: CalendarClock, sub: undefined as string | undefined },
    {
      label: ended ? "Ended" : "Ends",
      value: campaign.endTime ? dhakaDate(campaign.endTime) : "No end date",
      icon: CalendarCheck,
      sub: campaign.endTime ? undefined : "Runs until it is turned off",
    },
    { label: "Budget", value: budgetParts[0] ?? "—", icon: Wallet, sub: budgetParts[1] ?? undefined },
    {
      label: "Total spent so far",
      value: fmt.usd(totalSpend),
      icon: DollarSign,
      sub: campaign.lifetimeBudget ? `${Math.min(100, Math.round((totalSpend / campaign.lifetimeBudget) * 100))}% of budget used` : undefined,
    },
  ];
  return (
    <div className="mt-6 rounded-2xl border border-white/[.07] bg-ink-800 p-5">
      <h2 className="mb-4 font-semibold">Campaign details</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map(({ label, value, icon: Icon, sub }) => (
          <div key={label}>
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-400"><Icon className="h-4 w-4 text-brand" /> {label}</div>
            <div className="mt-1.5 text-lg font-bold tracking-tight text-white">{value}</div>
            {sub && <div className="text-xs text-zinc-500">{sub}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function ReportView({ data, banner = false }: { data: ReportData; banner?: boolean }) {
  const { campaign, daily, today } = data;
  const [period, setPeriod] = useState<PeriodKey>("last_30d");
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
  const chartRows = period === "today" ? daily.filter((r) => r.date >= addDays(today, -13) && r.date <= today) : rows;

  // Reach can't be added up across days, so only Meta's own per-period
  // numbers are shown. A custom range has no such number.
  const reach: number | null =
    period === "custom" ? null
    : period === "lifetime" ? (data.periodReach.lifetime ?? (campaign.lifetimeReach || null))
    : (data.periodReach[period] ?? null);
  const t = computeTotals(rows, reach ?? 0);
  const totalSpend = useMemo(() => daily.reduce((a, r) => a + r.spendUsd, 0), [daily]);

  const updated = campaign.lastSyncedAt ? `Updated ${fmt.dateTime(campaign.lastSyncedAt)}` : "Not synced yet";
  const hero = [
    { label: "Total ad spend (USD)", value: fmt.usd(t.spendUsd), icon: DollarSign, sub: undefined as string | undefined },
    { label: "Messages", value: fmt.int(t.messages), icon: MessageCircle, sub: t.messages ? `${fmt.usd(t.spendUsd / t.messages)} per message` : undefined },
  ];
  const kpis = [
    { label: "Reach", value: reach === null ? "—" : fmt.int(reach), icon: Users },
    { label: "Impressions", value: fmt.int(t.impressions), icon: Eye },
    { label: "Engagement", value: fmt.int(t.engagement), icon: Heart },
    { label: "Clicks (all)", value: fmt.int(t.clicks), icon: MousePointerClick },
    { label: "Link clicks", value: fmt.int(t.linkClicks), icon: Link2 },
    { label: "CTR", value: fmt.pct(t.ctr), icon: Percent },
    { label: "CPC", value: fmt.usd(t.cpc), icon: Tag },
    { label: "CPM", value: fmt.usd(t.cpm), icon: TrendingUp },
  ];

  return (
    <ClientShell
      banner={banner}
      right={<span className="hidden items-center gap-1.5 text-xs text-zinc-400 sm:inline-flex"><Clock className="h-3.5 w-3.5" /> {updated}</span>}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand">{data.clientName}</p>
          <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight sm:text-[36px]">{campaign.name || "Your campaign"}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-zinc-400">
            <StatusBadge status={campaign.status} />
            <span className="font-mono text-xs">ID {campaign.metaCampaignId}</span>
            <span className="inline-flex items-center gap-1.5 sm:hidden"><Clock className="h-3.5 w-3.5" /> {updated}</span>
          </div>
        </div>
        {daily.length > 0 && (
          <div className="flex max-w-full self-start overflow-x-auto rounded-lg bg-ink-800 p-1 ring-1 ring-white/[.07] lg:self-auto" role="group" aria-label="Report period">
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

      <CampaignDetails campaign={campaign} totalSpend={totalSpend} today={today} />

      {daily.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/[.07] bg-ink-800 px-6 py-14 text-center">
          <RefreshCw className="mx-auto h-9 w-9 text-brand" />
          <h2 className="mt-4 text-xl font-bold">Your results are on the way</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Next Digital hasn&apos;t synced data from Meta for this campaign yet. Once it does, your spend, messages,
            reach and daily results will appear here automatically. Please check back later.
          </p>
        </div>
      ) : (
        <>
          {period === "custom" && (
            <div className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-white/[.07] bg-ink-800 p-4">
              <CalendarRange className="mb-2.5 h-5 w-5 text-zinc-400" />
              <label className="text-xs text-zinc-400">From
                <input type="date" value={from} min={firstDate} max={today} onChange={(e) => e.target.value && setFrom(e.target.value)} className="mt-1 block h-10 rounded-lg border border-white/10 bg-ink-900 px-3 text-sm text-white [color-scheme:dark]" />
              </label>
              <label className="text-xs text-zinc-400">To
                <input type="date" value={to} min={firstDate} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} className="mt-1 block h-10 rounded-lg border border-white/10 bg-ink-900 px-3 text-sm text-white [color-scheme:dark]" />
              </label>
              <p className="mb-2.5 text-xs text-zinc-500">Reach is shown only for the fixed periods, because Meta counts each person once per period.</p>
            </div>
          )}

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {hero.map(({ label, value, icon: Icon, sub }) => (
              <div key={label} className="rounded-2xl bg-gradient-to-br from-brand to-brand-600 p-5 sm:p-6">
                <div className="flex items-center gap-2 text-sm font-medium text-white/85"><Icon className="h-4 w-4" /> {label}</div>
                <div className="mt-2 text-[32px] font-extrabold tracking-tight text-white sm:text-[44px]">{value}</div>
                {sub && <div className="mt-1 text-sm text-white/80">{sub}</div>}
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {kpis.map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-2xl border border-white/[.07] bg-ink-800 p-4 sm:p-5">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-400"><Icon className="h-4 w-4" /> {label}</div>
                <div className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">{value}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-white/[.07] bg-ink-800 p-5">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">Daily performance</h2>
                <p className="text-xs text-zinc-500">
                  {period === "today" ? "Last 14 days" : `${fmt.date(range.from)} – ${fmt.date(range.to)}`}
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
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-72">
              {chartRows.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-zinc-500">No results in this period.</div>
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
                      formatter={(v) => [series.format(Number(v)), series.label]}
                    />
                    <Bar dataKey={series.key} fill="#E30613" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/[.07] bg-ink-800 p-5">
            <h2 className="mb-3 font-semibold">Day by day</h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-zinc-500">No results in this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-right text-sm">
                  <thead>
                    <tr className="border-b border-white/[.07] text-xs text-zinc-500">
                      {["Date", "Spend", "Messages", "Impressions", "Clicks", "Engagement"].map((h) => (
                        <th key={h} className="px-3 py-2.5 font-medium first:pl-0 first:text-left last:pr-0">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[.05] [&_td]:px-3 [&_td]:py-2.5 [&_td:first-child]:pl-0 [&_td:first-child]:text-left [&_td:last-child]:pr-0">
                    {[...rows].reverse().map((r) => (
                      <tr key={r.date} className="text-zinc-300">
                        <td className="text-white">{fmt.shortDate(r.date)}</td>
                        <td>{fmt.usd(r.spendUsd)}</td>
                        <td>{fmt.int(r.messages)}</td>
                        <td>{fmt.int(r.impressions)}</td>
                        <td>{fmt.int(r.clicks)}</td>
                        <td>{fmt.int(r.engagement)}</td>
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
        <BrandMessageBand context={campaign.name ? `my campaign "${campaign.name}"` : "my campaign"} />
      </div>
    </ClientShell>
  );
}
