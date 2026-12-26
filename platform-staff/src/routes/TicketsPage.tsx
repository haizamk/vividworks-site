import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Send } from "lucide-react";
import { readSession } from "@/lib/platformStaffSession";

type TicketMessage = {
  id: string;
  sender_type: "customer" | "admin" | "email";
  sender_email: string;
  body: string;
  source: string;
  created_at: string;
};

type Ticket = {
  id: string;
  ticket_code: string;
  customer_email: string;
  subject: string;
  status: "open" | "pending" | "resolved" | "closed";
  priority: "low" | "normal" | "high";
  messages?: TicketMessage[];
  messages_count?: number;
  last_replied_at: string | null;
};

const API = "/api/platform/admin/tickets";

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = readSession()?.token ?? "";
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  async function loadList() {
    const res = await fetch(API, { headers: authHeaders() });
    if (!res.ok) return;
    const json = await res.json();
    setTickets(Array.isArray(json.data) ? json.data : []);
  }

  async function openTicket(id: string) {
    const res = await fetch(`${API}/${id}`, { headers: authHeaders() });
    if (!res.ok) return;
    const json = await res.json();
    setSelected(json.data as Ticket);
  }

  useEffect(() => {
    void loadList();
  }, []);

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`${API}/${selected.id}/reply`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ message: replyText.trim(), status: "pending" }),
      });
      if (res.ok) {
        setReplyText("");
        await openTicket(selected.id);
        await loadList();
      }
    } finally {
      setSending(false);
    }
  }

  async function changeStatus(status: Ticket["status"]) {
    if (!selected) return;
    await fetch(`${API}/${selected.id}/status`, {
      method: "PATCH",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ status }),
    });
    await openTicket(selected.id);
    await loadList();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Sokongan Pelanggan</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Tiket Sokongan</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="divide-y divide-[#E8EAE8] border border-[#E8EAE8] bg-white">
          {tickets.length === 0 ? (
            <p className="p-6 text-sm text-[#52525B]">Belum ada tiket sokongan.</p>
          ) : (
            tickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => void openTicket(t.id)}
                className={`block w-full cursor-pointer p-4 text-left transition-colors hover:bg-[#F9F9F8] ${
                  selected?.id === t.id ? "bg-[#F4F9F7]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#0F6B54]">{t.ticket_code}</span>
                  <span className="rounded-full border border-[#E8EAE8] px-2 py-0.5 text-[10px] uppercase">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-medium text-[#051303]">{t.subject}</p>
                <p className="mt-0.5 truncate text-xs text-[#52525B]">{t.customer_email}</p>
              </button>
            ))
          )}
        </div>

        <div className="border border-[#E8EAE8] bg-white p-6">
          {!selected ? (
            <p className="py-16 text-center text-sm text-[#52525B]">Pilih satu tiket untuk melihat dan membalas.</p>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8EAE8] pb-4">
                <div>
                  <p className="font-mono text-xs text-[#0F6B54]">#{selected.ticket_code}</p>
                  <h2 className="text-lg font-semibold text-[#051303]">{selected.subject}</h2>
                  <p className="text-xs text-[#52525B]">{selected.customer_email}</p>
                </div>
                <select
                  value={selected.status}
                  onChange={(e) => void changeStatus(e.target.value as Ticket["status"])}
                  className="border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-1.5 text-xs font-medium"
                >
                  <option value="open">Open</option>
                  <option value="pending">Pending</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {(selected.messages ?? []).map((m) => (
                  <div
                    key={m.id}
                    className={`border p-3.5 text-sm ${
                      m.sender_type === "admin"
                        ? "border-[#0F6B54]/30 bg-[#F4F9F7]"
                        : "border-[#E8EAE8] bg-[#F9F9F8]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#52525B]">
                      <span className="font-medium text-[#051303]">
                        {m.sender_type === "admin" ? "Pasukan GOSME" : m.sender_email}
                      </span>
                      <span className="font-mono">{m.source === "email_inbound" ? "e-mel" : "web"}</span>
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed text-[#18181B]">{m.body}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={sendReply} className="space-y-3 border-t border-[#E8EAE8] pt-4">
                <textarea
                  rows={3}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Tulis balasan (akan disegerakkan & dihantar ke e-mel pelanggan)…"
                  className="w-full border border-[#E8EAE8] bg-[#F9F9F8] p-3 text-sm focus:border-[#051303] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex cursor-pointer items-center gap-2 bg-[#051303] px-5 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                >
                  <Send size={14} />
                  {sending ? "Menghantar…" : "Hantar Balasan & E-mel"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
