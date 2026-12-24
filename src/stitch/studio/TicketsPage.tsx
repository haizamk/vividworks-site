import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  HelpCircle,
  Info,
  Layers,
  Lightbulb,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Ticket as TicketIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { Modal } from "../../components/ui/Modal.tsx";
import { getAuthSession } from "../../lib/authSession.ts";
import { cx } from "../../lib/cx.ts";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";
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
  created_at?: string | null;
  updated_at?: string | null;
};

type FilterKey = "all" | "open" | "pending" | "resolved";

const TICKET_CATEGORIES = [
  "Akaun",
  "Laman Web",
  "Domain",
  "Hosting",
  "Editor Website",
  "AI Generator",
  "Langganan & Bil",
  "Lain-lain",
] as const;

const PAGE_SIZE = 10;

function parseTicketCategory(rawSubject: string): { category: string; title: string } {
  const trimmed = rawSubject.trim();
  const match = /^\[([^\]]+)\]\s*(.*)$/.exec(trimmed);
  if (match && match[1]) {
    const candidate = match[1].trim();
    const matchedCategory = TICKET_CATEGORIES.find(
      (item) => item.toLowerCase() === candidate.toLowerCase(),
    );
    if (matchedCategory) {
      return {
        category: matchedCategory,
        title: match[2]?.trim() || trimmed,
      };
    }
  }
  return { category: "Umum", title: trimmed || "Tanpa Subjek" };
}

function normalizeStatusKey(status: string): "open" | "pending" | "in_progress" | "resolved" | "other" {
  const s = status.trim().toLowerCase();
  if (s === "open") return "open";
  if (s === "pending") return "pending";
  if (s === "in_progress" || s === "in progress") return "in_progress";
  if (s === "resolved" || s === "closed") return "resolved";
  return "other";
}

function statusMeta(status: string): {
  label: string;
  className: string;
  icon: "clock" | "refresh" | "check" | "dot";
} {
  const key = normalizeStatusKey(status);
  switch (key) {
    case "pending":
      return {
        label: "Menunggu Balasan",
        className: "border border-amber-200 bg-amber-50 text-amber-800",
        icon: "clock",
      };
    case "in_progress":
      return {
        label: "Sedang Diproses",
        className: "border border-sky-200 bg-sky-50 text-sky-800",
        icon: "refresh",
      };
    case "open":
      return {
        label: "Terbuka",
        className: "border border-sky-200 bg-sky-50 text-sky-800",
        icon: "refresh",
      };
    case "resolved":
      return {
        label: "Selesai",
        className: "border border-[#D4ECDF] bg-[#EDF7F2] text-[#0B7A5C]",
        icon: "check",
      };
    default:
      return {
        label: status || "Tidak diketahui",
        className: "border border-[#E5E3DC] bg-[#F5F4F0] text-[#4B5563]",
        icon: "dot",
      };
  }
}

function priorityLabel(priority: string | undefined): string | null {
  const p = (priority ?? "").trim().toLowerCase();
  if (p === "high") return "Keutamaan Tinggi";
  if (p === "low") return "Keutamaan Rendah";
  return null;
}

function formatMalayDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const datePart = new Intl.DateTimeFormat("ms-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("ms-MY", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${datePart}, ${timePart}`;
}

function renderStatusIcon(icon: "clock" | "refresh" | "check" | "dot") {
  switch (icon) {
    case "clock":
      return <Clock size={12} aria-hidden="true" />;
    case "refresh":
      return <RefreshCw size={12} aria-hidden="true" />;
    case "check":
      return <CheckCircle2 size={12} aria-hidden="true" />;
    default:
      return <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />;
  }
}

function TicketsListSkeleton() {
  return (
    <div className="space-y-3 p-5" aria-busy="true" aria-label="Memuatkan senarai tiket">
      <div className="h-12 animate-pulse rounded-xl bg-[#F3F2EC]" />
      <div className="h-12 animate-pulse rounded-xl bg-[#F3F2EC]" />
      <div className="h-12 animate-pulse rounded-xl bg-[#F3F2EC]" />
    </div>
  );
}

