"use client";

import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminShell } from "@/components/layout/AdminShell";
import { Card, PageHeader, StatusBadge, Table } from "@/components/ui";
import { NavLink } from "@/lib/nav/NavContext";
import { fmt } from "@/lib/metrics";
import {
  MOCK_TODAY, clientById, mockCampaigns, mockClients, mockDailyInsights, mockReportLinks, mockShellAccount, mockSyncRuns,
} from "@/lib/mock/data";

export function OverviewScreen() {
  // Last 30 days per campaign, then summed by date across campaigns.
  const dates = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(MOCK_TODAY + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - (29 - i));
    return d.toISOString().slice(0, 10);
  });
  const perCampaign = mockCampaigns.map((c) => ({
    c,
    rows: mockDailyInsights(c.id).filter((r) => r.date >= dates[0]),
  }));
  const daily = dates.map((date) => ({
    date,
    spend: perCampaign.reduce((a, p) => a + (p.rows.find((r) => r.date === date)?.spendUsd ?? 0), 0),
  }));
  const spend30 = daily.reduce((a, d) => a + d.spend, 0);
  const msgs30 = perCampaign.reduce((a, p) => a + p.rows.reduce((s, r) => s + r.messages, 0), 0);
  const active = mockCampaigns.filter((c) => c.status === "ACTIVE").length;
  const views = mockReportLinks.reduce((a, l) => a + l.viewCount, 0);
  const lastSync = mockSyncRuns[0];

  const kpis = [
    { label: "Ad spend, last 30 days", value: fmt.usd(spend30) },
    { label: "Messages, last 30 days", value: fmt.int(msgs30) },
    { label: "Active campaigns", value: `${active} of ${mockCampaigns.length}` },
    { label: "Report views", value: fmt.int(views) },
  ];

  return (
    <AdminShell active="admin" prototype account={mockShellAccount}>
      <PageHeader title="Overview" subtitle={`${mockClients.length} clients · all figures across your connected ad account`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k, i) => (
          <Card key={k.label} className={i === 0 ? "bg-gradient-to-br from-brand to-brand-600 border-transparent" : ""}>
            <div className={i === 0 ? "text-xs font-medium text-white/80" : "text-xs font-medium text-zinc-400"}>{k.label}</div>
            <div className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">{k.value}</div>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-white">Daily spend, all campaigns</h2>
            <span className="text-xs text-zinc-500">USD</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ left: -12, right: 4, top: 4 }}>
                <defs>
                  <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E30613" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#E30613" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmt.shortDate} tick={{ fill: "#71717a", fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis tickFormatter={(v) => `$${v}`} tick={{ fill: "#71717a", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "#121821", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12 }}
                  labelFormatter={(l) => fmt.shortDate(String(l))}
                  formatter={(v) => [fmt.usd(Number(v)), "Spend"]}
                />
                <Area type="monotone" dataKey="spend" stroke="#E30613" strokeWidth={2} fill="url(#spendFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-white">Sync status</h2>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-emerald-500/10 p-3 text-emerald-300">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <div className="text-sm">
              Last sync {fmt.dateTime(lastSync.finishedAt)}
              <div className="text-xs text-emerald-300/70">{lastSync.campaignsSynced} campaigns updated · runs every 3 hours</div>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm">
            {mockSyncRuns.slice(1, 4).map((r) => (
              <li key={r.id} className="flex items-center justify-between">
                <span className="text-zinc-400">{fmt.dateTime(r.startedAt)}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
          <NavLink to="sync" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            Sync history <ArrowUpRight className="h-4 w-4" />
          </NavLink>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold text-white">Campaigns</h2>
          <NavLink to="campaigns" className="text-sm font-semibold text-brand hover:underline">Manage</NavLink>
        </div>
        <Table head={["Campaign", "Client", "Status", "Spend (30d)", "Messages (30d)"]}>
          {perCampaign.map(({ c, rows }) => (
            <tr key={c.id}>
              <td>
                <div className="font-medium text-white">{c.name}</div>
                <div className="text-xs text-zinc-500">ID {c.metaCampaignId}</div>
              </td>
              <td className="text-zinc-300">{clientById(c.clientId)?.name}</td>
              <td><StatusBadge status={c.status} /></td>
              <td className="font-semibold text-white">{fmt.usd(rows.reduce((a, r) => a + r.spendUsd, 0))}</td>
              <td className="text-zinc-300">{fmt.int(rows.reduce((a, r) => a + r.messages, 0))}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </AdminShell>
  );
}
