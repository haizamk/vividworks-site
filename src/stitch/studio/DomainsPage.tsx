import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Copy,
  ExternalLink,
  Globe,
  HelpCircle,
  Link2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { cx } from "../../lib/cx.ts";
import {
  checkSubdomainAvailability,
  createCustomDomain,
  deleteCustomDomain,
  fetchDomainsOverview,
  updateCustomDomain,
  updateProjectSubdomain,
  verifyCustomDomain,
  type DomainDnsProvider,
  type DomainProjectItem,
  type DomainsOverviewResponse,
  type SubdomainAvailabilityResponse,
  type TenantCustomDomainRecord,
} from "../../lib/domainsApi.ts";
import { StudioShell } from "./Shell.tsx";

type RegistrarKey = "exabytes" | "shinjiru" | "cloudflare" | "godaddy" | "namecheap";

const REGISTRAR_GUIDES: ReadonlyArray<{
  key: RegistrarKey;
  label: string;
  steps: (targetIp: string, targetCname: string, domain: string, isApex: boolean) => string[];
}> = [
  {
    key: "exabytes",
    label: "Exabytes",
    steps: (ip, cname, domain, isApex) =>
      isApex
        ? [
            "Log masuk ke portal pelanggan Exabytes (billing.exabytes.my).",
            `Pergi ke menu Domains → My Domains → klik Manage pada ${domain}.`,
            "Pilih tab DNS Management / Zone Editor.",
            `Cari rekod A untuk '@' (atau nama domain kosong) dan tukar nilainya ke ${ip} (TTL: 300 / Auto). Jika tiada, klik Add Record.`,
            `Tambah/kemas kini rekod CNAME dengan Host 'www' menghala ke ${cname}.`,
            "Klik Save Changes. Tunggu 5–30 minit (maksimum 24 jam) kemudian klik 'Semak Pengesahan DNS' di atas.",
          ]
        : [
            "Log masuk ke portal pelanggan Exabytes (billing.exabytes.my).",
            "Buka DNS Management / Zone Editor domain utama anda.",
            `Tambah rekod baharu jenis CNAME dengan Host '${domain.split(".")[0]}' menghala ke ${cname}.`,
            "Simpan perubahan dan tunggu propagasi DNS (5–30 minit), kemudian klik 'Semak Pengesahan DNS'.",
          ],
  },
  {
    key: "shinjiru",
    label: "Shinjiru",
    steps: (ip, cname, domain, isApex) =>
      isApex
        ? [
            "Log masuk ke Shinjiru Client Area (cp.shinjiru.com).",
            `Pergi ke Domains → My Domains → tekan ikon sepana/urus pada ${domain}.`,
            "Buka bahagian DNS Management (atau cPanel → Zone Editor jika domain menggunakan hosting Shinjiru).",
            `Tambah atau sunting rekod A: Name '@' → IPv4 Address '${ip}'.`,
            `Tambah atau sunting rekod CNAME: Name 'www' → Points to '${cname}'.`,
            "Klik Save dan tunggu propagasi DNS sebelum menekan 'Semak Pengesahan DNS'.",
          ]
        : [
            "Log masuk ke Shinjiru Client Area (cp.shinjiru.com) dan buka Zone Editor.",
            `Cipta rekod CNAME baharu: Host '${domain.split(".")[0]}' → Target '${cname}'.`,
            "Simpan perubahan dan semak semula dalam 5–30 minit.",
          ],
  },
  {
    key: "cloudflare",
    label: "Cloudflare",
    steps: (ip, cname, domain, isApex) =>
      isApex
        ? [
            `Log masuk ke dash.cloudflare.com dan pilih zon domain ${domain}.`,
            "Pergi ke menu DNS → Records di sebelah kiri.",
            `Klik Add record → Type: A, Name: @, IPv4 address: ${ip}. Untuk pengesahan SSL pertama, pilih Proxy status: DNS only (awan kelabu).`,
            `Klik Add record → Type: CNAME, Name: www, Target: ${cname} (DNS only / awan kelabu).`,
            "Jika anda mahu aktifkan awan oren (Proxied), tambah juga rekod TXT '_gosme-verify' menggunakan token di atas.",
            "Klik Save, kemudian tekan 'Semak Pengesahan DNS' — Cloudflare biasanya sah dalam masa 1–3 minit!",
          ]
        : [
            "Log masuk ke dash.cloudflare.com dan pilih zon domain utama anda.",
            "Pergi ke DNS → Records → klik Add record.",
            `Type: CNAME, Name: ${domain.split(".")[0]}, Target: ${cname}, Proxy status: DNS only (awan kelabu).`,
            "Klik Save dan tekan 'Semak Pengesahan DNS'.",
          ],
  },
  {
    key: "godaddy",
    label: "GoDaddy",
    steps: (ip, cname, domain, isApex) =>
      isApex
        ? [
            "Log masuk ke akaun GoDaddy → My Products → Domains.",
            `Klik DNS / Manage DNS di sebelah ${domain}.`,
            `Di bahagian DNS Records, sunting rekod A (Name: @) kepada IP '${ip}' dan padam rekod A '@' lama yang bercanggah (cth. Parked).`,
            `Sunting atau tambah rekod CNAME (Name: www) menghala ke '${cname}'.`,
            "Klik Save dan tunggu 10–60 minit, kemudian tekan 'Semak Pengesahan DNS'.",
          ]
        : [
            "Log masuk ke GoDaddy → Manage DNS pada domain utama anda.",
            `Klik Add → Type: CNAME, Name: ${domain.split(".")[0]}, Value: ${cname}.`,
            "Klik Save dan klik 'Semak Pengesahan DNS' selepas 10–30 minit.",
          ],
  },
  {
    key: "namecheap",
    label: "Namecheap",
    steps: (ip, cname, domain, isApex) =>
      isApex
        ? [
            "Log masuk ke dashboard Namecheap → Domain List.",
            `Klik butang Manage di sebelah ${domain} dan pilih tab Advanced DNS.`,
            `Klik Add New Record → A Record, Host: @, Value: ${ip}, TTL: Automatic.`,
            `Klik Add New Record → CNAME Record, Host: www, Value: ${cname}, TTL: Automatic.`,
            "Padam sebarang rekod 'Parking Page' lama yang menggunakan Host @ atau www.",
            "Klik tanda simpan (✓), tunggu 5–30 minit, kemudian tekan 'Semak Pengesahan DNS'.",
          ]
        : [
            "Log masuk ke Namecheap → Domain List → Manage → Advanced DNS.",
            `Klik Add New Record → CNAME Record, Host: ${domain.split(".")[0]}, Value: ${cname}.`,
            "Simpan perubahan dan tekan 'Semak Pengesahan DNS'.",
          ],
  },
];

