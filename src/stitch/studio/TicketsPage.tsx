import { type FormEvent, useEffect, useState } from "react";
import { Plus, Send } from "lucide-react";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";
import { getAuthSession } from "../../lib/authSession.ts";
import { StudioShell } from "./Shell.tsx";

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
  subject: string;
  status: string;
  priority: string;
  messages?: TicketMessage[];
  last_replied_at: string | null;
};

export function TicketsPage() {
  const apiBase = laravelIdentityApiBase();
  const token = getAuthSession()?.token ?? "";
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [creating, setCreating] = useState(false);

  const authHeaders: Record<string, string> = token
    ? { Authorization: `Bearer ${token}`, Accept: "application/json" }
    : { Accept: "application/json" };

  async function loadTickets() {
    if (!apiBase || !token) return;
    const res = await fetch(`${apiBase}/api/support/tickets`, { headers: authHeaders });
    if (!res.ok) return;
    const json = await res.json();
    setTickets(Array.isArray(json.data) ? json.data : []);
  }

  async function openTicket(id: string) {
    if (!apiBase || !token) return;
    const res = await fetch(`${apiBase}/api/support/tickets/${id}`, { headers: authHeaders });
    if (!res.ok) return;
    const json = await res.json();
    setSelected(json.data as Ticket);
  }

  useEffect(() => {
    void loadTickets();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!apiBase || !token) return;
    setCreating(true);
    try {
      const res = await fetch(`${apiBase}/api/support/tickets`, {
        method: "POST",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subject.trim(), message: message.trim() }),
      });
      if (res.ok) {
        const json = await res.json();
        setSubject("");
        setMessage("");
        setSelected(json.data as Ticket);
        await loadTickets();
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    if (!selected || !reply.trim() || !apiBase || !token) return;
    const res = await fetch(`${apiBase}/api/support/tickets/${selected.id}/reply`, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ message: reply.trim() }),
    });
    if (res.ok) {
      setReply("");
      await openTicket(selected.id);
      await loadTickets();
    }
  }

  return (
    <StudioShell title="Tiket Sokongan">
      <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <form onSubmit={handleCreate} className="space-y-3 border border-[#E8EAE8] bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#051303]">
              <Plus size={15} className="text-[#0F6B54]" />
              Hantar Tiket Baharu
            </div>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subjek / isu anda"
              className="w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-xs focus:border-[#051303] focus:bg-white focus:outline-none"
            />
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Terangkan masalah anda secara ringkas…"
              className="w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-xs focus:border-[#051303] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={creating}
              className="w-full cursor-pointer rounded-full bg-[#051303] px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {creating ? "Menghantar…" : "Hantar Tiket"}
            </button>
          </form>

          <div className="divide-y divide-[#E8EAE8] border border-[#E8EAE8] bg-white">
            {tickets.length === 0 ? (
              <p className="p-4 text-xs text-[#52525B]">Tiada tiket buat masa ini.</p>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void openTicket(t.id)}
                  className={`block w-full cursor-pointer p-3.5 text-left hover:bg-[#F9F9F8] ${
                    selected?.id === t.id ? "bg-[#F4F9F7]" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold text-[#0F6B54]">{t.ticket_code}</span>
                    <span className="text-[10px] uppercase text-[#52525B]">{t.status}</span>
                  </div>
                  <p className="mt-1 truncate text-xs font-medium text-[#051303]">{t.subject}</p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="border border-[#E8EAE8] bg-white p-5">
          {!selected ? (
            <p className="py-16 text-center text-sm text-[#52525B]">
              Pilih tiket di sebelah kiri atau hantar tiket baharu. Sebarang balasan juga akan disegerakkan ke e-mel anda.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-[#E8EAE8] pb-3">
                <p className="font-mono text-xs text-[#0F6B54]">#{selected.ticket_code}</p>
                <h2 className="text-lg font-semibold text-[#051303]">{selected.subject}</h2>
              </div>
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {(selected.messages ?? []).map((m) => (
                  <div
                    key={m.id}
                    className={`border p-3 text-sm ${
                      m.sender_type === "admin"
                        ? "border-[#0F6B54]/30 bg-[#F4F9F7]"
                        : "border-[#E8EAE8] bg-[#F9F9F8]"
                    }`}
                  >
                    <p className="mb-1 text-[11px] font-medium text-[#051303]">
                      {m.sender_type === "admin" ? "Pasukan Sokongan GOSME" : "Anda"}
                    </p>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#18181B]">{m.body}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReply} className="space-y-2 border-t border-[#E8EAE8] pt-3">
                <textarea
                  required
                  rows={2}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Tulis balasan anda…"
                  className="w-full border border-[#E8EAE8] bg-[#F9F9F8] p-2.5 text-xs focus:border-[#051303] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#051303] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
                >
                  <Send size={13} />
                  Hantar Balasan
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
