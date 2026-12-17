"use client";

import { Pencil, Plus, Search } from "lucide-react";
import { useState, useTransition } from "react";
import { saveClient } from "@/lib/actions/admin";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, Field, inputCls, Modal, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
import type { ClientRow } from "@/lib/data/admin";
import { fmt } from "@/lib/metrics";

export function LiveClientsScreen({ clients, adminEmail }: { clients: ClientRow[]; adminEmail: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { toast, show } = useToast();
  const close = () => { setOpen(false); setEditing(null); setError(null); };
  const list = clients.filter((c) => (c.name + c.company + (c.contactEmail ?? "")).toLowerCase().includes(q.toLowerCase()));

  return (
    <AdminShell active="clients" adminEmail={adminEmail}>
      <PageHeader
        title="ক্লায়েন্ট"
        subtitle="প্রতিটি ক্লায়েন্টের একাধিক ক্যাম্পেইন আর রিপোর্ট লিংক থাকতে পারে।"
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> নতুন ক্লায়েন্ট</Button>}
      />
      <Card>
        {clients.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-zinc-300">এখনো কোনো ক্লায়েন্ট নেই।</p>
            <p className="mt-1 text-sm text-zinc-500">প্রথমে ক্লায়েন্ট যোগ করুন, তারপর তার Facebook ক্যাম্পেইন আইডি যুক্ত করুন।</p>
            <Button className="mt-5" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> নতুন ক্লায়েন্ট</Button>
          </div>
        ) : (
          <>
            <div className="relative mb-2 max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input className={inputCls + " pl-9"} placeholder="ক্লায়েন্ট খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Table head={["ক্লায়েন্ট", "যোগাযোগ", "ক্যাম্পেইন", "চালু লিংক", "অবস্থা", "যোগ করা হয়েছে", ""]}>
              {list.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[.06] text-sm font-bold text-white">
                        {c.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                      </span>
                      <div>
                        <div className="font-medium text-white">{c.name}</div>
                        <div className="text-xs text-zinc-500">{c.company}</div>
                      </div>
                    </div>
                  </td>
                  <td className="text-zinc-300">{c.contactEmail ?? "—"}</td>
                  <td className="text-zinc-300">{c.campaignCount}</td>
                  <td className="text-zinc-300">{c.activeLinkCount}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td className="text-zinc-400">{fmt.date(c.createdAt)}</td>
                  <td>
                    <Button variant="ghost" className="h-9 px-2.5" onClick={() => { setEditing(c); setOpen(true); }} aria-label={`${c.name} এডিট করুন`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
            {list.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">“{q}” নামে কোনো ক্লায়েন্ট পাওয়া যায়নি।</p>}
          </>
        )}
      </Card>

      <Modal open={open} onClose={close} title={editing ? "ক্লায়েন্ট এডিট করুন" : "নতুন ক্লায়েন্ট"}>
        <form
          key={editing?.id ?? "new"}
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const res = await saveClient({
                id: editing?.id,
                name: String(f.get("name") ?? ""),
                company: String(f.get("company") ?? ""),
                contactEmail: String(f.get("email") ?? ""),
                status: String(f.get("status") ?? "active"),
              });
              if (!res.ok) return setError(res.error);
              show(editing ? "ক্লায়েন্ট আপডেট হয়েছে" : "ক্লায়েন্ট যোগ হয়েছে");
              close();
            });
          }}
        >
          <Field label="ক্লায়েন্টের নাম"><input name="name" className={inputCls} required maxLength={120} placeholder="যেমন Aurora Skincare" defaultValue={editing?.name} /></Field>
          <Field label="কোম্পানি"><input name="company" className={inputCls} maxLength={160} placeholder="ব্যবসা বা ব্র্যান্ডের নাম" defaultValue={editing?.company} /></Field>
          <Field label="যোগাযোগের ইমেইল" hint="শুধু আপনার রেকর্ডের জন্য। ক্লায়েন্টের কোনো অ্যাকাউন্ট লাগে না।"><input name="email" type="email" className={inputCls} maxLength={254} placeholder="client@company.com" defaultValue={editing?.contactEmail ?? ""} /></Field>
          <Field label="অবস্থা" hint="ক্লায়েন্ট বিরতিতে রাখলে তার সব রিপোর্ট লিংক সাথে সাথে বন্ধ হয়ে যায়।">
            <select name="status" className={inputCls} defaultValue={editing?.status ?? "active"}>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </Field>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={close}>বাতিল</Button>
            <Button type="submit" disabled={pending}>{pending ? "সেভ হচ্ছে…" : editing ? "সেভ করুন" : "ক্লায়েন্ট যোগ করুন"}</Button>
          </div>
        </form>
      </Modal>
      <Toast message={toast} />
    </AdminShell>
  );
}
