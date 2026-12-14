"use client";

import { Pencil, Plus, Search } from "lucide-react";
import { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, Field, inputCls, Modal, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
import { fmt } from "@/lib/metrics";
import { mockCampaigns, mockClients, mockReportLinks, mockShellAccount } from "@/lib/mock/data";
import type { Client } from "@/lib/types";

export function ClientsScreen() {
  const [clients, setClients] = useState<Client[]>(mockClients);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const close = () => { setOpen(false); setEditing(null); };
  const { toast, show } = useToast();
  const list = clients.filter((c) => (c.name + c.company + c.contactEmail).toLowerCase().includes(q.toLowerCase()));

  return (
    <AdminShell active="clients" prototype account={mockShellAccount}>
      <PageHeader
        title="Clients"
        subtitle="Each client can have several campaigns and report links."
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add client</Button>}
      />
      <Card>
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
                    {c.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </span>
                  <div>
                    <div className="font-medium text-white">{c.name}</div>
                    <div className="text-xs text-zinc-500">{c.company}</div>
                  </div>
                </div>
              </td>
              <td className="text-zinc-300">{c.contactEmail}</td>
              <td className="text-zinc-300">{mockCampaigns.filter((x) => x.clientId === c.id).length}</td>
              <td className="text-zinc-300">
                {mockReportLinks.filter((l) => !l.revoked && mockCampaigns.find((x) => x.id === l.campaignId)?.clientId === c.id).length}
              </td>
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
      </Card>

      <Modal open={open} onClose={close} title={editing ? "Edit client" : "Add client"}>
        <form
          key={editing?.id ?? "new"}
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const fields = {
              name: String(f.get("name")),
              company: String(f.get("company")),
              contactEmail: String(f.get("email")),
              status: (f.get("status") === "paused" ? "paused" : "active") as Client["status"],
            };
            if (editing) {
              setClients((cs) => cs.map((c) => (c.id === editing.id ? { ...c, ...fields } : c)));
              show("Client updated (prototype only, not saved)");
            } else {
              setClients((cs) => [{ id: `cl_${Date.now()}`, createdAt: new Date().toISOString().slice(0, 10), ...fields }, ...cs]);
              show("Client added (prototype only, not saved)");
            }
            close();
          }}
        >
          <Field label="Client name"><input name="name" className={inputCls} required placeholder="e.g. Aurora Skincare" defaultValue={editing?.name} /></Field>
          <Field label="Company"><input name="company" className={inputCls} placeholder="Legal or brand name" defaultValue={editing?.company} /></Field>
          <Field label="Contact email" hint="Used for your records. Clients never need an account."><input name="email" type="email" className={inputCls} placeholder="client@company.com" defaultValue={editing?.contactEmail} /></Field>
          <Field label="Status" hint="Pausing a client blocks all of their report links.">
            <select name="status" className={inputCls} defaultValue={editing?.status ?? "active"}>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
            <Button type="submit">{editing ? "Save changes" : "Add client"}</Button>
          </div>
        </form>
      </Modal>
      <Toast message={toast} />
    </AdminShell>
  );
}
