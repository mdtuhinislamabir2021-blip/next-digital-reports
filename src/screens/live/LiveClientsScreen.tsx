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
        title="Clients"
        subtitle="Each client can have several campaigns and report links."
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add client</Button>}
      />
      <Card>
        {clients.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-zinc-300">No clients yet.</p>
            <p className="mt-1 text-sm text-zinc-500">Add your first client, then assign their Facebook campaign IDs.</p>
            <Button className="mt-5" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add client</Button>
          </div>
        ) : (
          <>
            <div className="relative mb-2 max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input className={inputCls + " pl-9"} placeholder="Search clients" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Table head={["Client", "Contact", "Campaigns", "Active links", "Status", "Added", ""]}>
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
                    <Button variant="ghost" className="h-9 px-2.5" onClick={() => { setEditing(c); setOpen(true); }} aria-label={`Edit ${c.name}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </Table>
            {list.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">No clients match “{q}”.</p>}
          </>
        )}
      </Card>

      <Modal open={open} onClose={close} title={editing ? "Edit client" : "Add client"}>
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
              show(editing ? "Client updated" : "Client added");
              close();
            });
          }}
        >
          <Field label="Client name"><input name="name" className={inputCls} required maxLength={120} placeholder="e.g. Aurora Skincare" defaultValue={editing?.name} /></Field>
          <Field label="Company"><input name="company" className={inputCls} maxLength={160} placeholder="Legal or brand name" defaultValue={editing?.company} /></Field>
          <Field label="Contact email" hint="For your records. Clients never need an account."><input name="email" type="email" className={inputCls} maxLength={254} placeholder="client@company.com" defaultValue={editing?.contactEmail ?? ""} /></Field>
          <Field label="Status" hint="Pausing a client blocks all of their report links immediately.">
            <select name="status" className={inputCls} defaultValue={editing?.status ?? "active"}>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </Field>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : editing ? "Save changes" : "Add client"}</Button>
          </div>
        </form>
      </Modal>
      <Toast message={toast} />
    </AdminShell>
  );
}