export function TicketsPage() {
  const apiBase = laravelIdentityApiBase();
  const token = getAuthSession()?.token ?? "";
  const apiReady = apiBase.length > 0 && token.length > 0;

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState<boolean>(apiReady);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Ticket | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [category, setCategory] = useState<string>(TICKET_CATEGORIES[0]);
  const [priority, setPriority] = useState<"low" | "normal" | "high">("normal");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);

  const [reply, setReply] = useState("");
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replyNotice, setReplyNotice] = useState<string | null>(null);

  const authHeaders = useMemo<Record<string, string>>(() => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }, [token]);

  const loadTickets = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!apiReady) {
        setLoading(false);
        return;
      }
      if (!opts?.silent) setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`${apiBase}/api/support/tickets`, { headers: authHeaders });
        if (!res.ok) {
          const errJson = (await res.json().catch(() => null)) as { message?: string } | null;
          throw new Error(errJson?.message || "Gagal memuatkan senarai tiket sokongan.");
        }
        const json = (await res.json()) as { data?: Ticket[] };
        setTickets(Array.isArray(json.data) ? json.data : []);
      } catch (e) {
        setLoadError(
          e instanceof Error ? e.message : "Gagal memuatkan senarai tiket sokongan.",
        );
      } finally {
        setLoading(false);
      }
    },
    [apiBase, apiReady, authHeaders],
  );

  const openTicket = useCallback(
    async (id: string) => {
      if (!apiReady) return;
      setDetailLoading(true);
      setDetailError(null);
      setReplyNotice(null);
      setReplyError(null);
      try {
        const res = await fetch(`${apiBase}/api/support/tickets/${encodeURIComponent(id)}`, {
          headers: authHeaders,
        });
        if (!res.ok) {
          const errJson = (await res.json().catch(() => null)) as { message?: string } | null;
          throw new Error(errJson?.message || "Gagal memuatkan butiran tiket.");
        }
        const json = (await res.json()) as { data: Ticket };
        setSelected(json.data);
      } catch (e) {
        setDetailError(e instanceof Error ? e.message : "Gagal memuatkan butiran tiket.");
      } finally {
        setDetailLoading(false);
      }
    },
    [apiBase, apiReady, authHeaders],
  );

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const counts = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let resolved = 0;
    for (const t of tickets) {
      const key = normalizeStatusKey(t.status);
      if (key === "pending") pending += 1;
      else if (key === "open" || key === "in_progress") inProgress += 1;
      else if (key === "resolved") resolved += 1;
    }
    return { total: tickets.length, pending, inProgress, resolved };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tickets.filter((t) => {
      const key = normalizeStatusKey(t.status);
      if (filter === "open" && key !== "open" && key !== "in_progress") return false;
      if (filter === "pending" && key !== "pending") return false;
      if (filter === "resolved" && key !== "resolved") return false;

      if (!needle) return true;
      const { category: cat, title } = parseTicketCategory(t.subject);
      return (
        t.ticket_code.toLowerCase().includes(needle) ||
        t.subject.toLowerCase().includes(needle) ||
        title.toLowerCase().includes(needle) ||
        cat.toLowerCase().includes(needle)
      );
    });
  }, [tickets, query, filter]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTickets = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredTickets.slice(start, start + PAGE_SIZE);
  }, [filteredTickets, safePage]);

  const rangeStart = filteredTickets.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(filteredTickets.length, safePage * PAGE_SIZE);

  function applyFilter(next: FilterKey) {
    setFilter(next);
    setPage(1);
    setSelected(null);
  }

  function openCreateModal() {
    setCreateError(null);
    setCreateOpen(true);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!apiReady || creating) return;
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();
    if (!cleanSubject || !cleanMessage) {
      setCreateError("Sila lengkapkan subjek dan penerangan masalah anda.");
      return;
    }

    const prefix = `[${category}] `;
    const fullSubject = `${prefix}${cleanSubject}`.slice(0, 200);

    setCreating(true);
    setCreateError(null);
    setCreatedNotice(null);
    try {
      const res = await fetch(`${apiBase}/api/support/tickets`, {
        method: "POST",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: fullSubject,
          message: cleanMessage,
          priority,
        }),
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errJson?.message || "Gagal menghantar tiket sokongan. Sila cuba semula.");
      }
      const json = (await res.json()) as { data: Ticket };
      const createdTicket = json.data;
      setSubject("");
      setMessage("");
      setCategory(TICKET_CATEGORIES[0]);
      setPriority("normal");
      setCreateOpen(false);
      setSelected(createdTicket);
      setCreatedNotice(
        `Tiket sokongan berjaya dihantar. Nombor tiket anda: #${createdTicket.ticket_code}`,
      );
      await loadTickets({ silent: true });
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Gagal menghantar tiket sokongan. Sila cuba semula.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    if (!selected || !reply.trim() || !apiReady || replying) return;
    setReplying(true);
    setReplyError(null);
    setReplyNotice(null);
    try {
      const res = await fetch(
        `${apiBase}/api/support/tickets/${encodeURIComponent(selected.id)}/reply`,
        {
          method: "POST",
          headers: { ...authHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({ message: reply.trim() }),
        },
      );
      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errJson?.message || "Gagal menghantar balasan. Sila cuba semula.");
      }
      setReply("");
      setReplyNotice("Balasan anda telah dihantar kepada pasukan sokongan GOSME.");
      await openTicket(selected.id);
      await loadTickets({ silent: true });
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : "Gagal menghantar balasan. Sila cuba semula.",
      );
    } finally {
      setReplying(false);
    }
  }

  const selectedParsed = selected ? parseTicketCategory(selected.subject) : null;
  const selectedStatus = selected ? statusMeta(selected.status) : null;
  const selectedPriority = selected ? priorityLabel(selected.priority) : null;
  const isSelectedClosed =
    selected !== null && normalizeStatusKey(selected.status) === "resolved";

  return (
    <StudioShell title="Tiket Sokongan" hidePageTitle>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111827] sm:text-[1.75rem]">
              Tiket Sokongan
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Dapatkan bantuan dan pantau pertanyaan anda.
            </p>
            <div className="mt-3 h-1 w-10 rounded-full bg-[#0B7A5C]" />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            disabled={!apiReady}
            className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} aria-hidden="true" />
            Hantar Tiket
          </button>
        </div>

        {/* Notices */}
        {!apiReady ? (
          <Alert tone="warning" title="Log masuk diperlukan">
            Sila log masuk dengan akaun GOSME yang sah untuk melihat atau menghantar tiket sokongan.
          </Alert>
        ) : null}

        {createdNotice ? (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2] px-4 py-3 text-xs leading-5 text-[#0F3F30]"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
              <p className="font-medium">{createdNotice}</p>
            </div>
            <button
              type="button"
              aria-label="Tutup notis"
              onClick={() => setCreatedNotice(null)}
              className="shrink-0 cursor-pointer text-xs font-semibold text-[#0B7A5C] hover:underline"
            >
              Tutup
            </button>
          </div>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Main Left Column */}
          <div className="space-y-5 lg:col-span-8">
            {/* 4 Status Summary Cards */}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => applyFilter("all")}
                aria-pressed={filter === "all" && selected === null}
                className={cx(
                  "flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 text-left shadow-xs transition-colors",
                  filter === "all" && selected === null
                    ? "border-[#0B7A5C] ring-1 ring-[#0B7A5C]/20"
                    : "border-[#E5E3DC] hover:border-[#0B7A5C]/40",
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                  <Layers size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-medium text-[#6B7280]">
                    Semua Tiket
                  </span>
                  <span className="vw-tabular-nums block text-xl font-bold text-[#111827]">
                    {loading ? "—" : String(counts.total).padStart(2, "0")}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => applyFilter("pending")}
                aria-pressed={filter === "pending" && selected === null}
                className={cx(
                  "flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 text-left shadow-xs transition-colors",
                  filter === "pending" && selected === null
                    ? "border-amber-400 ring-1 ring-amber-400/30"
                    : "border-[#E5E3DC] hover:border-amber-300",
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
                  <Clock size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-medium text-[#6B7280]">
                    Menunggu Balasan
                  </span>
                  <span className="vw-tabular-nums block text-xl font-bold text-[#111827]">
                    {loading ? "—" : String(counts.pending).padStart(2, "0")}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => applyFilter("open")}
                aria-pressed={filter === "open" && selected === null}
                className={cx(
                  "flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 text-left shadow-xs transition-colors",
                  filter === "open" && selected === null
                    ? "border-sky-400 ring-1 ring-sky-400/30"
                    : "border-[#E5E3DC] hover:border-sky-300",
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600">
                  <RefreshCw size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-medium text-[#6B7280]">
                    Sedang Diproses
                  </span>
                  <span className="vw-tabular-nums block text-xl font-bold text-[#111827]">
                    {loading ? "—" : String(counts.inProgress).padStart(2, "0")}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => applyFilter("resolved")}
                aria-pressed={filter === "resolved" && selected === null}
                className={cx(
                  "flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 text-left shadow-xs transition-colors",
                  filter === "resolved" && selected === null
                    ? "border-[#0B7A5C] ring-1 ring-[#0B7A5C]/20"
                    : "border-[#E5E3DC] hover:border-[#0B7A5C]/40",
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                  <CheckCircle2 size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-medium text-[#6B7280]">
                    Selesai
                  </span>
                  <span className="vw-tabular-nums block text-xl font-bold text-[#111827]">
                    {loading ? "—" : String(counts.resolved).padStart(2, "0")}
                  </span>
                </span>
              </button>
            </div>

            {/* Ticket Detail View */}
            {selected ? (
              <section
                aria-labelledby="butiran-tiket-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E3DC] pb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      setDetailError(null);
                      setReplyNotice(null);
                      setReplyError(null);
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    Kembali ke Senarai Tiket
                  </button>

                  <button
                    type="button"
                    disabled={detailLoading}
                    onClick={() => void openTicket(selected.id)}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0] disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={detailLoading ? "animate-spin" : ""} aria-hidden="true" />
                    Muat Semula
                  </button>
                </div>

                {detailError ? (
                  <Alert tone="danger" className="mt-4">
                    {detailError}
                  </Alert>
                ) : null}

                <div className="mt-4 space-y-2 border-b border-[#E5E3DC] pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#EDF7F2] px-2.5 py-1 font-mono text-xs font-semibold text-[#0B7A5C]">
                      #{selected.ticket_code}
                    </span>
                    {selectedStatus ? (
                      <span
                        className={cx(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          selectedStatus.className,
                        )}
                      >
                        {renderStatusIcon(selectedStatus.icon)}
                        {selectedStatus.label}
                      </span>
                    ) : null}
                    {selectedParsed ? (
                      <span className="rounded-full border border-[#E5E3DC] bg-[#F9F8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#374151]">
                        {selectedParsed.category}
                      </span>
                    ) : null}
                    {selectedPriority ? (
                      <span className="rounded-full border border-[#E5E3DC] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#6B7280]">
                        {selectedPriority}
                      </span>
                    ) : null}
                  </div>

                  <h2 id="butiran-tiket-title" className="text-xl font-bold tracking-tight text-[#111827]">
                    {selectedParsed?.title ?? selected.subject}
                  </h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#6B7280]">
                    <span>Dibuka: {formatMalayDateTime(selected.created_at)}</span>
                    <span>
                      Dikemas kini: {formatMalayDateTime(selected.last_replied_at ?? selected.updated_at)}
                    </span>
                  </div>
                </div>

                {/* Conversation Thread */}
                <div className="mt-5 space-y-3" aria-live="polite">
                  {detailLoading && !selected.messages ? (
                    <TicketsListSkeleton />
                  ) : (selected.messages ?? []).length === 0 ? (
                    <p className="rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-6 text-center text-xs text-[#6B7280]">
                      Tiada mesej direkodkan untuk tiket ini.
                    </p>
                  ) : (
                    (selected.messages ?? []).map((m) => {
                      const isSupport = m.sender_type === "admin";
                      return (
                        <article
                          key={m.id}
                          className={cx(
                            "rounded-2xl border p-4",
                            isSupport
                              ? "border-[#CBE7D9] bg-[#EDF7F2]/80"
                              : "border-[#E5E3DC] bg-[#F9F8F5]",
                          )}
                        >
                          <header className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={cx(
                                  "grid size-7 place-items-center rounded-lg",
                                  isSupport
                                    ? "bg-[#0B7A5C] text-white"
                                    : "bg-white text-[#374151] border border-[#E5E3DC]",
                                )}
                              >
                                {isSupport ? (
                                  <Headphones size={13} aria-hidden="true" />
                                ) : (
                                  <MessageSquare size={13} aria-hidden="true" />
                                )}
                              </span>
                              <span className="text-xs font-semibold text-[#111827]">
                                {isSupport ? "Pasukan Sokongan GOSME" : "Anda"}
                              </span>
                              {m.source === "email_inbound" ? (
                                <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#6B7280] border border-[#E5E3DC]">
                                  via E-mel
                                </span>
                              ) : null}
                            </div>
                            <time
                              dateTime={m.created_at}
                              className="text-[11px] text-[#6B7280]"
                            >
                              {formatMalayDateTime(m.created_at)}
                            </time>
                          </header>
                          <p className="mt-2.5 whitespace-pre-wrap text-sm leading-6 text-[#1F2937]">
                            {m.body}
                          </p>
                        </article>
                      );
                    })
                  )}
                </div>

                {/* Reply Form */}
                <form onSubmit={handleReply} className="mt-5 space-y-3 border-t border-[#E5E3DC] pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="balasan-tiket" className="text-xs font-semibold text-[#111827]">
                      Tulis Balasan
                    </label>
                    <span className="vw-tabular-nums text-[11px] text-[#6B7280]">
                      {reply.length}/5000
                    </span>
                  </div>

                  {isSelectedClosed ? (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                      Tiket ini ditanda selesai. Menghantar balasan baharu akan membuka semula tiket ini.
                    </p>
                  ) : null}

                  <textarea
                    id="balasan-tiket"
                    required
                    rows={3}
                    maxLength={5000}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Tulis balasan atau maklumat tambahan untuk pasukan sokongan…"
                    className="w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
                  />

                  {replyError ? <Alert tone="danger">{replyError}</Alert> : null}
                  {replyNotice ? (
                    <p role="status" className="text-xs font-medium text-[#0B7A5C]">
                      {replyNotice}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-[#6B7280]">
                      Balasan juga disegerakkan ke e-mel berdaftar anda.
                    </p>
                    <button
                      type="submit"
                      disabled={replying || !reply.trim()}
                      className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send size={13} aria-hidden="true" />
                      {replying ? "Menghantar…" : "Hantar Balasan"}
                    </button>
                  </div>
                </form>
              </section>
            ) : (
              /* Ticket List View */
              <section
                aria-labelledby="tiket-saya-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white shadow-xs"
              >
                <div className="space-y-4 border-b border-[#E5E3DC] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid size-8 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                        <TicketIcon size={16} aria-hidden="true" />
                      </span>
                      <h2 id="tiket-saya-title" className="text-base font-bold text-[#111827]">
                        Tiket Saya
                      </h2>
                    </div>

                    <button
                      type="button"
                      disabled={loading || !apiReady}
                      onClick={() => void loadTickets()}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0] disabled:opacity-50"
                    >
                      <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
                      Muat Semula
                    </button>
                  </div>

                  {/* Search & Filter Row */}
                  <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                    <div className="relative flex-1">
                      <Search
                        size={14}
                        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#9CA3AF]"
                        aria-hidden="true"
                      />
                      <label htmlFor="cari-tiket" className="sr-only">
                        Cari nombor tiket atau subjek
                      </label>
                      <input
                        id="cari-tiket"
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setPage(1);
                        }}
                        placeholder="Cari nombor tiket atau tajuk..."
                        className="h-10 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] pr-3 pl-9 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div
                      role="group"
                      aria-label="Tapis status tiket"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {(
                        [
                          { id: "all", label: "Semua" },
                          { id: "open", label: "Terbuka" },
                          { id: "pending", label: "Menunggu Balasan" },
                          { id: "resolved", label: "Selesai" },
                        ] as const
                      ).map((tab) => {
                        const active = filter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setFilter(tab.id);
                              setPage(1);
                            }}
                            className={cx(
                              "min-h-9 cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                              active
                                ? "border-[#0B7A5C] bg-[#EDF7F2] text-[#0B7A5C]"
                                : "border-[#E5E3DC] bg-white text-[#4B5563] hover:bg-[#F5F4F0] hover:text-[#111827]",
                            )}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {loading ? (
                  <TicketsListSkeleton />
                ) : loadError ? (
                  <div className="p-8 text-center">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                      <AlertCircle size={22} aria-hidden="true" />
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-[#111827]">
                      Gagal memuatkan tiket
                    </h3>
                    <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[#6B7280]">
                      {loadError}
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadTickets()}
                      className="mt-4 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F5F4F0]"
                    >
                      <RefreshCw size={13} aria-hidden="true" />
                      Cuba Semula
                    </button>
                  </div>
                ) : tickets.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2] text-[#0B7A5C]">
                      <Headphones size={26} aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#111827]">
                      Anda belum mempunyai tiket sokongan.
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-[#6B7280]">
                      Jika memerlukan bantuan, hantarkan tiket baharu kepada pasukan GOSME.
                    </p>
                    <button
                      type="button"
                      disabled={!apiReady}
                      onClick={openCreateModal}
                      className="mt-5 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B] disabled:opacity-50"
                    >
                      <Plus size={14} aria-hidden="true" />
                      Hantar Tiket
                    </button>
                  </div>
                ) : filteredTickets.length === 0 ? (
                  <div className="px-6 py-10 text-center">
                    <p className="text-sm font-semibold text-[#111827]">
                      Tiada tiket sepadan dengan carian atau penapis.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setFilter("all");
                        setPage(1);
                      }}
                      className="mt-3 inline-flex min-h-9 cursor-pointer items-center rounded-xl border border-[#E5E3DC] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B7A5C] hover:bg-[#EDF7F2]"
                    >
                      Set semula penapis
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Desktop / Tablet Table */}
                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="tiket-saya-title"
                      className="hidden overflow-x-auto md:block"
                    >
                      <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                        <thead className="bg-[#EDF7F2] text-[#0F3F30]">
                          <tr>
                            <th scope="col" className="px-5 py-3 font-semibold">Tiket</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Subjek</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Kategori</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Tarikh Dikemas Kini</th>
                            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                            <th scope="col" className="px-5 py-3 text-right font-semibold">Tindakan</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E3DC]">
                          {paginatedTickets.map((t) => {
                            const parsed = parseTicketCategory(t.subject);
                            const st = statusMeta(t.status);
                            const pLabel = priorityLabel(t.priority);
                            return (
                              <tr key={t.id} className="bg-white transition-colors hover:bg-[#F9F8F5]">
                                <td className="px-5 py-3.5 whitespace-nowrap">
                                  <span className="inline-block rounded-lg bg-[#EDF7F2] px-2 py-1 font-mono text-[11px] font-semibold text-[#0B7A5C]">
                                    #{t.ticket_code}
                                  </span>
                                </td>
                                <td className="max-w-[240px] px-4 py-3.5">
                                  <p
                                    title={parsed.title}
                                    className="line-clamp-2 font-semibold text-[#111827]"
                                  >
                                    {parsed.title}
                                  </p>
                                  {pLabel ? (
                                    <p className="mt-0.5 text-[10px] text-[#6B7280]">{pLabel}</p>
                                  ) : null}
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap text-[#374151]">
                                  {parsed.category}
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap text-[#4B5563]">
                                  {formatMalayDateTime(t.last_replied_at ?? t.updated_at ?? t.created_at)}
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap">
                                  <span
                                    className={cx(
                                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                      st.className,
                                    )}
                                  >
                                    {renderStatusIcon(st.icon)}
                                    {st.label}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => void openTicket(t.id)}
                                    aria-label={`Buka tiket #${t.ticket_code}`}
                                    className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#E5E3DC] bg-white px-3 py-1 text-xs font-semibold text-[#111827] transition-colors hover:border-[#0B7A5C]/50 hover:text-[#0B7A5C]"
                                  >
                                    Buka
                                    <ChevronRight size={13} aria-hidden="true" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Stacked Ticket Cards */}
                    <ul role="list" className="divide-y divide-[#E5E3DC] md:hidden">
                      {paginatedTickets.map((t) => {
                        const parsed = parseTicketCategory(t.subject);
                        const st = statusMeta(t.status);
                        return (
                          <li key={t.id} className="p-4">
                            <button
                              type="button"
                              onClick={() => void openTicket(t.id)}
                              className="w-full cursor-pointer text-left"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="rounded-lg bg-[#EDF7F2] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0B7A5C]">
                                  #{t.ticket_code}
                                </span>
                                <span
                                  className={cx(
                                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                                    st.className,
                                  )}
                                >
                                  {renderStatusIcon(st.icon)}
                                  {st.label}
                                </span>
                              </div>
                              <p className="mt-2 text-sm font-semibold leading-snug text-[#111827]">
                                {parsed.title}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7280]">
                                <span>{parsed.category}</span>
                                <span>
                                  {formatMalayDateTime(t.last_replied_at ?? t.updated_at ?? t.created_at)}
                                </span>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Pagination Footer */}
                    <div className="flex flex-col gap-3 border-t border-[#E5E3DC] px-5 py-3.5 text-xs text-[#6B7280] sm:flex-row sm:items-center sm:justify-between">
                      <p className="vw-tabular-nums">
                        Memaparkan {rangeStart} – {rangeEnd} daripada {filteredTickets.length} tiket
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          aria-label="Halaman sebelumnya"
                          className="grid size-8 cursor-pointer place-items-center rounded-lg border border-[#E5E3DC] bg-white text-[#374151] hover:bg-[#F5F4F0] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronLeft size={14} aria-hidden="true" />
                        </button>
                        <span className="vw-tabular-nums inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#0B7A5C] px-2 text-xs font-semibold text-white">
                          {safePage}
                        </span>
                        <span className="text-[11px] text-[#6B7280]">/ {totalPages}</span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          aria-label="Halaman seterusnya"
                          className="grid size-8 cursor-pointer place-items-center rounded-lg border border-[#E5E3DC] bg-white text-[#374151] hover:bg-[#F5F4F0] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronRight size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            )}

            {/* Bottom CTA Strip */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2]/75 p-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[#0B7A5C] shadow-xs">
                  <Headphones size={22} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">
                    Perlukan bantuan baharu?
                  </h2>
                  <p className="mt-0.5 text-xs leading-5 text-[#2F5F4F]">
                    Hantar tiket baharu dan pasukan sokongan GOSME akan membantu anda.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!apiReady}
                onClick={openCreateModal}
                className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B] disabled:opacity-50"
              >
                <Plus size={14} aria-hidden="true" />
                Hantar Tiket
              </button>
            </div>
          </div>

          {/* Right Help Panel */}
          <aside className="space-y-5 lg:col-span-4">
            {/* Pusat Bantuan */}
            <section
              aria-labelledby="bantuan-segera-title"
              className="rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2]/70 p-5 shadow-xs"
            >
              <div className="flex items-start gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-[#0B7A5C] shadow-xs">
                  <Headphones size={16} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="bantuan-segera-title" className="text-sm font-bold text-[#111827]">
                    Perlukan bantuan segera?
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-[#2F5F4F]">
                    Cari panduan, tutorial dan jawapan kepada soalan lazim di Pusat Bantuan.
                  </p>
                </div>
              </div>
              <Link
                to="/faq"
                className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#D4ECDF] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F9F8F5]"
              >
                <BookOpen size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                Pusat Bantuan
              </Link>
            </section>

            {/* Sebelum hantar tiket */}
            <section
              aria-labelledby="sebelum-tiket-title"
              className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs"
            >
              <div className="flex items-start gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                  <Lightbulb size={16} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="sebelum-tiket-title" className="text-sm font-bold text-[#111827]">
                    Sebelum hantar tiket
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Anda boleh cuba semak sumber berikut terlebih dahulu:
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <Link
                  to="/how-it-works"
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-3 transition-colors hover:border-[#0B7A5C]/40 hover:bg-white"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                      <BookOpen size={15} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#111827]">Panduan GOSME</p>
                      <p className="text-[11px] text-[#6B7280]">Panduan penggunaan asas GOSME.</p>
                    </div>
                  </div>
                  <ChevronRight
                    size={15}
                    className="shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B7A5C]"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to="/faq"
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-3 transition-colors hover:border-[#0B7A5C]/40 hover:bg-white"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                      <HelpCircle size={15} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#111827]">Soalan Lazim (FAQ)</p>
                      <p className="text-[11px] text-[#6B7280]">Jawapan untuk soalan kerap ditanya.</p>
                    </div>
                  </div>
                  <ChevronRight
                    size={15}
                    className="shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B7A5C]"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to="/contact"
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-3 transition-colors hover:border-[#0B7A5C]/40 hover:bg-white"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                      <Mail size={15} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#111827]">Hubungi Kami</p>
                      <p className="text-[11px] text-[#6B7280]">Saluran pertanyaan umum GOSME.</p>
                    </div>
                  </div>
                  <ChevronRight
                    size={15}
                    className="shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B7A5C]"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </section>

            {/* Honest Support Info Card (No fake hours or service status) */}
            <section
              aria-labelledby="maklumat-sokongan-title"
              className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs"
            >
              <div className="flex items-start gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EDF7F2] text-[#0B7A5C]">
                  <Info size={16} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="maklumat-sokongan-title" className="text-sm font-bold text-[#111827]">
                    Maklumat Sokongan
                  </h2>
                  <p className="mt-1.5 text-xs leading-5 text-[#6B7280]">
                    Setiap kemas kini dan balasan daripada pasukan GOSME turut disegerakkan ke alamat e-mel berdaftar anda.
                  </p>
                  <p className="mt-2 text-[11px] leading-4.5 text-[#6B7280]">
                    Suapan status perkhidmatan langsung dan jadual waktu sokongan rasmi belum disambungkan ke Studio.
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>

      {/* Create Ticket Modal */}
      <Modal
        open={createOpen}
        size="md"
        title="Hantar Tiket Sokongan Baharu"
        description="Nyatakan kategori dan butiran masalah anda supaya pasukan kami dapat membantu dengan lebih cepat."
        onClose={() => !creating && setCreateOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tiket-kategori" className="block text-xs font-semibold text-[#111827]">
                Kategori
              </label>
              <select
                id="tiket-kategori"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3 text-xs font-medium text-[#111827] focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
              >
                {TICKET_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tiket-keutamaan" className="block text-xs font-semibold text-[#111827]">
                Keutamaan
              </label>
              <select
                id="tiket-keutamaan"
                value={priority}
                onChange={(e) => setPriority(e.target.value as "low" | "normal" | "high")}
                className="mt-1 h-10 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3 text-xs font-medium text-[#111827] focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
              >
                <option value="low">Rendah</option>
                <option value="normal">Biasa</option>
                <option value="high">Tinggi</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tiket-subjek" className="block text-xs font-semibold text-[#111827]">
              Subjek
            </label>
            <input
              id="tiket-subjek"
              required
              maxLength={170}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="cth. Pertanyaan penggunaan kuota hosting"
              className="mt-1 h-10 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tiket-mesej" className="block text-xs font-semibold text-[#111827]">
                Penerangan Masalah
              </label>
              <span className="vw-tabular-nums text-[11px] text-[#6B7280]">
                {message.length}/5000
              </span>
            </div>
            <textarea
              id="tiket-mesej"
              required
              rows={4}
              maxLength={5000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Terangkan isu atau soalan anda secara jelas…"
              className="mt-1 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
            />
          </div>

          <p className="rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3 py-2 text-[11px] text-[#6B7280]">
            Muat naik lampiran fail belum disokong buat masa ini. Anda boleh menyertakan pautan rujukan di dalam penerangan jika perlu.
          </p>

          {createError ? <Alert tone="danger">{createError}</Alert> : null}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={creating}
              onClick={() => setCreateOpen(false)}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={13} aria-hidden="true" />
              {creating ? "Menghantar…" : "Hantar Tiket"}
            </button>
          </div>
        </form>
      </Modal>
    </StudioShell>
  );
}
