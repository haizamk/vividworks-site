// pragma: allowlist secret
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  Inbox,
  Info,
  Mail,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import {
  ActionMenu,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorState,
  KpiMetricCard,
  LoadingSkeleton,
  StatusBadge,
  useToast,
  type ActionMenuItem,
  type DataTableColumn,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";

export type TicketStatus = "open" | "pending" | "resolved" | "closed";
export type TicketPriority = "low" | "normal" | "high";

export type TicketMessage = {
  id: string;
  sender_type: "customer" | "admin" | "email";
  sender_email: string;
  body: string;
  source: string;
  created_at: string;
};

export type TicketActivity = {
  id: string;
  action: string;
  actor_name?: string | null;
  actor_email?: string | null;
  previous_status?: string | null;
  new_status?: string | null;
  created_at?: string | null;
};

export type TicketRecord = {
  id: string;
  ticket_code: string;
  user_id?: string | null;
  tenant_id?: string | null;
  customer_name?: string | null;
  customer_email: string;
  tenant_name?: string | null;
  tenant_slug?: string | null;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  messages?: TicketMessage[];
  messages_count?: number;
  recent_activity?: TicketActivity[];
  last_replied_at: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type TicketsSummary = {
  total: number;
  open: number;
  pending: number;
  resolved: number;
  closed: number;
};

type TicketsListResponse = {
  data: TicketRecord[];
  meta: PaginationMeta;
  summary?: TicketsSummary;
};

function statusLabel(status: TicketStatus): string {
  switch (status) {
    case "open":
      return "Terbuka";
    case "pending":
      return "Menunggu Balasan";
    case "resolved":
      return "Selesai";
    case "closed":
      return "Ditutup";
  }
}

function priorityMeta(priority: TicketPriority): { label: string; cls: string } {
  switch (priority) {
    case "high":
      return {
        label: "Tinggi",
        cls: "border-rose-500/30 bg-rose-500/15 text-rose-200",
      };
    case "low":
      return {
        label: "Rendah",
        cls: "border-slate-500/30 bg-slate-500/15 text-slate-300",
      };
    default:
      return {
        label: "Biasa",
        cls: "border-cyan-500/30 bg-cyan-500/10 text-cyan-200",
      };
  }
}

function activityLabel(item: TicketActivity): string {
  if (item.action === "support_ticket.replied") {
    return "Balasan admin dihantar";
  }
  if (item.action === "support_ticket.status_changed") {
    const prev = item.previous_status ? statusLabel(item.previous_status as TicketStatus) : "—";
    const next = item.new_status ? statusLabel(item.new_status as TicketStatus) : "—";
    return `Status ditukar: ${prev} -> ${next}`;
  }
  return item.action;
}

export function TicketsPage() {
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();
  const canManage = hasPermission(me, "tickets.manage");

  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [summary, setSummary] = useState<TicketsSummary>({
    total: 0,
    open: 0,
    pending: 0,
    resolved: 0,
    closed: 0,
  });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sort, setSort] = useState("latest");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusTarget, setStatusTarget] = useState<{
    ticket: TicketRecord;
    nextStatus: TicketStatus;
  } | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<TicketsListResponse>("/tickets", {
        q: query || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        sort,
        page,
        per_page: 20,
      });
      setTickets(Array.isArray(res.data) ? res.data : []);
      setMeta(res.meta ?? null);
      if (res.summary) setSummary(res.summary);
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan senarai tiket sokongan.");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, priorityFilter, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmStatusChange = useCallback(async () => {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    try {
      await platformStaffApi.patch(`/tickets/${statusTarget.ticket.id}/status`, {
        status: statusTarget.nextStatus,
      });
      pushToast({
        tone: "success",
        title: `Status tiket ${statusTarget.ticket.ticket_code} dikemas kini`,
        description: `Ditukar kepada ${statusLabel(statusTarget.nextStatus)}.`,
      });
      setStatusTarget(null);
      await load();
    } catch (e) {
      pushToast({
        tone: "error",
        title: "Gagal mengemas kini status tiket",
        description: (e as ApiError).message,
      });
    } finally {
      setUpdatingStatus(false);
    }
  }, [statusTarget, load, pushToast]);

  const buildMenuItems = useCallback(
    (t: TicketRecord): ActionMenuItem[] => {
      const items: ActionMenuItem[] = [
        {
          id: "view",
          label: "Lihat Butiran",
          icon: <Eye size={14} aria-hidden="true" />,
          to: `/tickets/${t.id}`,
        },
      ];
      if (canManage) {
        if (t.status !== "resolved") {
          items.push({
            id: "resolve",
            label: "Tandakan Selesai",
            icon: <CheckCircle2 size={14} aria-hidden="true" />,
            onSelect: () => setStatusTarget({ ticket: t, nextStatus: "resolved" }),
          });
        }
        if (t.status === "closed") {
          items.push({
            id: "reopen",
            label: "Buka Semula Tiket",
            icon: <RotateCcw size={14} aria-hidden="true" />,
            onSelect: () => setStatusTarget({ ticket: t, nextStatus: "open" }),
          });
        } else {
          items.push({
            id: "close",
            label: "Tutup Tiket",
            icon: <XCircle size={14} aria-hidden="true" />,
            tone: "danger",
            separatorBefore: true,
            onSelect: () => setStatusTarget({ ticket: t, nextStatus: "closed" }),
          });
        }
      }
      return items;
    },
    [canManage],
  );

  const columns: DataTableColumn<TicketRecord>[] = useMemo(
    () => [
      {
        key: "ticket",
        header: "Tiket & Subjek",
        render: (t) => (
          <div className="min-w-0 max-w-[18rem]">
            <Link
              to={`/tickets/${t.id}`}
              className="block truncate font-mono text-xs font-semibold text-emerald-300 hover:underline"
            >
              #{t.ticket_code}
            </Link>
            <Link
              to={`/tickets/${t.id}`}
              className="mt-0.5 block truncate text-sm font-medium text-slate-100 hover:text-emerald-200"
            >
              {t.subject}
            </Link>
          </div>
        ),
      },
      {
        key: "customer",
        header: "Pelanggan & Akaun Perniagaan",
        hideOnMobile: true,
        render: (t) => (
          <div className="min-w-0 max-w-[15rem]">
            <p className="truncate text-xs font-medium text-slate-200">
              {t.customer_name || t.customer_email}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {t.tenant_name ? t.tenant_name : t.customer_email}
            </p>
          </div>
        ),
      },
      {
        key: "priority",
        header: "Keutamaan",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (t) => {
          const pm = priorityMeta(t.priority);
          return (
            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${pm.cls}`}>
              {pm.label}
            </span>
          );
        },
      },
      {
        key: "status",
        header: "Status",
        render: (t) => <StatusBadge status={t.status} label={statusLabel(t.status)} />,
      },
      {
        key: "updated",
        header: "Kemas Kini",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (t) => (
          <div className="text-xs text-slate-400">
            <p>{formatDateTime(t.last_replied_at || t.updated_at || t.created_at || null)}</p>
            {typeof t.messages_count === "number" ? (
              <p className="text-[11px] text-slate-500">{t.messages_count} mesej</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "actions",
        header: "Tindakan",
        align: "right",
        render: (t) => (
          <ActionMenu triggerLabel={`Tindakan untuk ${t.ticket_code}`} items={buildMenuItems(t)} />
        ),
      },
    ],
    [buildMenuItems],
  );

  const hasFilters = Boolean(query || statusFilter || priorityFilter || sort !== "latest");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
            SOKONGAN &bull; TIKET SOKONGAN
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">Tiket Sokongan</h1>
          <p className="mt-1 text-sm text-slate-400">
            Urus pertanyaan teknikal, balasan pelanggan dan status penyelesaian tiket.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-400/35 hover:bg-slate-800/80 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          <span>Muat Semula</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiMetricCard
          title="Jumlah Tiket"
          value={summary.total}
          description="Semua rekod tiket sokongan"
          icon={<Inbox size={18} aria-hidden="true" />}
          tone="cyan"
        />
        <KpiMetricCard
          title="Terbuka"
          value={summary.open}
          description="Perlu perhatian pasukan"
          icon={<MessageSquare size={18} aria-hidden="true" />}
          tone="rose"
        />
        <KpiMetricCard
          title="Menunggu Balasan"
          value={summary.pending}
          description="Menunggu maklum balas"
          icon={<Clock size={18} aria-hidden="true" />}
          tone="amber"
        />
        <KpiMetricCard
          title="Selesai & Ditutup"
          value={summary.resolved + summary.closed}
          description={`${summary.resolved} selesai, ${summary.closed} ditutup`}
          icon={<CheckCircle2 size={18} aria-hidden="true" />}
          tone="emerald"
        />
      </div>

      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <label className="relative block min-w-0 lg:col-span-2">
            <span className="sr-only">Cari nombor tiket, subjek atau pelanggan</span>
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari kod tiket, subjek atau pelanggan…"
              className="h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Status Tiket</span>
            <select
              aria-label="Penapis Status Tiket"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Status</option>
              <option value="open">Terbuka</option>
              <option value="pending">Menunggu Balasan</option>
              <option value="resolved">Selesai</option>
              <option value="closed">Ditutup</option>
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Keutamaan</span>
            <select
              aria-label="Penapis Keutamaan"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Keutamaan</option>
              <option value="high">Tinggi</option>
              <option value="normal">Biasa</option>
              <option value="low">Rendah</option>
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Susunan Tiket</span>
            <select
              aria-label="Susunan Tiket"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="latest">Susun: Terkini</option>
              <option value="oldest">Susun: Terlama</option>
              <option value="priority">Susun: Keutamaan</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            {meta?.total ?? tickets.length} tiket ditemui &bull; Kategori &amp; lampiran fail belum
            disokong oleh skema semasa
          </span>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setQuery("");
                setStatusFilter("");
                setPriorityFilter("");
                setSort("latest");
                setPage(1);
              }}
              className="cursor-pointer font-medium text-emerald-300 hover:text-emerald-200"
            >
              Set semula penapis
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <ErrorState title="Gagal memuatkan tiket" message={error} onRetry={() => void load()} />
      ) : loading && tickets.length === 0 ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : tickets.length === 0 ? (
        <EmptyState
          title={hasFilters ? "Tiada tiket sepadan" : "Belum ada tiket sokongan"}
          description={
            hasFilters
              ? "Cuba ubah kata carian atau penapis yang dipilih."
              : "Tiket sokongan daripada pelanggan akan dipaparkan di sini."
          }
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            caption="Senarai tiket sokongan"
            columns={columns}
            rows={tickets}
            rowKey={(t) => t.id}
            renderMobileCard={(t) => {
              const pm = priorityMeta(t.priority);
              return (
                <div className="space-y-2.5 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/tickets/${t.id}`}
                        className="font-mono text-xs font-semibold text-emerald-300"
                      >
                        #{t.ticket_code}
                      </Link>
                      <Link
                        to={`/tickets/${t.id}`}
                        className="mt-0.5 block truncate text-sm font-semibold text-slate-50"
                      >
                        {t.subject}
                      </Link>
                    </div>
                    <ActionMenu
                      triggerLabel={`Tindakan untuk ${t.ticket_code}`}
                      items={buildMenuItems(t)}
                    />
                  </div>
                  <p className="truncate text-xs text-slate-400">
                    {t.customer_name || t.customer_email}
                    {t.tenant_name ? ` - ${t.tenant_name}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={t.status} label={statusLabel(t.status)} />
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${pm.cls}`}>
                      {pm.label}
                    </span>
                  </div>
                </div>
              );
            }}
          />
          <PaginationBar meta={meta} onPage={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={
          statusTarget?.nextStatus === "closed"
            ? "Tutup Tiket Sokongan"
            : statusTarget?.nextStatus === "open"
              ? "Buka Semula Tiket"
              : "Tandakan Tiket Selesai"
        }
        description={
          statusTarget
            ? `Tukar status tiket #${statusTarget.ticket.ticket_code} ("${statusTarget.ticket.subject}") kepada ${statusLabel(statusTarget.nextStatus)}?`
            : ""
        }
        confirmLabel={
          statusTarget ? `Sahkan: ${statusLabel(statusTarget.nextStatus)}` : "Sahkan"
        }
        tone={statusTarget?.nextStatus === "closed" ? "danger" : "primary"}
        loading={updatingStatus}
        onCancel={() => {
          if (!updatingStatus) setStatusTarget(null);
        }}
        onConfirm={() => void confirmStatusChange()}
      />
    </div>
  );
}

