"use client";

import { ArrowUpRight, Info } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminShell } from "@/components/layout/AdminShell";
import { Card, PageHeader, StatusBadge, Table } from "@/components/ui";
import type { OverviewData } from "@/lib/data/admin";
import { fmt } from "@/lib/metrics";
import { NavLink } from "@/lib/nav/NavContext";

export function LiveOverviewScreen({ data, adminEmail }: { data: OverviewData; adminEmail: string }) {
  const kpis = [
    { label: "বিজ্ঞাপন খরচ, গত ৩০ দিন", value: data.hasInsights ? fmt.usd(data.spend30) : "—" },
    { label: "মেসেজ, গত ৩০ দিন", value: data.hasInsights ? fmt.int(data.messages30) : "—" },
    { label: "ক্যাম্পেইন", value: fmt.int(data.campaignCount) },
    { label: "চালু রিপোর্ট লিংক", value: fmt.int(data.activeLinkCount) },
  ];

  return (
    <AdminShell active="admin" adminEmail={adminEmail}>
      <PageHeader title="ড্যাশবোর্ড" subtitle={`${data.clientCount} জন ক্লায়েন্ট · মোট ${data.totalViews} বার রিপোর্ট দেখা হয়েছে`} />

      {!data.hasInsights && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-white/[.07] bg-ink-800 p-4 text-sm text-zinc-400">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
          <p>
            এখনো কোনো ক্যাম্পেইনের ফলাফল নেই। Meta সংযোগ আর সিঙ্ক চালু হলে খরচ, মেসেজ আর চার্ট নিজে থেকেই
            দেখা যাবে। ততক্ষণ এখানে কোনো অনুমান বা বানানো সংখ্যা দেখানো হবে না।
          </p>
        </div>
      )}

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
            <h2 className="font-semibold text-white">প্রতিদিনের খরচ, সব ক্যাম্পেইন</h2>
            <span className="text-xs text-zinc-500">USD</span>
          </div>
          <div className="h-64">
            {data.hasInsights ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.daily} margin={{ left: -12, right: 4, top: 4 }}>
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
                    formatter={(v) => [fmt.usd(Number(v)), "খরচ"]}
                  />
                  <Area type="monotone" dataKey="spend" stroke="#E30613" strokeWidth={2} fill="url(#spendFill)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-zinc-500">
                প্রথম সিঙ্কের অপেক্ষায়
              </div>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-white">সিঙ্কের অবস্থা</h2>
          {data.lastSync ? (
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">{fmt.dateTime(data.lastSync.startedAt)}</span>
                <StatusBadge status={data.lastSync.status} />
              </div>
              <div className="text-xs text-zinc-500">{data.lastSync.campaignsSynced}টি ক্যাম্পেইন আপডেট হয়েছে</div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-400">এখনো কোনো সিঙ্ক হয়নি। Meta সংযোগ করার পর শুরু হবে।</p>
          )}
          <NavLink to="sync" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            সিঙ্কের ইতিহাস <ArrowUpRight className="h-4 w-4" />
          </NavLink>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold text-white">ক্যাম্পেইন</h2>
          <NavLink to="campaigns" className="text-sm font-semibold text-brand hover:underline">সব দেখুন</NavLink>
        </div>
        {data.perCampaign.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">এখনো কোনো ক্যাম্পেইন নেই।</p>
        ) : (
          <Table head={["ক্যাম্পেইন", "ক্লায়েন্ট", "অবস্থা", "খরচ (৩০ দিন)", "মেসেজ (৩০ দিন)"]}>
            {data.perCampaign.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="font-medium text-white">{c.name || "নাম Meta থেকে আসবে"}</div>
                  <div className="text-xs text-zinc-500">আইডি {c.metaCampaignId}</div>
                </td>
                <td className="text-zinc-300">{c.clientName}</td>
                <td>{c.status === "UNKNOWN" ? <span className="text-xs text-zinc-500">এখনো সিঙ্ক হয়নি</span> : <StatusBadge status={c.status} />}</td>
                <td className="font-semibold text-white">{data.hasInsights ? fmt.usd(c.spend) : "—"}</td>
                <td className="text-zinc-300">{data.hasInsights ? fmt.int(c.messages) : "—"}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </AdminShell>
  );
}