function formatPlanLabel(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (key === "pro" || key === "professional") return "GOSME Suite (Pro)";
  if (key === "grow") return "Grow";
  if (key === "elite" || key === "business") return "Elite";
  return "Starter (Percuma)";
}

function CopyButton({ value, label = "Salin" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard denial */
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111827] transition hover:bg-[#F3F4F6]"
    >
      {copied ? (
        <>
          <Check size={12} className="text-[#0B7A5C]" aria-hidden="true" />
          Disalin
        </>
      ) : (
        <>
          <Copy size={12} aria-hidden="true" />
          {label}
        </>
      )}
    </button>
  );
}

export function DomainsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab: "subdomain" | "custom" = location.pathname.endsWith("/custom")
    ? "custom"
    : "subdomain";

  const [data, setData] = useState<DomainsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  // Subdomain editor states
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [slugDraft, setSlugDraft] = useState("");
  const [slugCheck, setSlugCheck] = useState<SubdomainAvailabilityResponse | null>(null);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [savingSlug, setSavingSlug] = useState(false);

  // Custom Domain form states
  const [dnsProvider, setDnsProvider] = useState<DomainDnsProvider>("cloudflare");
  const [newDomain, setNewDomain] = useState("");
  const [targetProjectId, setTargetProjectId] = useState("");
  const [addingDomain, setAddingDomain] = useState(false);

  // Per-domain interaction states
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openGuideIds, setOpenGuideIds] = useState<Record<string, boolean>>({});
  const [guideRegistrar, setGuideRegistrar] = useState<RegistrarKey>("exabytes");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDomainsOverview();
      setData(res);
      if (!targetProjectId && res.projects[0]) {
        const firstPub = res.projects.find((p) => p.publication?.published) ?? res.projects[0];
        if (firstPub) setTargetProjectId(firstPub.project_id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuatkan maklumat domain.");
    } finally {
      setLoading(false);
    }
  }, [targetProjectId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const primaryProject = useMemo<DomainProjectItem | null>(() => {
    if (!data?.projects.length) return null;
    return data.projects.find((p) => p.publication?.published) ?? data.projects[0] ?? null;
  }, [data]);

  const primaryUrl = primaryProject?.publication?.published
    ? primaryProject.publication.site_url
    : null;
  const primaryHostLabel = primaryProject?.publication?.published
    ? `${primaryProject.publication.slug}.${primaryProject.publication.parent_host}`
    : `namakedai.${data?.parent_host ?? "gosme.my"}`;

  const publishedCount = useMemo(
    () => (data?.projects ?? []).filter((p) => p.publication?.published).length,
    [data],
  );
  const customUsed = data?.custom_domains.length ?? 0;
  const customMax = data?.limits.max_custom_domains ?? 0;
  const customAllowed = customMax > 0;

  function startEditSubdomain(project: DomainProjectItem) {
    setEditingProjectId(project.project_id);
    setSlugDraft(project.publication?.slug ?? "");
    setSlugCheck(null);
    setError(null);
    setNotice(null);
  }

  async function handleCheckSlug() {
    if (!editingProjectId || !slugDraft.trim()) return;
    setCheckingSlug(true);
    setError(null);
    try {
      const res = await checkSubdomainAvailability(slugDraft.trim(), editingProjectId);
      setSlugCheck(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyemak subdomain.");
    } finally {
      setCheckingSlug(false);
    }
  }

  async function handleSaveSubdomain(project: DomainProjectItem) {
    const releaseId = project.publication?.active_release_id ?? project.latest_release_id;
    if (!releaseId) {
      setError("Projek ini belum mempunyai versi janaan untuk diterbitkan. Jana laman web dahulu di Penjana AI.");
      return;
    }
    const cleanSlug = slugDraft.trim().toLowerCase();
    if (!cleanSlug) return;
    setSavingSlug(true);
    setError(null);
    setNotice(null);
    try {
      const res = await updateProjectSubdomain(project.project_id, cleanSlug, releaseId);
      setNotice(`Subdomain dikemas kini! Laman anda kini live di ${res.urls.site_url}`);
      setEditingProjectId(null);
      setSlugCheck(null);
      await loadOverview();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menukar subdomain.");
    } finally {
      setSavingSlug(false);
    }
  }

  async function handleAddCustomDomain(e: FormEvent) {
    e.preventDefault();
    if (!newDomain.trim() || !targetProjectId) return;
    setAddingDomain(true);
    setError(null);
    setNotice(null);
    try {
      const res = await createCustomDomain({
        domain: newDomain.trim(),
        project_id: targetProjectId,
        dns_provider: dnsProvider,
      });
      setNewDomain("");
      setNotice(res.message);
      setOpenGuideIds((prev) => ({ ...prev, [res.domain.id]: res.domain.status !== "active" }));
      if (dnsProvider === "cloudflare") {
        setGuideRegistrar("cloudflare");
      }
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyambungkan domain.");
    } finally {
      setAddingDomain(false);
    }
  }

  async function handleVerifyDomain(record: TenantCustomDomainRecord) {
    setVerifyingId(record.id);
    setError(null);
    setNotice(null);
    try {
      const res = await verifyCustomDomain(record.id);
      if (res.verified) {
        setNotice(res.message);
      } else {
        setError(res.message);
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              custom_domains: prev.custom_domains.map((d) => (d.id === res.domain.id ? res.domain : d)),
            }
          : prev,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyemak DNS domain.");
    } finally {
      setVerifyingId(null);
    }
  }

  async function handleChangeDomainProject(record: TenantCustomDomainRecord, nextProjectId: string) {
    setError(null);
    setNotice(null);
    try {
      const res = await updateCustomDomain(record.id, { project_id: nextProjectId });
      setData((prev) =>
        prev
          ? {
              ...prev,
              custom_domains: prev.custom_domains.map((d) => (d.id === res.domain.id ? res.domain : d)),
            }
          : prev,
      );
      setNotice(`Haluan domain ${record.domain} telah dikemas kini.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menukar laman sasaran.");
    }
  }

  async function handleDeleteDomain(record: TenantCustomDomainRecord) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Padam sambungan domain "${record.domain}" daripada akaun GOSME anda?`)
    ) {
      return;
    }
    setDeletingId(record.id);
    setError(null);
    setNotice(null);
    try {
      await deleteCustomDomain(record.id);
      setNotice(`Domain ${record.domain} telah dipadam.`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              custom_domains: prev.custom_domains.filter((d) => d.id !== record.id),
            }
          : prev,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memadam domain.");
    } finally {
      setDeletingId(null);
    }
  }

  const pageTitle = activeTab === "custom" ? "Urus Domain — Custom Domain" : "Urus Domain — Sub Domain";

  return (
    <StudioShell title={pageTitle} hidePageTitle>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111827] sm:text-[1.75rem]">
              Urus Domain
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Urus alamat subdomain percuma <strong>.gosme.my</strong> dan sambungkan domain jenama
              sendiri lengkap dengan SSL automatik.
            </p>
            <div className="mt-3 h-1 w-10 rounded-full bg-[#0B7A5C]" />
          </div>
          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={loading}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3.5 text-xs font-semibold text-[#111827] transition hover:bg-[#F5F4F0] disabled:opacity-60"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Muat Semula
          </button>
        </div>

        {/* Hero Banner Card (cloned from reference Screenshot 2) */}
        <section
          aria-label="Alamat Utama Anda"
          className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0B2D63] via-[#0B3D54] to-[#0B7A5C] p-6 text-white shadow-[0_18px_42px_rgba(11,45,99,0.22)] sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 size-72 rounded-full bg-emerald-300/20 blur-3xl"
          />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-emerald-200 uppercase">
                <Globe size={13} aria-hidden="true" />
                Alamat Utama Anda
              </span>
              <h2 className="mt-2 break-all text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {primaryHostLabel}
              </h2>
              <p className="mt-2 max-w-xl text-xs leading-5 text-blue-100/90 sm:text-sm">
                {primaryUrl
                  ? "Ini alamat utama laman anda. Semua halaman diterbitkan dari sini — percuma, selamanya, dengan SSL automatik tanpa perlu setup."
                  : "Terbitkan laman pertama anda untuk mengaktifkan alamat subdomain percuma .gosme.my dengan SSL automatik."}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {primaryUrl ? (
                  <a
                    href={primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#B4F03C] px-5 text-xs font-extrabold text-[#0B2214] shadow-sm transition hover:bg-[#c5f85b]"
                  >
                    Lawati Laman
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    to="/wizard?new=1"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#B4F03C] px-5 text-xs font-extrabold text-[#0B2214] shadow-sm transition hover:bg-[#c5f85b]"
                  >
                    <Plus size={14} aria-hidden="true" />
                    Bina Website Pertama
                  </Link>
                )}

                {primaryUrl ? (
                  <CopyButton value={primaryUrl} label="Salin Pautan" />
                ) : null}

                <Link
                  to="/wizard?new=1"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  <Plus size={14} aria-hidden="true" />
                  Tambah Laman
                </Link>

                <button
                  type="button"
                  onClick={() => setShowHelp((v) => !v)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  <HelpCircle size={14} aria-hidden="true" />
                  Apa itu semua ini?
                </button>
              </div>
            </div>

            <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 px-5 py-4 text-left backdrop-blur-xs sm:text-right">
              <p className="text-[10px] font-bold tracking-[0.12em] text-emerald-200 uppercase">
                Pelan Semasa
              </p>
              <p className="mt-1 text-base font-extrabold text-white">
                {formatPlanLabel(data?.plan_code ?? "starter")}
              </p>
              <p className="mt-1 text-[11px] text-blue-100/85">
                Subdomain: {publishedCount}/{data?.limits.max_subdomains ?? 1} · Custom:{" "}
                {customUsed}/{customMax}
              </p>
            </div>
          </div>
        </section>

        {/* Explainer Drawer */}
        {showHelp ? (
          <section className="grid gap-4 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-5 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-bold text-[#1E3A8A]">1. Sub Domain (.gosme.my)</h3>
              <p className="mt-1 text-xs leading-5 text-[#1E40AF]">
                Alamat percuma yang terus aktif selepas anda menerbitkan laman (contoh:{" "}
                <strong>kedaisaya.gosme.my</strong>). Tidak perlu beli domain atau ubah sebarang
                tetapan DNS.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F3F30]">2. Custom Domain (.com / .com.my)</h3>
              <p className="mt-1 text-xs leading-5 text-[#065F46]">
                Sambungkan domain jenama sendiri (contoh: <strong>kedaisaya.com</strong> atau{" "}
                <strong>www.kedaisaya.com.my</strong>) ke laman GOSME anda. Sijil keselamatan SSL
                (HTTPS) dipasang secara automatik selepas DNS disahkan.
              </p>
            </div>
          </section>
        ) : null}

        {/* 2 Visual Submenu Cards (cloned from reference Screenshot 2) */}
        <div
          role="tablist"
          aria-label="Submenu Urus Domain"
          className="grid gap-4 sm:grid-cols-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "subdomain"}
            onClick={() => navigate("/studio/domain/subdomain")}
            className={cx(
              "group flex cursor-pointer items-start justify-between gap-4 rounded-2xl border bg-white p-5 text-left transition",
              activeTab === "subdomain"
                ? "border-[#0B7A5C] ring-2 ring-[#0B7A5C]/25 shadow-sm"
                : "border-[#E5E3DC] hover:border-[#0B7A5C]/50",
            )}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="grid size-10 place-items-center rounded-xl bg-[#EEF2FF] text-[#1D4ED8]">
                  <Globe size={19} aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#166534] uppercase">
                  Percuma · Aktif
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-[#111827]">Sub Domain</h3>
              <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                Alamat rasmi <strong>*.{data?.parent_host ?? "gosme.my"}</strong> — aktif serta-merta
                tanpa konfigurasi DNS.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-bold text-[#374151]">
              {publishedCount} Aktif
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "custom"}
            onClick={() => navigate("/studio/domain/custom")}
            className={cx(
              "group flex cursor-pointer items-start justify-between gap-4 rounded-2xl border bg-white p-5 text-left transition",
              activeTab === "custom"
                ? "border-[#0B7A5C] ring-2 ring-[#0B7A5C]/25 shadow-sm"
                : "border-[#E5E3DC] hover:border-[#0B7A5C]/50",
            )}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="grid size-10 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                  <Link2 size={19} aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0F6B54] uppercase">
                  {customAllowed ? "SSL Auto" : "Grow / Pro"}
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-[#111827]">Custom Domain</h3>
              <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                Sambung domain jenama sendiri (<strong>.com / .com.my</strong>) lengkap panduan
                step-by-step.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-bold text-[#374151]">
              {customUsed}/{customMax}
            </span>
          </button>
        </div>

        {error ? <Alert tone="danger">{error}</Alert> : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}

        {/* SUBMENU 1: SUB DOMAIN */}
        {activeTab === "subdomain" ? (
          <div className="space-y-5">
            <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">Senarai Sub Domain Laman Anda</h2>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Semak status atau tukar nama subdomain projek anda pada bila-bila masa.
                  </p>
                </div>
                <span className="rounded-full bg-[#EDF7F2] px-3 py-1 text-[11px] font-bold text-[#0B7A5C]">
                  {publishedCount} / {data?.limits.max_subdomains ?? 1} digunakan
                </span>
              </div>

              {loading && !data ? (
                <div className="mt-5 space-y-3" aria-busy="true">
                  <div className="h-16 animate-pulse rounded-xl bg-[#F3F2EC]" />
                  <div className="h-16 animate-pulse rounded-xl bg-[#F3F2EC]" />
                </div>
              ) : (data?.projects ?? []).length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-8 text-center">
                  <Globe size={28} className="mx-auto text-[#9CA3AF]" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-[#111827]">Tiada projek laman web lagi</p>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Bina laman web pertama anda untuk mendapatkan subdomain percuma .gosme.my.
                  </p>
                  <Link
                    to="/wizard?new=1"
                    className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F6B54] px-4 text-xs font-bold text-white hover:bg-[#095640]"
                  >
                    <Plus size={14} aria-hidden="true" />
                    Bina Website Sekarang
                  </Link>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {(data?.projects ?? []).map((proj) => {
                    const pub = proj.publication;
                    const isPublished = Boolean(pub?.published && pub?.slug);
                    const isEditing = editingProjectId === proj.project_id;
                    const fullHost = isPublished
                      ? `${pub?.slug}.${pub?.parent_host}`
                      : `belum-diterbitkan.${data?.parent_host ?? "gosme.my"}`;

                    return (
                      <article
                        key={proj.project_id}
                        className="rounded-xl border border-[#E5E3DC] bg-[#FCFCFB] p-4"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate text-sm font-bold text-[#111827]">
                                {proj.display_name}
                              </h3>
                              <span
                                className={cx(
                                  "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                                  isPublished
                                    ? "bg-[#DCFCE7] text-[#166534]"
                                    : "bg-[#FEF3C7] text-[#92400E]",
                                )}
                              >
                                {isPublished ? "Aktif & Live" : "Belum Terbit"}
                              </span>
                            </div>
                            <p className="mt-1 break-all font-mono text-xs text-[#0F6B54]">
                              {isPublished ? `https://${fullHost}` : fullHost}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {isPublished && pub?.site_url ? (
                              <>
                                <a
                                  href={pub.site_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0F6B54] px-3 text-[11px] font-bold text-white hover:bg-[#095640]"
                                >
                                  Lawati <ExternalLink size={11} aria-hidden="true" />
                                </a>
                                <CopyButton value={pub.site_url} />
                              </>
                            ) : null}
                            <button
                              type="button"
                              onClick={() =>
                                isEditing ? setEditingProjectId(null) : startEditSubdomain(proj)
                              }
                              className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-[#D1D5DB] bg-white px-3 text-[11px] font-semibold text-[#111827] hover:bg-[#F3F4F6]"
                            >
                              {isEditing ? "Tutup" : isPublished ? "Tukar Subdomain" : "Pilih Subdomain"}
                            </button>
                          </div>
                        </div>

                        {isEditing ? (
                          <div className="mt-4 space-y-3 border-t border-[#E5E3DC] pt-4">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                              <div className="flex flex-1 items-center overflow-hidden rounded-xl border border-[#CBD5E1] bg-white focus-within:border-[#0B7A5C]">
                                <input
                                  type="text"
                                  value={slugDraft}
                                  onChange={(e) => {
                                    setSlugDraft(
                                      e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                                    );
                                    setSlugCheck(null);
                                  }}
                                  placeholder="contoh: kedaisaya"
                                  className="h-10 min-w-0 flex-1 px-3 text-sm font-medium text-[#111827] focus:outline-none"
                                />
                                <span className="border-l border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5 font-mono text-xs text-[#475569]">
                                  .{data?.parent_host ?? "gosme.my"}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => void handleCheckSlug()}
                                disabled={checkingSlug || slugDraft.trim().length < 3}
                                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-[#0B7A5C]/40 bg-[#EDF7F2] px-4 text-xs font-bold text-[#0F6B54] hover:bg-[#DCF2E8] disabled:opacity-50"
                              >
                                {checkingSlug ? "Menyemak…" : "Semak Nama"}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleSaveSubdomain(proj)}
                                disabled={
                                  savingSlug ||
                                  slugDraft.trim().length < 3 ||
                                  slugCheck?.available === false
                                }
                                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-[#0F6B54] px-4 text-xs font-bold text-white hover:bg-[#095640] disabled:opacity-50"
                              >
                                {savingSlug ? "Menyimpan…" : "Simpan & Terbit"}
                              </button>
                            </div>

                            {slugCheck ? (
                              <p
                                className={cx(
                                  "text-xs font-semibold",
                                  slugCheck.available ? "text-[#166534]" : "text-red-600",
                                )}
                              >
                                {slugCheck.available ? "✓ " : "✕ "}
                                {slugCheck.message}
                              </p>
                            ) : (
                              <p className="text-[11px] text-[#6B7280]">
                                Gunakan huruf kecil (a-z), nombor (0-9) dan tanda sempang (-).
                                Minimum 3 aksara.
                              </p>
                            )}
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 3-Step Subdomain Guide */}
            <section className="rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2]/60 p-5 sm:p-6">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F3F30]">
                <BookOpen size={16} aria-hidden="true" />
                Panduan Ringkas: Cara Guna Sub Domain Percuma
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {[
                  {
                    step: "01",
                    title: "Pilih Nama Ringkas & Mudah Ingat",
                    desc: "Gunakan nama jenama atau kedai anda tanpa jarak (contoh: kopiklasik.gosme.my).",
                  },
                  {
                    step: "02",
                    title: "Semak Ketersediaan & Simpan",
                    desc: "Klik 'Semak Nama' untuk pastikan belum digunakan orang lain, kemudian 'Simpan & Terbit'.",
                  },
                  {
                    step: "03",
                    title: "SSL & CDN Aktif Automatik",
                    desc: "Alamat HTTPS terus aktif serta-merta melalui Edge Cloudflare tanpa perlu setup DNS.",
                  },
                ].map((item) => (
                  <div key={item.step} className="rounded-xl border border-[#CBE7D9] bg-white p-4">
                    <span className="text-[11px] font-black text-[#0B7A5C]">LANGKAH {item.step}</span>
                    <p className="mt-1 text-xs font-bold text-[#111827]">{item.title}</p>
                    <p className="mt-1 text-[11px] leading-5 text-[#6B7280]">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          /* SUBMENU 2: CUSTOM DOMAIN (cloned from reference Screenshots 3–6) */
          <div className="space-y-5">
            {!customAllowed && !loading ? (
              <section className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-amber-900">
                    Custom Domain Eksklusif untuk Pelan Grow, GOSME Suite (Pro) &amp; Elite
                  </p>
                  <p className="mt-1 text-xs text-amber-800">
                    Pelan Starter (Percuma) menyertakan subdomain percuma{" "}
                    <strong>.gosme.my</strong>. Naik taraf untuk menyambung domain jenama sendiri
                    seperti <strong>kedaisaya.com</strong>.
                  </p>
                </div>
                <Link
                  to="/studio/langganan"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#0F6B54] px-5 text-xs font-bold text-white hover:bg-[#095640]"
                >
                  Naik Taraf Pelan
                </Link>
              </section>
            ) : null}

            {/* Langkah 1 + Langkah 2 Card */}
            <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">Domain Sendiri</h2>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Ada domain sendiri? Sambungkan ke laman GOSME anda. Pelanggan nampak nama
                    jenama anda bersama SSL HTTPS percuma.
                  </p>
                </div>
                <span className="rounded-full bg-[#F3F4F6] px-3 py-1 text-[11px] font-bold text-[#374151]">
                  Slot: {customUsed} / {customMax}
                </span>
              </div>

              {/* Langkah 1: 2 DNS Management Options */}
              <div className="mt-5">
                <p className="text-xs font-bold text-[#111827]">
                  Langkah 1: Pilih Laluan Pengurusan DNS (2 Pilihan)
                </p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDnsProvider("cloudflare");
                      setGuideRegistrar("cloudflare");
                    }}
                    className={cx(
                      "flex cursor-pointer flex-col gap-1.5 rounded-xl border p-4 text-left transition",
                      dnsProvider === "cloudflare"
                        ? "border-[#2563EB] bg-[#EFF6FF] ring-2 ring-[#2563EB]/20"
                        : "border-[#E5E3DC] bg-white hover:border-[#94A3B8]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-bold text-[#111827]">
                        <Cloud size={17} className="text-[#F97316]" aria-hidden="true" />
                        Cloudflare
                      </span>
                      <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#166534]">
                        Disyorkan
                      </span>
                    </div>
                    <p className="text-[11px] leading-5 text-[#4B5563]">
                      Paling pantas, perlindungan SSL automatik &amp; kelajuan Global CDN. Sesuai
                      untuk semua pendaftar (Exabytes, Shinjiru, GoDaddy, Namecheap).
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDnsProvider("registrar_dns");
                      setGuideRegistrar("exabytes");
                    }}
                    className={cx(
                      "flex cursor-pointer flex-col gap-1.5 rounded-xl border p-4 text-left transition",
                      dnsProvider === "registrar_dns"
                        ? "border-[#0B7A5C] bg-[#EDF7F2] ring-2 ring-[#0B7A5C]/20"
                        : "border-[#E5E3DC] bg-white hover:border-[#94A3B8]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-bold text-[#111827]">
                        <ShieldCheck size={17} className="text-[#0B7A5C]" aria-hidden="true" />
                        DNS Pendaftar Sedia Ada
                      </span>
                      <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[10px] font-bold text-[#4B5563]">
                        Terus
                      </span>
                    </div>
                    <p className="text-[11px] leading-5 text-[#4B5563]">
                      Kekalkan nameserver asal di Exabytes, Shinjiru, GoDaddy atau Namecheap — hanya
                      tambah rekod A ({data?.target_ip ?? "51.79.170.224"}) &amp; CNAME.
                    </p>
                  </button>
                </div>
              </div>

              {/* Langkah 2: Domain Input + Target Project */}
              <form onSubmit={(e) => void handleAddCustomDomain(e)} className="mt-5">
                <p className="text-xs font-bold text-[#111827]">
                  Langkah 2: Masukkan Nama Domain Sendiri
                </p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-12">
                  <input
                    type="text"
                    required
                    disabled={!customAllowed || addingDomain}
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="cth: kedaisaya.com atau shop.kedaisaya.com.my"
                    className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0B7A5C] focus:outline-none disabled:bg-[#F3F4F6] sm:col-span-5"
                  />
                  <select
                    disabled={!customAllowed || addingDomain || (data?.projects.length ?? 0) === 0}
                    value={targetProjectId}
                    onChange={(e) => setTargetProjectId(e.target.value)}
                    className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#111827] focus:border-[#0B7A5C] focus:outline-none disabled:bg-[#F3F4F6] sm:col-span-4"
                  >
                    {(data?.projects ?? []).length === 0 ? (
                      <option value="">Tiada projek laman web</option>
                    ) : (
                      (data?.projects ?? []).map((p) => (
                        <option key={p.project_id} value={p.project_id}>
                          Hala ke: {p.display_name}
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    type="submit"
                    disabled={
                      !customAllowed ||
                      addingDomain ||
                      !newDomain.trim() ||
                      !targetProjectId ||
                      customUsed >= customMax
                    }
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-5 text-xs font-bold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-3"
                  >
                    <Plus size={15} aria-hidden="true" />
                    {addingDomain ? "Menyambung…" : "Sambung Domain"}
                  </button>
                </div>
              </form>
            </section>

            {/* Connected Custom Domains List */}
            <div className="space-y-4">
              {(data?.custom_domains ?? []).map((record) => {
                const isActive = record.status === "active";
                const guideOpen = openGuideIds[record.id] ?? !isActive;
                const activeGuide =
                  REGISTRAR_GUIDES.find((g) => g.key === guideRegistrar) ?? REGISTRAR_GUIDES[0];

                return (
                  <article
                    key={record.id}
                    className="overflow-hidden rounded-2xl border border-[#E5E3DC] bg-white shadow-xs"
                  >
                    {/* Card Header */}
                    <div className="flex flex-col gap-3 border-b border-[#F1F5F9] p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-all text-base font-extrabold text-[#111827]">
                            {record.domain}
                          </h3>
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#166534]">
                              <CheckCircle2 size={12} aria-hidden="true" />
                              Disahkan &amp; Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
                              <Clock size={12} aria-hidden="true" />
                              Menunggu Pengesahan DNS
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[10px] font-bold text-[#C2410C]">
                            {record.dns_provider === "cloudflare" ? "Cloudflare" : "DNS Pendaftar"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isActive ? (
                          <a
                            href={`https://${record.domain}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0F6B54] px-3 text-[11px] font-bold text-white hover:bg-[#095640]"
                          >
                            Lawati <ExternalLink size={11} aria-hidden="true" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled={verifyingId === record.id}
                            onClick={() => void handleVerifyDomain(record)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F6B54] px-3 text-[11px] font-bold text-white hover:bg-[#095640] disabled:opacity-60"
                          >
                            <RefreshCw
                              size={12}
                              className={verifyingId === record.id ? "animate-spin" : ""}
                              aria-hidden="true"
                            />
                            {verifyingId === record.id ? "Menyemak…" : "Semak Pengesahan DNS"}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={deletingId === record.id}
                          onClick={() => void handleDeleteDomain(record)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          Padam
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4 p-5">
                      {isActive ? (
                        <div className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-xs text-[#166534]">
                          <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                          <p>
                            Domain ini aktif dan disahkan. Semua trafik dan sijil SSL (HTTPS)
                            diuruskan secara automatik oleh pelayan GOSME.
                          </p>
                        </div>
                      ) : (
                        <>
                          {/* Blue DNS Setup Box (cloned from Screenshot 3 & 6) */}
                          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
                            <p className="flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A]">
                              <Sparkles size={14} aria-hidden="true" />
                              Tetapkan Rekod DNS di Pendaftar Domain Anda
                            </p>
                            <p className="mt-1 text-[11px] leading-5 text-[#1E40AF]">
                              Buka panel kawalan pendaftar tempat anda beli{" "}
                              <strong>{record.domain}</strong> (cth: Exabytes, Shinjiru, Cloudflare,
                              GoDaddy, Namecheap) dan masukkan rekod di bawah:
                            </p>

                            <div className="mt-3 space-y-2.5">
                              {record.dns_instructions.map((ins) => (
                                <div
                                  key={`${ins.type}-${ins.host}`}
                                  className="flex flex-col gap-2 rounded-xl border border-[#DBEAFE] bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                      <span className="rounded bg-[#1E3A8A] px-2 py-0.5 font-mono font-bold text-white">
                                        {ins.type}
                                      </span>
                                      <span className="font-semibold text-[#334155]">
                                        Host: <code className="font-mono text-[#0F172A]">{ins.host}</code>
                                      </span>
                                      <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                                        {ins.required ? "Wajib" : "Pilihan"}
                                      </span>
                                    </div>
                                    <p className="break-all font-mono text-xs font-bold text-[#0F172A]">
                                      {ins.value}
                                    </p>
                                    <p className="text-[11px] text-[#64748B]">{ins.note}</p>
                                  </div>
                                  <CopyButton value={ins.value} />
                                </div>
                              ))}
                            </div>
                          </div>

                          {record.last_dns_check ? (
                            <div className="flex items-start gap-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[11px] text-[#374151]">
                              <AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
                              <div className="space-y-1">
                                <p className="font-semibold text-[#111827]">
                                  {record.last_dns_check.message}
                                </p>
                                <p className="text-[#6B7280]">
                                  Dikesan A:{" "}
                                  <code>
                                    {record.last_dns_check.observed_a.length
                                      ? record.last_dns_check.observed_a.join(", ")
                                      : "tiada"}
                                  </code>{" "}
                                  · CNAME:{" "}
                                  <code>
                                    {record.last_dns_check.observed_cname.length
                                      ? record.last_dns_check.observed_cname.join(", ")
                                      : "tiada"}
                                  </code>
                                </p>
                              </div>
                            </div>
                          ) : null}

                          {/* Green Expandable Step-by-Step Registrar Guide */}
                          <div className="overflow-hidden rounded-xl border border-[#86EFAC] bg-[#F0FDF4]">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenGuideIds((prev) => ({ ...prev, [record.id]: !guideOpen }))
                              }
                              className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left text-xs font-bold text-[#166534]"
                            >
                              <span className="inline-flex items-center gap-2">
                                <BookOpen size={15} aria-hidden="true" />
                                Panduan Langkah-Demi-Langkah Mengikut Registrar (Exabytes, Shinjiru,
                                Cloudflare, GoDaddy, Namecheap)
                              </span>
                              {guideOpen ? (
                                <ChevronUp size={15} aria-hidden="true" />
                              ) : (
                                <ChevronDown size={15} aria-hidden="true" />
                              )}
                            </button>

                            {guideOpen ? (
                              <div className="border-t border-[#BBF7D0] bg-white p-4">
                                <div className="flex flex-wrap gap-1.5">
                                  {REGISTRAR_GUIDES.map((g) => (
                                    <button
                                      key={g.key}
                                      type="button"
                                      onClick={() => setGuideRegistrar(g.key)}
                                      className={cx(
                                        "cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold transition",
                                        guideRegistrar === g.key
                                          ? "bg-[#0F6B54] text-white"
                                          : "border border-[#D1D5DB] bg-[#F9FAFB] text-[#374151] hover:bg-[#F3F4F6]",
                                      )}
                                    >
                                      {g.label}
                                    </button>
                                  ))}
                                </div>
                                <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-5 text-[#1F2937]">
                                  {activeGuide
                                    .steps(
                                      data?.target_ip ?? "51.79.170.224",
                                      data?.target_cname ?? "custom.gosme.my",
                                      record.domain,
                                      record.is_apex,
                                    )
                                    .map((step, i) => (
                                      <li key={i}>{step}</li>
                                    ))}
                                </ol>
                                <p className="mt-3 text-[11px] text-[#6B7280]">
                                  Propagasi DNS biasanya mengambil masa 5–30 minit (sehingga 24 jam
                                  bergantung pada pendaftar domain).
                                </p>
                              </div>
                            ) : null}
                          </div>
                        </>
                      )}

                      {/* Target Project Switcher */}
                      <div className="flex flex-wrap items-center gap-3 border-t border-[#F1F5F9] pt-3 text-xs">
                        <span className="font-semibold text-[#6B7280]">Menghala ke laman:</span>
                        <select
                          value={record.project_id}
                          onChange={(e) => void handleChangeDomainProject(record, e.target.value)}
                          className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-semibold text-[#111827] focus:border-[#0B7A5C] focus:outline-none"
                        >
                          {(data?.projects ?? []).map((p) => (
                            <option key={p.project_id} value={p.project_id}>
                              {p.display_name}
                            </option>
                          ))}
                        </select>
                        {record.target_site_url ? (
                          <span className="font-mono text-[11px] text-[#6B7280]">
                            ({record.target_site_url})
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}

              {(data?.custom_domains ?? []).length === 0 ? (
                <section className="rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-[#166534]">
                    <BookOpen size={16} aria-hidden="true" />
                    Panduan Langkah-Demi-Langkah Mengikut Registrar
                  </h3>
                  <p className="mt-1 text-xs text-[#166534]/90">
                    Pilih pendaftar domain anda untuk lihat langkah penyambungan ke GOSME:
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {REGISTRAR_GUIDES.map((g) => (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => setGuideRegistrar(g.key)}
                        className={cx(
                          "cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold transition",
                          guideRegistrar === g.key
                            ? "bg-[#0F6B54] text-white"
                            : "border border-[#86EFAC] bg-white text-[#166534] hover:bg-[#DCFCE7]",
                        )}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                  <ol className="mt-3 list-decimal space-y-2 rounded-xl border border-[#BBF7D0] bg-white p-4 pl-8 text-xs leading-5 text-[#1F2937]">
                    {(REGISTRAR_GUIDES.find((g) => g.key === guideRegistrar) ?? REGISTRAR_GUIDES[0])
                      .steps(
                        data?.target_ip ?? "51.79.170.224",
                        data?.target_cname ?? "custom.gosme.my",
                        "kedaisaya.com",
                        true,
                      )
                      .map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                  </ol>
                </section>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </StudioShell>
  );
}
