import { AlertCircle, CheckCircle2, Copy, Image as ImageIcon, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import {
  dispatchAiImageGeneration,
  fetchAiRoutingJob,
  fetchAiRoutingQuota,
  type AiQuotaLedgerSummary,
  type AiRoutingQuotaResponse,
} from "../../lib/aiRoutingApi.ts";
import { StudioShell } from "./Shell.tsx";

const ASPECT_RATIO_OPTIONS = [
  { value: "16:9", label: "16:9 — Hero / Banner Lebar" },
  { value: "1:1", label: "1:1 — Kad Produk / Segi Empat" },
  { value: "3:2", label: "3:2 — Seksyen Editorial" },
] as const;

type AspectRatio = (typeof ASPECT_RATIO_OPTIONS)[number]["value"];

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function findLedger(
  ledgers: AiQuotaLedgerSummary[],
  bucket: string,
): AiQuotaLedgerSummary | undefined {
  return ledgers.find((item) => item.bucket === bucket);
}

export function AiPage() {
  const baseId = useId();
  const { state: projectListState } = useBackendProjectList({ perPage: 50 });
  const projects = useMemo(
    () => (projectListState.kind === "ready" ? projectListState.result.data : []),
    [projectListState],
  );
  const projectsLoading = projectListState.kind === "idle" || projectListState.kind === "loading";
  const [quota, setQuota] = useState<AiRoutingQuotaResponse | null>(null);
  const [quotaLoading, setQuotaLoading] = useState(true);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  const [selectedWebsiteId, setSelectedWebsiteId] = useState("");
  const [promptEn, setPromptEn] = useState("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [assetId, setAssetId] = useState(() => `studio-img-${Date.now().toString(36)}`);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"idle" | "info" | "success" | "error">("idle");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadQuota = useCallback(async () => {
    setQuotaLoading(true);
    setQuotaError(null);
    try {
      const data = await fetchAiRoutingQuota();
      if (mountedRef.current) setQuota(data);
    } catch (err) {
      if (mountedRef.current) {
        setQuotaError(err instanceof Error ? err.message : "Gagal memuatkan baki kuota AI.");
      }
    } finally {
      if (mountedRef.current) setQuotaLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuota();
  }, [loadQuota]);

  useEffect(() => {
    if (!selectedWebsiteId && projects.length > 0) {
      setSelectedWebsiteId(projects[0].public_id || projects[0].project_id);
    }
  }, [projects, selectedWebsiteId]);

  const metrics = useMemo(() => {
    if (!quota) return null;
    const ledgers = quota.ledgers ?? [];
    const webLedger = findLedger(ledgers, "website_create_lifetime");
    const imgLedger =
      quota.plan.image_quota_mode === "billing_cycle"
        ? findLedger(ledgers, "image_cycle")
        : findLedger(ledgers, "image_lifetime");
    const editMonthly = findLedger(ledgers, "ai_edit_monthly_myt");
    const editLifetime = findLedger(ledgers, "ai_edit_lifetime");
    const editDaily = findLedger(ledgers, "ai_edit_daily_myt");

    const imageUsed = (imgLedger?.used_count ?? 0) + (imgLedger?.reserved_count ?? 0);
    const imageLimit = quota.plan.image_quota_limit;
    const imageRemaining = imgLedger ? imgLedger.remaining : Math.max(0, imageLimit - imageUsed);

    return {
      webUsed: webLedger?.used_count ?? 0,
      webLimit: quota.plan.max_websites,
      imageUsed,
      imageLimit,
      imageRemaining,
      editMonthlyUsed: editMonthly?.used_count ?? 0,
      editLifetimeUsed: editLifetime?.used_count ?? 0,
      editDailyUsed: editDaily?.used_count ?? 0,
    };
  }, [quota]);

  async function pollJobUntilDone(jobId: string): Promise<void> {
    const maxAttempts = 30;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, attempt === 0 ? 500 : 3000));
      if (!mountedRef.current) return;
      const job = await fetchAiRoutingJob(jobId);
      if (job.status === "succeeded") {
        setStatusTone("success");
        setStatusMessage("Imej AI berjaya dijana dan disimpan ke galeri.");
        setAssetId(`studio-img-${Date.now().toString(36)}`);
        await loadQuota();
        return;
      }
      if (job.status === "failed" || job.status === "timed_out") {
        setStatusTone("error");
        setStatusMessage(
          job.error_message || "Penjanaan imej gagal. Kuota anda tidak ditolak (dilepaskan semula).",
        );
        await loadQuota();
        return;
      }
    }
    setStatusTone("info");
    setStatusMessage("Penjanaan masih diproses di pelayan. Muat semula sebentar lagi.");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedWebsiteId) {
      setStatusTone("error");
      setStatusMessage("Sila pilih projek laman web terlebih dahulu.");
      return;
    }
    const cleanPrompt = promptEn.trim();
    if (!cleanPrompt) {
      setStatusTone("error");
      setStatusMessage("Sila masukkan arahan imej (prompt) dalam bahasa Inggeris.");
      return;
    }

    setSubmitting(true);
    setStatusTone("info");
    setStatusMessage("Menghantar permintaan penjanaan imej AI…");
    try {
      const dispatch = await dispatchAiImageGeneration({
        idempotency_key: `studio-img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        website_id: selectedWebsiteId,
        asset_id: assetId.trim() || `studio-img-${Date.now().toString(36)}`,
        prompt_en: cleanPrompt,
        aspect_ratio: aspectRatio,
      });
      if (!dispatch.ok || !dispatch.job_id) {
        setStatusTone("error");
        setStatusMessage(dispatch.message || "Permintaan imej AI tidak dapat dimulakan.");
        return;
      }
      setStatusTone("info");
      setStatusMessage("Imej AI sedang dijana. Sila tunggu sebentar…");
      await pollJobUntilDone(dispatch.job_id);
    } catch (err) {
      setStatusTone("error");
      setStatusMessage(err instanceof Error ? err.message : "Penjanaan imej AI gagal.");
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
  }

  async function handleCopyUrl(id: number, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard may be unavailable in non-HTTPS test environments.
    }
  }

  return (
    <StudioShell title="Studio AI & Penjana Imej">
      <div className="space-y-6">
        <section aria-labelledby={`${baseId}-quota-heading`} className="rounded-3xl border border-fp-line bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id={`${baseId}-quota-heading`} className="flex items-center gap-2 text-base font-semibold">
                <Sparkles size={18} className="text-fp-indigo" aria-hidden="true" />
                Baki Kuota Pelan {quota ? quota.plan.name : ""}
              </h2>
              <p className="mt-1 text-xs text-fp-muted">
                Imej AI hanya dijana apabila anda menekan butang &ldquo;Jana Imej AI&rdquo; (tiada caj automatik semasa bina laman web).
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadQuota()}
              disabled={quotaLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-fp-line bg-fp-surface px-3 py-2 text-xs font-semibold hover:bg-slate-100 disabled:opacity-60"
            >
              <RefreshCw size={14} className={quotaLoading ? "animate-spin" : ""} aria-hidden="true" />
              Muat semula
            </button>
          </div>

          {quotaError ? (
            <div role="alert" className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{quotaError}</span>
            </div>
          ) : quotaLoading || !metrics || !quota ? (
            <div className="mt-4 flex items-center gap-2 text-sm text-fp-muted">
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Memuatkan baki kuota…
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-fp-line bg-fp-surface p-4">
                <p className="text-xs font-medium text-fp-muted">Laman Web</p>
                <p className="mt-1 text-xl font-bold">
                  {metrics.webUsed} / {metrics.webLimit}
                </p>
                <progress
                  className="mt-2 h-2 w-full accent-emerald-600"
                  value={Math.min(metrics.webUsed, metrics.webLimit)}
                  max={Math.max(1, metrics.webLimit)}
                  aria-label="Penggunaan kuota laman web"
                />
                <p className="mt-1 text-[11px] text-fp-muted">
                  Mod: {quota.plan.website_quota_mode === "lifetime" ? "Sepanjang hayat" : "Aktif serentak"}
                </p>
              </div>

              <div className="rounded-2xl border border-fp-line bg-fp-surface p-4">
                <p className="text-xs font-medium text-fp-muted">AI Re-Edit</p>
                {quota.plan.ai_edit_daily_limit !== null ? (
                  <>
                    <p className="mt-1 text-xl font-bold">
                      {metrics.editDailyUsed} / {quota.plan.ai_edit_daily_limit}
                    </p>
                    <progress
                      className="mt-2 h-2 w-full accent-emerald-600"
                      value={Math.min(metrics.editDailyUsed, quota.plan.ai_edit_daily_limit)}
                      max={Math.max(1, quota.plan.ai_edit_daily_limit)}
                      aria-label="Penggunaan kuota AI Re-Edit harian"
                    />
                    <p className="mt-1 text-[11px] text-fp-muted">Had harian (zon masa MYT)</p>
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-xl font-bold">
                      {metrics.editMonthlyUsed} / {quota.plan.ai_edit_monthly_limit ?? 0}
                    </p>
                    <progress
                      className="mt-2 h-2 w-full accent-emerald-600"
                      value={Math.min(metrics.editMonthlyUsed, quota.plan.ai_edit_monthly_limit ?? 1)}
                      max={Math.max(1, quota.plan.ai_edit_monthly_limit ?? 1)}
                      aria-label="Penggunaan kuota AI Re-Edit bulanan"
                    />
                    <p className="mt-1 text-[11px] text-fp-muted">
                      Bulanan MYT · Sepanjang hayat: {metrics.editLifetimeUsed} / {quota.plan.ai_edit_lifetime_limit ?? 0}
                    </p>
                  </>
                )}
              </div>

              <div className="rounded-2xl border border-fp-line bg-fp-surface p-4">
                <p className="text-xs font-medium text-fp-muted">Imej AI</p>
                <p className="mt-1 text-xl font-bold">
                  {metrics.imageUsed} / {metrics.imageLimit}
                </p>
                <progress
                  className="mt-2 h-2 w-full accent-emerald-600"
                  value={Math.min(metrics.imageUsed, metrics.imageLimit)}
                  max={Math.max(1, metrics.imageLimit)}
                  aria-label="Penggunaan kuota imej AI"
                />
                <p className="mt-1 text-[11px] text-fp-muted">
                  Baki: <strong>{metrics.imageRemaining}</strong> · {quota.plan.image_quota_mode === "billing_cycle" ? "Kitaran bil" : "Sepanjang hayat"}
                </p>
              </div>
            </div>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            aria-labelledby={`${baseId}-form-heading`}
            className="space-y-4 rounded-3xl border border-fp-line bg-white p-5"
          >
            <div>
              <h2 id={`${baseId}-form-heading`} className="text-base font-semibold">
                Jana Imej AI (On-Demand)
              </h2>
              <p className="mt-1 text-xs text-fp-muted">
                Hasil imej disimpan terus ke storan Cloudflare R2 dan boleh digunakan dalam Editor GrapesJS.
              </p>
            </div>

            {!projectsLoading && projects.length === 0 ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p>Anda belum mempunyai projek laman web. Sila bina laman web pertama dahulu sebelum menjana imej AI.</p>
                <Link to="/wizard?new=1" className="mt-2 inline-block font-semibold underline">
                  Pergi ke Wizard Bina Laman Web
                </Link>
              </div>
            ) : (
              <div>
                <label htmlFor={`${baseId}-project`} className="block text-sm font-semibold">
                  Projek Laman Web
                </label>
                <select
                  id={`${baseId}-project`}
                  name="website_id"
                  required
                  value={selectedWebsiteId}
                  onChange={(e) => setSelectedWebsiteId(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-fp-line bg-white px-3 text-sm font-normal"
                >
                  {projects.map((p) => {
                    const value = p.public_id || p.project_id;
                    return (
                      <option key={value} value={value}>
                        {p.display_name || p.project_id}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <div>
              <label htmlFor={`${baseId}-prompt`} className="block text-sm font-semibold">
                Arahan Imej (Bahasa Inggeris)
              </label>
              <textarea
                id={`${baseId}-prompt`}
                name="prompt_en"
                rows={4}
                required
                maxLength={1200}
                aria-describedby={`${baseId}-prompt-hint`}
                placeholder="Contoh: Warm editorial photograph of artisan Malaysian coffee and kuih on a wooden table, soft morning sunlight, no text, no logos, no watermark"
                value={promptEn}
                onChange={(e) => setPromptEn(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-fp-line px-3 py-2.5 text-sm font-normal"
              />
              <p id={`${baseId}-prompt-hint`} className="mt-1 text-xs text-fp-muted">
                Tulis dalam bahasa Inggeris. Elakkan meminta teks, harga, logo atau watermark di dalam imej.
              </p>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Nisbah Aspek Imej</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {ASPECT_RATIO_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                      aspectRatio === opt.value
                        ? "border-fp-indigo bg-fp-surface text-fp-indigo"
                        : "border-fp-line bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="aspect_ratio"
                      value={opt.value}
                      checked={aspectRatio === opt.value}
                      onChange={() => setAspectRatio(opt.value)}
                      className="accent-emerald-700"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor={`${baseId}-asset-id`} className="block text-sm font-semibold">
                ID Aset (Pilihan)
              </label>
              <input
                id={`${baseId}-asset-id`}
                name="asset_id"
                type="text"
                maxLength={64}
                pattern="^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-fp-line px-3 font-mono text-xs font-normal"
              />
            </div>

            {statusMessage && (
              <div
                role={statusTone === "error" ? "alert" : "status"}
                aria-live="polite"
                className={`flex items-start gap-2 rounded-2xl border p-3 text-sm ${
                  statusTone === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : statusTone === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-sky-200 bg-sky-50 text-sky-800"
                }`}
              >
                {statusTone === "success" ? (
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                ) : statusTone === "error" ? (
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin" aria-hidden="true" />
                )}
                <span>{statusMessage}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="submit"
                variant="indigo"
                disabled={submitting || !selectedWebsiteId || (metrics !== null && metrics.imageRemaining <= 0)}
              >
                {submitting ? "Sedang menjana…" : "Jana Imej AI"}
              </Button>
              <Button href="/studio/langganan" variant="indigoSecondary">
                Lihat Pelan
              </Button>
            </div>
          </form>

          <section aria-labelledby={`${baseId}-gallery-heading`} className="rounded-3xl border border-fp-line bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 id={`${baseId}-gallery-heading`} className="flex items-center gap-2 text-base font-semibold">
                <ImageIcon size={18} className="text-fp-indigo" aria-hidden="true" />
                Galeri Imej AI Terjana
              </h2>
              <Link to="/studio/editor" className="text-xs font-semibold text-fp-indigo underline">
                Buka Editor
              </Link>
            </div>

            {!quota || quota.generated_images.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-fp-line bg-fp-surface p-8 text-center text-sm text-fp-muted">
                Belum ada imej AI dijana lagi. Masukkan arahan di sebelah kiri untuk bermula.
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {quota.generated_images.map((img) => (
                  <article key={img.id} className="overflow-hidden rounded-2xl border border-fp-line bg-fp-surface">
                    <img
                      src={img.public_url}
                      alt={img.alt_text || img.prompt_en}
                      loading="lazy"
                      className="aspect-video w-full object-cover"
                    />
                    <div className="space-y-2 p-3">
                      <p className="truncate font-mono text-xs font-semibold">{img.asset_id}</p>
                      <p className="text-[11px] text-fp-muted">
                        {img.aspect_ratio} · {img.mime_type} · {formatFileSize(img.size_bytes)}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(img.id, img.public_url)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-fp-line bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
                      >
                        <Copy size={13} aria-hidden="true" />
                        {copiedId === img.id ? "URL Disalin" : "Salin URL"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </StudioShell>
  );
}
