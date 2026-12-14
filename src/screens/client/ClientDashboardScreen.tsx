"use client";

import {
  Clock, DollarSign, Eye, Heart, Link2, Lock, MessageCircle, MousePointerClick, Percent, Tag, TrendingUp, Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ClientShell } from "@/components/layout/ClientShell";
import { cn, StatusBadge } from "@/components/ui";
import { computeTotals, fmt } from "@/lib/metrics";
import { NavLink } from "@/lib/nav/NavContext";
import { campaignById, clientById, mockDailyInsights } from "@/lib/mock/data";
import { useProtoSession } from "@/lib/prototypeSession";

const PERIODS = [
  { key: "daily", label: "Today", days: 1 },
  { key: "weekly", label: "Last 7 days", days: 7 },
  { key: "monthly", label: "Last 30 days", days: 30 },
  { key: "lifetime", label: "Lifetime", days: 0 },
] as const;
type Period = (typeof PERIODS)[number];
const SERIES = [
  { key: "spendUsd", label: "Spend", format: fmt.usd },
  { key: "messages", label: "Messages", format: fmt.int },
  { key: "linkClicks", label: "Link clicks", format: fmt.int },
  { key: "impressions", label: "Impressions", format: fmt.int },
] as const;

export function ClientDashboardScreen({ token }: { token?: string }) {
  const session = useProtoSession();
  const [period, setPeriod] = useState<Period>(PERIODS[2]);
  const [series, setSeries] = useState<(typeof SERIES)[number]>(SERIES[0]);

  const campaign = session?.verifiedCampaignId ? campaignById(session.verifiedCampaignId) : undefined;
  const all = useMemo(() => (campaign ? mockDailyInsights(campaign.id) : []), [campaign]);
  const rows = period.days ? all.slice(-period.days) : all;
  // "Today" is one bar, so the chart shows the last 14 days for context.
  const chartRows = period.days === 1 ? all.slice(-14) : rows;

  if (session === undefined) return <ClientShell><div className="h-96" /></ClientShell>;

  if (!campaign || (token && session?.token !== token)) {
    return (
      <ClientShell>
        <div className="mx-auto max-w-md py-16 text-center">
          <Lock className="mx-auto h-10 w-10 text-brand" />
          <h1 className="mt-4 text-2xl font-bold">Enter your campaign ID first</h1>
          <p className="mt-2 text-zinc-400">For your security, this report opens only after you confirm your campaign ID.</p>
          <NavLink to="client-access" token={token} className="mt-6 inline-flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-semibold text-white">
            Go to access page
          </NavLink>
        </div>
      </ClientShell>
    );
  }

  const client = clientById(campaign.clientId);
  // Prototype approximation. Production stores Meta's de-duplicated reach for
  // each period (today, last_7d, last_30d, lifetime) during sync.
  const reach = period.days
    ? Math.min(campaign.lifetimeReach, Math.round(rows.reduce((a, r) => a + r.reach, 0) * 0.55))
    : campaign.lifetimeReach;
  const t = computeTotals(rows, reach);
  const hero = [
    { label: "Total ad spend (USD)", value: fmt.usd(t.spendUsd), icon: DollarSign },
    {
      label: "Messages",
      value: fmt.int(t.messages),
      icon: MessageCircle,
      sub: t.messages ? `${fmt.usd(t.spendUsd / t.messages)} per message` : undefined,
    },
  ];
  const kpis = [
    { label: "Reach", value: fmt.int(t.reach), icon: Users },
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
      right={
        <span className="hidden items-center gap-1.5 text-xs text-zinc-400 sm:inline-flex">
          <Clock className="h-3.5 w-3.5" /> Updated {fmt.dateTime(campaign.lastSyncedAt)}
        </span>
      }
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand">{client?.name}</p>
          <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight sm:text-[36px]">{campaign.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-zinc-400">
            <StatusBadge status={campaign.status} />
            <span className="font-mono text-xs">ID {campaign.metaCampaignId}</span>
            <span className="inline-flex items-center gap-1.5 sm:hidden"><Clock className="h-3.5 w-3.5" /> Updated {fmt.dateTime(campaign.lastSyncedAt)}</span>
          </div>
        </div>
        <div className="flex max-w-full self-start overflow-x-auto rounded-lg bg-ink-800 p-1 ring-1 ring-white/[.07] lg:self-auto" role="group" aria-label="Report period">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p)}
              aria-pressed={period.key === p.key}
              className={cn("h-9 shrink-0 whitespace-nowrap rounded-md px-3 text-sm font-semibold transition sm:px-4", period.key === p.key ? "bg-brand text-white" : "text-zinc-400 hover:text-white")}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {hero.map(({ label, value, icon: Icon, ...h }) => (
          <div key={label} className="rounded-2xl bg-gradient-to-br from-brand to-brand-600 p-5 sm:p-6">
            <div className="flex items-center gap-2 text-sm font-medium text-white/85"><Icon className="h-4 w-4" /> {label}</div>
            <div className="mt-2 text-[32px] font-extrabold tracking-tight text-white sm:text-[44px]">{value}</div>
            {"sub" in h && h.sub && <div className="mt-1 text-sm text-white/80">{h.sub}</div>}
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
            <p className="text-xs text-zinc-500">{period.days === 1 ? "Last 14 days" : period.label}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SERIES.map((s) => (
              <button
                key={s.key}
                onClick={() => setSeries(s)}
                className={cn(
                  "h-8 rounded-full px-3 text-xs font-semibold ring-1 transition",
                  series.key === s.key ? "bg-white text-ink-900 ring-white" : "text-zinc-400 ring-white/10 hover:text-white",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-72">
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
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-white/[.07] bg-ink-800 p-5">
        <h2 className="mb-3 font-semibold">Day by day</h2>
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
      </div>
    </ClientShell>
  );
}
