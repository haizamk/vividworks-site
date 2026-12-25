// pragma: allowlist secret
import {
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Lock,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { StatusBadge } from "@/components/ui";
import {
  formatActionLabel,
  formatActorDisplay,
  formatCategoryLabel,
  formatHumanMetadata,
  formatTargetDisplay,
  getModuleMeta,
  inferModule,
  isBlockedOutcome,
  resolveTargetLink,
} from "@/lib/auditCatalog";
import { formatDateTime } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { AuditEventDetail, AuditEventItem, MeResponse } from "@/lib/platformStaffTypes";

export type AuditDetailModalProps = {
  event: AuditEventItem | null;
  detailBasePath: "/audit-events" | "/audit-events/support";
  me: MeResponse | null;
  onClose: () => void;
};

export function AuditDetailModal({
  event,
  detailBasePath,
  me,
  onClose,
}: AuditDetailModalProps) {
  const [detail, setDetail] = useState<AuditEventDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [showTechnical, setShowTechnical] = useState(false);

  useEffect(() => {
    if (!event) {
      setDetail(null);
      setShowTechnical(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setDetail(event);
    setShowTechnical(false);

    void platformStaffApi
      .get<{ data: AuditEventDetail }>(`${detailBasePath}/${event.id}`)
      .then((res) => {
        if (!cancelled && res.data) {
          setDetail(res.data);
        }
      })
      .catch(() => {
        // Keep summary row fallback so modal remains usable if detail fetch is unavailable.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [event, detailBasePath]);

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const active: AuditEventDetail = detail ?? event;
  const blocked = isBlockedOutcome(active);
  const moduleMeta = getModuleMeta(inferModule(active));
  const actor = formatActorDisplay(active);
  const humanMetadata = formatHumanMetadata(active.metadata);
  const targetLink = resolveTargetLink(active, me);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020817]/80 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-detail-title"
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-400/20 bg-[#0F1B30] shadow-[0_24px_60px_-20px_rgba(2,6,23,0.95)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-400/15 px-6 py-5">
          <div className="flex min-w-0 items-start gap-3">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ${
                blocked
                  ? "bg-rose-500/15 text-rose-300 ring-rose-500/35"
                  : "bg-emerald-500/15 text-emerald-300 ring-emerald-500/35"
              }`}
              aria-hidden="true"
            >
              {blocked ? <ShieldAlert size={18} /> : <ShieldCheck size={18} />}
            </span>
            <div className="min-w-0">
              <h2 id="audit-detail-title" className="text-lg font-bold text-slate-50">
                {formatActionLabel(active.action)}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={blocked ? "failed" : "completed"}
                  label={blocked ? "Disekat" : "Berjaya"}
                  size="sm"
                />
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${moduleMeta.badgeClass}`}>
                  {moduleMeta.label}
                </span>
                <span className="rounded-full border border-slate-500/30 bg-slate-500/10 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                  {formatCategoryLabel(active.category)}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup butiran rekod audit"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-100"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <UserIcon size={12} />
                Pelaku
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-100">{actor.name}</p>
              {actor.email ? <p className="text-xs text-slate-400">{actor.email}</p> : null}
            </div>

            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <Clock size={12} />
                Tarikh &amp; Masa
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-100">
                {formatDateTime(active.created_at)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-400/15 bg-[#0B1324] p-3.5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-400">Sasaran Tindakan</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-100">{formatTargetDisplay(active)}</p>
            </div>
            {targetLink ? (
              <Link
                to={targetLink.to}
                onClick={onClose}
                className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
              >
                {targetLink.label}
                <ExternalLink size={12} />
              </Link>
            ) : null}
          </div>

          <section>
            <h3 className="text-xs font-bold tracking-wide text-slate-200 uppercase">
              Butiran Tindakan
            </h3>
            {loading ? (
              <p className="mt-2 text-xs text-slate-400">Memuatkan butiran rekod...</p>
            ) : humanMetadata.length > 0 ? (
              <dl className="mt-2.5 divide-y divide-slate-400/10 overflow-hidden rounded-xl border border-slate-400/15 bg-[#0B1324]">
                {humanMetadata.map((item) => (
                  <div key={item.label} className="grid gap-1 px-4 py-2.5 sm:grid-cols-3 sm:gap-3">
                    <dt className="text-xs font-semibold text-slate-400">{item.label}</dt>
                    <dd className="break-words text-xs text-slate-100 sm:col-span-2">{item.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-2 rounded-xl border border-dashed border-slate-400/20 bg-[#0B1324] px-4 py-3 text-xs text-slate-400">
                Tiada butiran tambahan direkodkan bagi tindakan ini.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-400/15 bg-[#0B1324]">
            <button
              type="button"
              onClick={() => setShowTechnical((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-300 hover:text-slate-100"
            >
              <span className="flex items-center gap-2">
                {showTechnical ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                Butiran Teknikal Tambahan (Ditapis Selamat)
              </span>
              <span className="text-[10px] font-normal text-slate-500">
                {showTechnical ? "Sembunyikan" : "Tunjukkan"}
              </span>
            </button>
            {showTechnical ? (
              <div className="space-y-2 border-t border-slate-400/15 px-4 py-3 font-mono text-[11px] text-slate-300">
                <p>
                  <span className="text-slate-500">ID Rekod:</span> {active.id}
                </p>
                <p>
                  <span className="text-slate-500">Kod Tindakan:</span> {active.action}
                </p>
                {active.request_id ? (
                  <p>
                    <span className="text-slate-500">Request ID:</span> {active.request_id}
                  </p>
                ) : null}
                {active.ip_address ? (
                  <p>
                    <span className="text-slate-500">Alamat IP:</span> {active.ip_address}
                  </p>
                ) : null}
                {active.metadata && Object.keys(active.metadata).length > 0 ? (
                  <pre className="mt-2 max-h-40 overflow-auto rounded-lg border border-slate-400/15 bg-[#060C18] p-3 text-[10px] text-slate-300">
                    {JSON.stringify(active.metadata, null, 2)}
                  </pre>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/15 bg-[#0B1324]/70 px-6 py-3.5">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <Lock size={12} className="text-emerald-400" />
            Rekod audit kekal (append-only) - tidak boleh diubah atau dipadam.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 cursor-pointer rounded-xl border border-slate-400/25 px-4 text-xs font-semibold text-slate-200 hover:bg-white/5"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