export function TicketDetailPage() {
  const { ticketId } = useParams();
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();
  const canManage = hasPermission(me, "tickets.manage");

  const [ticket, setTicket] = useState<TicketRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [replyText, setReplyText] = useState("");
  const [replyStatus, setReplyStatus] = useState<TicketStatus>("pending");
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const [pendingStatusChange, setPendingStatusChange] = useState<TicketStatus | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const load = useCallback(async () => {
    if (!ticketId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<{ data: TicketRecord }>(`/tickets/${ticketId}`);
      setTicket(res.data);
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan butiran tiket.");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    setReplyError(null);
    if (!replyText.trim()) {
      setReplyError("Sila tulis mesej balasan sebelum menghantar.");
      return;
    }
    setSending(true);
    try {
      await platformStaffApi.post(`/tickets/${ticket.id}/reply`, {
        message: replyText.trim(),
        status: replyStatus,
      });
      setReplyText("");
      pushToast({
        tone: "success",
        title: "Balasan berjaya dihantar",
        description: `Status tiket dikemas kini kepada ${statusLabel(replyStatus)}.`,
      });
      await load();
    } catch (err) {
      const apiErr = err as ApiError;
      setReplyError(apiErr.message || "Gagal menghantar balasan.");
    } finally {
      setSending(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!ticket || !pendingStatusChange) return;
    setUpdatingStatus(true);
    try {
      await platformStaffApi.patch(`/tickets/${ticket.id}/status`, {
        status: pendingStatusChange,
      });
      pushToast({
        tone: "success",
        title: `Status ditukar kepada ${statusLabel(pendingStatusChange)}`,
      });
      setPendingStatusChange(null);
      await load();
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Gagal menukar status",
        description: (err as ApiError).message,
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading && !ticket) {
    return <LoadingSkeleton variant="page" />;
  }

  if (error && !ticket) {
    return (
      <div className="space-y-4">
        <Link
          to="/tickets"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 hover:underline"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Tiket</span>
        </Link>
        <ErrorState title="Gagal memuatkan tiket" message={error} onRetry={() => void load()} />
      </div>
    );
  }

  if (!ticket) return null;

  const pm = priorityMeta(ticket.priority);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/tickets"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-emerald-300"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Tiket</span>
        </Link>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800/80 disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          <span>Muat Semula</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-emerald-300">
              #{ticket.ticket_code}
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-50">
              {ticket.subject}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <StatusBadge status={ticket.status} label={statusLabel(ticket.status)} />
              <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${pm.cls}`}>
                Keutamaan: {pm.label}
              </span>
              <span className="inline-flex rounded-full border border-slate-400/20 px-2.5 py-0.5 text-[11px] text-slate-300">
                {(ticket.messages ?? []).length} mesej
              </span>
            </div>
          </div>

          {canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              {ticket.status !== "resolved" ? (
                <button
                  type="button"
                  onClick={() => setPendingStatusChange("resolved")}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Tandakan Selesai</span>
                </button>
              ) : null}
              {ticket.status === "closed" ? (
                <button
                  type="button"
                  onClick={() => setPendingStatusChange("open")}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Buka Semula</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPendingStatusChange("closed")}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                >
                  <XCircle size={14} aria-hidden="true" />
                  <span>Tutup Tiket</span>
                </button>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5">
            <h2 className="text-sm font-semibold text-slate-100">Perbualan Tiket</h2>
            <div className="mt-4 space-y-3">
              {(ticket.messages ?? []).length === 0 ? (
                <EmptyState
                  title="Tiada mesej lagi"
                  description="Belum ada rekod perbualan bagi tiket ini."
                />
              ) : (
                (ticket.messages ?? []).map((m) => {
                  const isAdmin = m.sender_type === "admin";
                  return (
                    <article
                      key={m.id}
                      className={`rounded-2xl border p-4 text-sm ${
                        isAdmin
                          ? "border-emerald-500/30 bg-emerald-500/[0.08]"
                          : "border-slate-400/15 bg-[#0B1324]"
                      }`}
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          {isAdmin ? (
                            <ShieldCheck size={14} className="text-emerald-300" aria-hidden="true" />
                          ) : (
                            <UserIcon size={14} className="text-cyan-300" aria-hidden="true" />
                          )}
                          <span className="font-semibold text-slate-100">
                            {isAdmin ? "Pasukan GOSME" : m.sender_email}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-400/20 px-2 py-0.5 text-[10px] text-slate-300">
                            {m.source === "email_inbound" ? (
                              <>
                                <Mail size={10} aria-hidden="true" />
                                E-mel
                              </>
                            ) : (
                              "Web"
                            )}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(m.created_at)}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed text-slate-200">{m.body}</p>
                    </article>
                  );
                })
              )}
            </div>
          </section>

          {canManage ? (
            <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5">
              <h2 className="text-sm font-semibold text-slate-100">Ruang Balasan Admin</h2>
              <p className="mt-1 text-xs text-slate-400">
                Balasan akan direkodkan dalam perbualan tiket dan cuba dihantar ke e-mel pelanggan.
              </p>

              <form onSubmit={(e) => void handleReply(e)} className="mt-4 space-y-3" noValidate>
                {replyError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                  >
                    {replyError}
                  </div>
                ) : null}
                <textarea
                  aria-label="Mesej balasan"
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Tulis balasan profesional untuk pelanggan…"
                  className="w-full rounded-xl border border-slate-400/25 bg-[#0B1324] p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span>Status selepas balas:</span>
                    <select
                      aria-label="Status selepas balas"
                      value={replyStatus}
                      onChange={(e) => setReplyStatus(e.target.value as TicketStatus)}
                      className="h-9 cursor-pointer rounded-lg border border-slate-400/25 bg-[#0B1324] px-2.5 text-xs text-slate-100 focus:border-emerald-400/60 focus:outline-none"
                    >
                      <option value="pending">Menunggu Balasan</option>
                      <option value="open">Terbuka</option>
                      <option value="resolved">Selesai</option>
                      <option value="closed">Ditutup</option>
                    </select>
                  </label>

                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
                  >
                    <Send size={14} aria-hidden="true" />
                    <span>{sending ? "Menghantar…" : "Hantar Balasan"}</span>
                  </button>
                </div>
              </form>
            </section>
          ) : null}
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5">
            <h2 className="text-sm font-semibold text-slate-100">Maklumat Tiket &amp; Pelanggan</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="text-slate-500">Pelanggan</dt>
                <dd className="mt-0.5 font-medium text-slate-100">
                  {ticket.user_id ? (
                    <Link
                      to={`/users/${ticket.user_id}`}
                      className="text-emerald-300 hover:underline"
                    >
                      {ticket.customer_name || ticket.customer_email}
                    </Link>
                  ) : (
                    ticket.customer_name || ticket.customer_email
                  )}
                </dd>
                <dd className="text-slate-400">{ticket.customer_email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Akaun Perniagaan</dt>
                <dd className="mt-0.5 font-medium text-slate-100">
                  {ticket.tenant_id ? (
                    <Link
                      to={`/tenants/${ticket.tenant_id}`}
                      className="text-emerald-300 hover:underline"
                    >
                      {ticket.tenant_name || ticket.tenant_slug || ticket.tenant_id}
                    </Link>
                  ) : (
                    <span className="text-slate-500">Tiada pautan Akaun Perniagaan</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-400/10 pt-3">
                <dt className="text-slate-500">Tarikh Dicipta</dt>
                <dd className="text-slate-200">{formatDateTime(ticket.created_at ?? null)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Balasan Terakhir</dt>
                <dd className="text-slate-200">{formatDateTime(ticket.last_replied_at)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-400/15 bg-[#0B1324] p-3 text-[11px] text-slate-400">
              <Info size={13} className="mt-0.5 shrink-0 text-cyan-300" aria-hidden="true" />
              <p className="leading-relaxed">
                Kategori tiket, lampiran fail dan pemadaman tiket tidak disokong oleh skema backend
                semasa.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5">
            <h2 className="text-sm font-semibold text-slate-100">Sejarah Aktiviti &amp; Status</h2>
            {(ticket.recent_activity ?? []).length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">Belum ada log perubahan status direkodkan.</p>
            ) : (
              <ul className="mt-3 space-y-2.5 text-xs">
                {(ticket.recent_activity ?? []).map((act) => (
                  <li
                    key={act.id}
                    className="rounded-xl border border-slate-400/10 bg-[#0B1324] p-3"
                  >
                    <p className="font-medium text-slate-100">{activityLabel(act)}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {act.actor_name || act.actor_email || "Sistem"} &bull;{" "}
                      {formatDateTime(act.created_at ?? null)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingStatusChange)}
        title={
          pendingStatusChange === "closed"
            ? "Tutup Tiket Sokongan"
            : pendingStatusChange === "open"
              ? "Buka Semula Tiket"
              : "Tandakan Tiket Selesai"
        }
        description={
          pendingStatusChange
            ? `Tukar status tiket #${ticket.ticket_code} kepada ${statusLabel(pendingStatusChange)}?`
            : ""
        }
        confirmLabel={
          pendingStatusChange ? `Sahkan: ${statusLabel(pendingStatusChange)}` : "Sahkan"
        }
        tone={pendingStatusChange === "closed" ? "danger" : "primary"}
        loading={updatingStatus}
        onCancel={() => {
          if (!updatingStatus) setPendingStatusChange(null);
        }}
        onConfirm={() => void confirmStatusChange()}
      />
    </div>
  );
}
