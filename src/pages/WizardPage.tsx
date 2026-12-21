import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { templates, templateCategories } from "../data/templates.ts";
import { cx } from "../lib/cx.ts";
import { IdentityApiError, laravelIdentityApiBase } from "../lib/identityApi.ts";
import {
  formatEntitlementApiMessage,
  wizardApiInfoBanner,
  wizardIntroParagraph,
  wizardSeoDescription,
} from "../lib/saasStudioEnvironment.ts";
import { generationStatusLabel, isGenerationInProgress, listProjects } from "../lib/projectApi.ts";
import { postOnboarding } from "../lib/identityApi.ts";
import {
  createGenerationRequestId,
  ensureWizardAttempt,
  markWizardAttemptSubmitted,
  setActiveProjectId,
  startNewWizardAttempt,
  type WizardAttempt,
} from "../lib/projectSession.ts";
import { createOrResumeWizardProject } from "../lib/wizardProjectFlow.ts";
import { startOrResumeDesignGeneration } from "../lib/wizardGenerationFlow.ts";
import { generateSuggestedSlug, validateSlug } from "../lib/slugHelper.ts";
import {
  MEDIA_SLOTS,
  STARTER_MAX_AI_IMAGES,
  countSelectedAiSlots,
  mapTemplateCategoryToMediaSlug,
  type MediaSlotId,
  type MediaSourceMode,
} from "../lib/mediaLibrary.ts";
import { Logo } from "../components/brand/Logo.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { Alert } from "../components/ui/Alert.tsx";
import { Button } from "../components/ui/Button.tsx";
import { Card } from "../components/ui/Card.tsx";
import { DemoBanner } from "../stitch/DemoBanner.tsx";
import { demoUser } from "../stitch/demo.ts";

const steps = [
  "Profil & Subdomain",
  "Pilihan Templat & Palet",
  "Hubungan & WhatsApp",
  "Semakan & Penjanaan AI",
] as const;

const palettes = [
  { id: "indigo", name: "GOSME Jade", swatch: "bg-gosme", description: "Elegan, profesional & segar" },
  { id: "amber", name: "Warm Terracotta", swatch: "bg-gosme-accent", description: "Mesra, artisanal & bertenaga" },
  { id: "emerald", name: "Midnight Navy", swatch: "bg-vivid-navy", description: "Korporat, eksklusif & kukuh" },
] as const;

const sectionOptions = [
  { id: "hero", label: "Hero & Pengenalan Utama", desc: "Tajuk memukau, butang tindakan & gambar utama" },
  { id: "services", label: "Perkhidmatan / Menu / Katalog", desc: "Senarai tawaran atau produk perniagaan anda" },
  { id: "story", label: "Kisah Perniagaan & Kelebihan", desc: "Latar belakang, pensijilan & testimoni pelanggan" },
  { id: "contact", label: "Lokasi, Waktu Operasi & Hubungan", desc: "Alamat cawangan, masa berniaga & nombor telefon" },
] as const;

export default function WizardPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const templateParam = params.get("templat") ?? params.get("template");
  const requested = templates.some((item) => item.id === templateParam)
    ? templateParam!
    : "food-restaurant";

  const [step, setStep] = useState(0);

  // Langkah 1: Profil & Subdomain
  const [business, setBusiness] = useState<string>(demoUser.business);
  const [tagline, setTagline] = useState<string>(demoUser.tagline);
  const [location, setLocation] = useState<string>(demoUser.location);
  const [servicesSummary, setServicesSummary] = useState<string>(
    "Menyediakan sajian tradisi Melayu warisan asli, sarapan pagi, makan tengah hari dan tempahan katering kenduri.",
  );
  const [slug, setSlug] = useState<string>(() => generateSuggestedSlug(demoUser.business));
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  // Langkah 2: Templat & Palet
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [templateId, setTemplateId] = useState(requested);
  const [palette, setPalette] = useState<(typeof palettes)[number]["id"]>("indigo");
  const [mediaMode, setMediaMode] = useState<MediaSourceMode>("ai_generate");
  const [aiImageSlots, setAiImageSlots] = useState<Record<MediaSlotId, boolean>>({
    hero: true,
    services: true,
    about: true,
  });

  // Langkah 3: Hubungan & WhatsApp & Seksyen
  const [phone, setPhone] = useState<string>(demoUser.phone);
  const [buttonText, setButtonText] = useState("Hubungi Kami / Tempah Sekarang");
  const [sections, setSections] = useState<Record<string, boolean>>({
    hero: true,
    services: true,
    story: true,
    contact: true,
  });

  const [draftNote, setDraftNote] = useState("");
  const [generating, setGenerating] = useState(false);
  const [starterLimitReached, setStarterLimitReached] = useState(false);
  const [flowError, setFlowError] = useState<string | null>(null);
  const [generationNote, setGenerationNote] = useState<string | null>(null);
  const generationInFlight = useRef(false);

  const [wizardAttempt, setWizardAttempt] = useState<WizardAttempt>(() =>
    typeof window === "undefined"
      ? { attemptId: "ssr", creationRequestId: "wpc-ssr", submitted: false }
      : ensureWizardAttempt(),
  );

  const apiConfigured = laravelIdentityApiBase().length > 0;

  useEffect(() => {
    if (!apiConfigured) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const [onboarding, projects] = await Promise.all([
          postOnboarding().catch(() => null),
          listProjects({ page: 1, perPage: 1 }).catch(() => null),
        ]);
        if (cancelled) return;
        const plan = (onboarding?.plan_code ?? "starter").toLowerCase();
        const isFreePlan = plan === "starter" || plan === "free";
        const projectCount = projects?.meta?.total ?? projects?.data?.length ?? 0;
        if (isFreePlan && projectCount >= 1) {
          setStarterLimitReached(true);
        }
      } catch {
        // fail open to avoid blocking legitimate users on transient errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiConfigured]);
  const wizardBanner = useMemo(() => wizardApiInfoBanner(), []);
  const forceNew = params.get("new") === "1";
  const resumeAttempt = params.get("resume") === "1";

  useEffect(() => {
    setWizardAttempt(ensureWizardAttempt({ forceNew, resume: resumeAttempt }));
  }, [forceNew, resumeAttempt]);

  useEffect(() => {
    if (templates.some((item) => item.id === templateParam)) {
      setTemplateId(templateParam!);
    }
  }, [templateParam]);

  // Kemas kini cadangan slug secara automatik jika pengguna belum mengeditnya secara manual
  function handleBusinessNameChange(newName: string) {
    setBusiness(newName);
    if (!isSlugManuallyEdited) {
      setSlug(generateSuggestedSlug(newName));
    }
  }

  const slugValidation = useMemo(() => validateSlug(slug), [slug]);
  const progress = Math.round(((step + 1) / steps.length) * 100);
  const chosen = useMemo(() => templates.find((item) => item.id === templateId) ?? templates[0], [templateId]);

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === "Semua") return templates;
    return templates.filter((t) => t.category === selectedCategory);
  }, [selectedCategory]);

  function saveDraft() {
    setDraftNote(
      apiConfigured
        ? "Draf borang disimpan pada pelayar ini. Projek dan penjanaan akan disimpan melalui API bila selesai."
        : "Draf kekal pada pelayar ini sehingga anda tutup tab. API belum dikonfigurasi.",
    );
  }

  function beginNewProjectSession() {
    const next = startNewWizardAttempt();
    setWizardAttempt(next);
    generationInFlight.current = false;
    setGenerating(false);
    setFlowError(null);
    setGenerationNote(null);
  }

  async function onNextOrSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFlowError(null);

    // Sekat ke langkah seterusnya jika slug tidak sah pada Langkah 1
    if (step === 0 && !slugValidation.valid) {
      setFlowError(slugValidation.error ?? "Sila pastikan subdomain perniagaan anda sah.");
      return;
    }

    if (step < steps.length - 1) {
      setStep((val) => val + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (!apiConfigured) {
      setFlowError("API Laravel belum dikonfigurasi pada build ini. Penjanaan sebenar tidak tersedia.");
      return;
    }

    if (generationInFlight.current) return;
    generationInFlight.current = true;
    setGenerating(true);

    try {
      let attempt = wizardAttempt;
      const projectResult = await createOrResumeWizardProject(attempt, {
        display_name: business.trim() || "Projek GOSME",
        selected_template_id: templateId,
      });
      attempt = projectResult.attempt;
      const projectId = projectResult.projectId;
      setWizardAttempt(attempt);

      const selectedPalette = palettes.find((item) => item.id === palette);
      const mediaCategory = mapTemplateCategoryToMediaSlug(chosen?.category);
      const activeAiSlots = MEDIA_SLOTS.filter((slot) => aiImageSlots[slot.id]).map((slot) => slot.label);
      const mediaSummary =
        mediaMode === "ai_generate"
          ? `Visual AI (OpenRouter WebP <200KB, maks ${STARTER_MAX_AI_IMAGES} gambar, simpan ke pustaka ${mediaCategory}): ${activeAiSlots.join(", ") || "tiada"}`
          : `Visual: Guna pustaka gambar industri (${mediaCategory})`;
      const combinedDescription = [
        tagline.trim(),
        servicesSummary.trim(),
        location.trim() ? `Lokasi: ${location.trim()}` : "",
        phone.trim() ? `WhatsApp: ${phone.trim()}` : "",
        selectedPalette ? `Palet Warna & Mood: ${selectedPalette.name} (${selectedPalette.description})` : "",
        mediaSummary,
        `Cadangan Subdomain: ${slug.trim().toLowerCase()}.gosme.my`,
      ]
        .filter(Boolean)
        .join(". ");

      const requestId = createGenerationRequestId(projectId);
      const authoritative = await startOrResumeDesignGeneration(projectId, requestId, {
        project_id: projectId,
        request_id: requestId,
        page_count: 1,
        package: "free",
        design_mode: "template_inspired",
        language: "ms",
        template_inspiration: {
          template_id: templateId,
          
          
        },
        business: {
          name: business.trim() || "Perniagaan",
          category: chosen?.businessCategorySlug || "general_business",
          description: combinedDescription.slice(0, 4000),
        },
      });

      let statusText = generationStatusLabel(authoritative);
      if (authoritative && isGenerationInProgress(authoritative.status)) {
        statusText += " Penjanaan sedang diproses di enjin AI GOSME.";
      }

      setGenerationNote(statusText);
      markWizardAttemptSubmitted(attempt, projectId);
      setWizardAttempt({ ...attempt, projectId, submitted: true });
      setActiveProjectId(projectId);

      navigate(`/studio/editor?project=${encodeURIComponent(projectId)}`, {
        state: {
          insert: `${business}: ${tagline}`,
          preferredSlug: slug.trim().toLowerCase(),
        },
      });
    } catch (error) {
      generationInFlight.current = false;
      setGenerating(false);
      if (error instanceof IdentityApiError) {
        setFlowError(formatEntitlementApiMessage(error.message, error.fieldErrors));
        return;
      }
      setFlowError("Ralat rangkaian semasa mencipta projek atau memulakan penjanaan AI.");
    }
  }

  return (
    <div className="fp-shell min-h-screen bg-fp-surface text-fp-ink">
      <Seo
        title="Wizard Onboarding & Konfigurasi"
        description={wizardSeoDescription(apiConfigured)}
        path="/wizard"
        noIndex
      />
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="rounded-lg" aria-label="gosme.my, halaman utama">
            <Logo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-gosme-soft px-2.5 py-0.5 text-xs font-semibold text-gosme">
              Pelan Starter (Percuma)
            </span>
            <p className="hidden text-sm font-medium text-muted sm:block">
              Langkah {step + 1} daripada {steps.length}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="cursor-pointer text-sm font-semibold text-gosme hover:text-gosme-dark"
              onClick={saveDraft}
            >
              Simpan draf
            </button>
            <button
              type="button"
              className="cursor-pointer text-sm font-semibold text-muted underline-offset-4 hover:underline"
              onClick={beginNewProjectSession}
            >
              Bermula semula
            </button>
          </div>
        </div>
      </header>

      <form
        className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_22rem]"
        onSubmit={onNextOrSubmit}
      >
        <div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-vivid-navy">
                {step === 0 && "Profil Perniagaan & Subdomain Percuma"}
                {step === 1 && "Pilih Templat Industri & Warna Jenama"}
                {step === 2 && "Hubungan WhatsApp & Struktur Seksyen"}
                {step === 3 && "Semakan Akhir & Pengesahan Penjanaan AI"}
              </h1>
              <p className="mt-1 text-sm text-fp-muted">{wizardIntroParagraph(apiConfigured)}</p>
            </div>
          </div>

          <div className="mt-4">
            {apiConfigured ? (
              wizardBanner.label || wizardBanner.body ? (
                <Alert tone="gosme" title={wizardBanner.label}>
                  {wizardBanner.body}
                </Alert>
              ) : null
            ) : (
              <DemoBanner />
            )}
          </div>

          {starterLimitReached ? (
            <Card padding="lg" className="mt-8 border-amber-300 bg-amber-50/70 shadow-card">
              <div className="space-y-3">
                <span className="inline-flex rounded-full bg-amber-200/80 px-3 py-1 text-xs font-bold text-amber-900">
                  Had Pelan Starter (Percuma)
                </span>
                <h2 className="text-xl font-bold text-vivid-navy">
                  Kuota 1 laman percuma pelan Starter anda telah digunakan
                </h2>
                <p className="text-sm text-slate-700">
                  Pelan Starter (RM0) membenarkan <strong>1 laman web &amp; 1 subdomain percuma</strong> sepanjang hayat.
                  Untuk membina laman web baharu, membuka <strong>20 gambar AI sebulan</strong>, dan menyambung
                  <strong> custom domain</strong>, sila naik taraf ke <strong>Pelan Grow</strong>.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to="/studio/langganan"
                    className="inline-flex items-center justify-center rounded-xl bg-gosme px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
                  >
                    Naik Taraf ke Pelan Grow
                  </Link>
                  <Link
                    to="/studio/laman"
                    className="inline-flex items-center justify-center rounded-xl border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-slate-50"
                  >
                    Lihat &amp; Sunting Laman Saya
                  </Link>
                </div>
              </div>
            </Card>
          ) : (
          <>

          {/* Bar Kemajuan */}
          <div className="mt-5">
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 ring-1 ring-line">
              <div
                className="h-full rounded-full bg-gosme transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-semibold text-muted">
              <span>{steps[step]}</span>
              <span className="vw-tabular-nums">{progress}% selesai</span>
            </div>
          </div>

          {/* Navigasi Langkah */}
          <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {steps.map((label, index) => (
              <li key={label}>
                <button
                  type="button"
                  aria-current={index === step ? "step" : undefined}
                  onClick={() => {
                    if (index < step || (index === 1 && slugValidation.valid)) {
                      setStep(index);
                    }
                  }}
                  className={cx(
                    "min-h-11 w-full cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all sm:text-sm",
                    index === step
                      ? "bg-gosme text-white shadow-xs ring-2 ring-gosme/20"
                      : index < step
                        ? "border border-gosme/30 bg-gosme-soft/40 text-gosme hover:bg-gosme-soft"
                        : "border border-line bg-white text-muted hover:bg-slate-50",
                  )}
                >
                  <span className="block text-[10px] uppercase opacity-80 sm:text-xs">Langkah {index + 1}</span>
                  <span className="truncate">{label}</span>
                </button>
              </li>
            ))}
          </ol>

          {/* LANGKAH 1: PROFIL & SUBDOMAIN */}
          {step === 0 ? (
            <fieldset className="mt-6 grid gap-5 rounded-2xl border border-line bg-white p-6 shadow-card">
              <legend className="px-1 text-base font-bold text-vivid-navy">
                Langkah 1: Maklumat Perniagaan & Subdomain
              </legend>

              {/* Nama Perniagaan */}
              <div>
                <label className="block text-sm font-semibold text-vivid-navy" htmlFor="wizard-bisnes">
                  Nama Perniagaan / Jenama Anda <span className="text-red-500">*</span>
                </label>
                <input
                  id="wizard-bisnes"
                  required
                  value={business}
                  onChange={(e) => handleBusinessNameChange(e.target.value)}
                  placeholder="Contoh: Restoran Selera Warisan"
                  className="mt-2 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-medium text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm"
                />
              </div>

              {/* Subdomain Input dengan Cadangan Automatik & Pilihan Edit Sendiri */}
              <div className="rounded-xl border border-gosme/30 bg-gosme-soft/20 p-4">
                <label className="block text-sm font-semibold text-vivid-navy" htmlFor="wizard-subdomain">
                  Subdomain Percuma Laman Web Anda <span className="text-red-500">*</span>
                </label>
                <p className="mt-1 text-xs text-fp-muted">
                  Setiap pelanggan menerima subdomain percuma selamanya di bawah <code className="text-gosme">.gosme.my</code>. Anda juga boleh menyambungkan Custom Domain kemudian.
                </p>
                <div className="mt-2.5 flex items-center rounded-xl border border-border-strong/80 bg-white px-3 py-1.5 shadow-xs focus-within:border-gosme focus-within:ring-2 focus-within:ring-gosme/20">
                  <span className="text-sm font-semibold text-muted select-none">https://</span>
                  <input
                    id="wizard-subdomain"
                    required
                    value={slug}
                    onChange={(e) => {
                      setIsSlugManuallyEdited(true);
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                    }}
                    placeholder="nama-perniagaan"
                    className="min-h-9 flex-1 bg-transparent px-1.5 text-base font-bold text-gosme-dark focus:outline-none sm:text-sm"
                  />
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700 select-none">
                    .gosme.my
                  </span>
                </div>
                {slugValidation.valid ? (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <span className="inline-block size-2 rounded-full bg-emerald-500" />
                    Subdomain sah: <span className="underline">https://{slug}.gosme.my</span>
                  </p>
                ) : (
                  <p className="mt-2 text-xs font-semibold text-rose-600">
                    {slugValidation.error}
                  </p>
                )}
              </div>

              {/* Tagline / Moto */}
              <div>
                <label className="block text-sm font-semibold text-vivid-navy" htmlFor="wizard-tagline">
                  Tagline / Moto Perniagaan
                </label>
                <input
                  id="wizard-tagline"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Contoh: Menyajikan Masakan Tradisi Asli Sejak 2012"
                  className="mt-2 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-normal text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm"
                />
              </div>

              {/* Penerangan Servis / Produk untuk AI */}
              <div>
                <label className="block text-sm font-semibold text-vivid-navy" htmlFor="wizard-servis">
                  Ringkasan Perkhidmatan & Keunikan Produk (Untuk AI)
                </label>
                <p className="mt-1 text-xs text-fp-muted">
                  AI akan menggunakan maklumat ini untuk membina teks pengenalan dan senarai tawaran di website anda.
                </p>
                <textarea
                  id="wizard-servis"
                  rows={3}
                  value={servicesSummary}
                  onChange={(e) => setServicesSummary(e.target.value)}
                  placeholder="Terangkan apa yang anda tawarkan kepada pelanggan..."
                  className="mt-2 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-normal text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm"
                />
              </div>

              {/* Lokasi / Cawangan */}
              <div>
                <label className="block text-sm font-semibold text-vivid-navy" htmlFor="wizard-lokasi">
                  Lokasi / Kawasan Perniagaan
                </label>
                <input
                  id="wizard-lokasi"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Bandar Baru Bangi, Selangor (atau Seluruh Malaysia)"
                  className="mt-2 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-normal text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm"
                />
              </div>
            </fieldset>
          ) : null}

          {/* LANGKAH 2: TEMPLAT INDUSTRI (20 TEMPLAT) & PALET WARNA */}
          {step === 1 ? (
            <fieldset className="mt-6 grid gap-6 rounded-2xl border border-line bg-white p-6 shadow-card">
              <legend className="px-1 text-base font-bold text-vivid-navy">
                Langkah 2: Pilih Templat Industri PKS Malaysia
              </legend>

              {/* Penapis Kategori */}
              <div>
                <p className="text-xs font-semibold text-muted uppercase">Saring mengikut industri:</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {templateCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={cx(
                        "rounded-lg px-3 py-1 text-xs font-semibold transition-all",
                        selectedCategory === cat
                          ? "bg-gosme text-white shadow-xs"
                          : "border border-line bg-slate-50 text-slate-700 hover:bg-slate-100",
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid 20 Templat */}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 max-h-[32rem] overflow-y-auto pr-1">
                {filteredTemplates.map((item) => {
                  const isSelected = templateId === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setTemplateId(item.id)}
                      className={cx(
                        "group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border p-3 transition-all",
                        isSelected
                          ? "border-gosme bg-gosme-soft/30 ring-2 ring-gosme/30"
                          : "border-line bg-white hover:border-gosme/40 hover:shadow-xs",
                      )}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-line/60 bg-slate-100">
                        <img
                          src={item.image}
                          alt={item.alt}
                          className="size-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute top-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-800 shadow-xs backdrop-blur-xs">
                          {item.category}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-sm text-vivid-navy">{item.name}</p>
                          <p className="text-xs text-muted line-clamp-1">{item.description}</p>
                        </div>
                        <input
                          type="radio"
                          name="templat"
                          checked={isSelected}
                          onChange={() => setTemplateId(item.id)}
                          className="mt-1 size-4 accent-gosme"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pilihan Palet Warna */}
              <div className="pt-2 border-t border-line">
                <label className="block text-sm font-semibold text-vivid-navy">
                  Palet Warna & Mood Jenama
                </label>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {palettes.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={palette === item.id}
                      onClick={() => setPalette(item.id)}
                      className={cx(
                        "rounded-xl border p-3.5 text-left transition-all",
                        palette === item.id
                          ? "border-gosme bg-gosme-soft/20 ring-2 ring-gosme/20"
                          : "border-line bg-white hover:border-line/80",
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={cx("size-5 rounded-full shadow-xs", item.swatch)} />
                        <span className="font-bold text-sm text-ink">{item.name}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-muted">{item.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Pilihan Visual & Gambar Laman */}
              <div className="pt-4 border-t border-line">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-sm font-semibold text-vivid-navy">
                      Gambar & Visual Laman
                    </label>
                    <p className="text-xs text-muted">
                      Disimpan dalam format WebP (&lt;200 KB) di Cloudflare R2 &amp; pustaka guna semula.
                    </p>
                  </div>
                  <span className="rounded-full bg-gosme-soft px-2.5 py-0.5 text-xs font-bold text-gosme">
                    Starter: Maks. {STARTER_MAX_AI_IMAGES} gambar AI
                  </span>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={mediaMode === "ai_generate"}
                    onClick={() => setMediaMode("ai_generate")}
                    className={cx(
                      "rounded-xl border p-3.5 text-left transition-all",
                      mediaMode === "ai_generate"
                        ? "border-gosme bg-gosme-soft/20 ring-2 ring-gosme/20"
                        : "border-line bg-white hover:border-line/80",
                    )}
                  >
                    <p className="font-bold text-sm text-ink">Jana dengan AI (OpenRouter)</p>
                    <p className="mt-1 text-xs text-muted">
                      Cipta visual unik ikut keterangan perniagaan anda ({countSelectedAiSlots(aiImageSlots)}/{STARTER_MAX_AI_IMAGES} slot dipilih).
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-pressed={mediaMode === "library"}
                    onClick={() => setMediaMode("library")}
                    className={cx(
                      "rounded-xl border p-3.5 text-left transition-all",
                      mediaMode === "library"
                        ? "border-gosme bg-gosme-soft/20 ring-2 ring-gosme/20"
                        : "border-line bg-white hover:border-line/80",
                    )}
                  >
                    <p className="font-bold text-sm text-ink">Pustaka Gambar Industri</p>
                    <p className="mt-1 text-xs text-muted">
                      Percuma &amp; tanpa had kuota. Guna gambar sedia ada ikut bidang perniagaan.
                    </p>
                  </button>
                </div>

                {mediaMode === "ai_generate" ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {MEDIA_SLOTS.map((slot) => (
                      <label
                        key={slot.id}
                        className="flex cursor-pointer items-start gap-2 rounded-xl border border-line bg-slate-50/70 p-3 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={aiImageSlots[slot.id]}
                          onChange={(event) =>
                            setAiImageSlots((current) => ({
                              ...current,
                              [slot.id]: event.target.checked,
                            }))
                          }
                          className="mt-0.5 size-4 accent-gosme"
                        />
                        <span>
                          <span className="block font-bold text-ink">{slot.label}</span>
                          <span className="text-muted">{slot.hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                ) : null}
              </div>
            </fieldset>
          ) : null}

          {/* LANGKAH 3: WHATSAPP, BUTANG TINDAKAN & SEKSYEN */}
          {step === 2 ? (
            <fieldset className="mt-6 grid gap-5 rounded-2xl border border-line bg-white p-6 shadow-card">
              <legend className="px-1 text-base font-bold text-vivid-navy">
                Langkah 3: Integrasi WhatsApp & Struktur Halaman
              </legend>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-vivid-navy" htmlFor="wizard-telefon">
                    Nombor WhatsApp Perniagaan <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="wizard-telefon"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 012-3456789 atau +60123456789"
                    className="mt-2 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-normal text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm"
                  />
                  <p className="mt-1 text-xs text-fp-muted">Pelanggan website anda akan terus berhubung ke nombor ini.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-vivid-navy" htmlFor="wizard-butang">
                    Teks Pada Butang Utama (CTA)
                  </label>
                  <input
                    id="wizard-butang"
                    value={buttonText}
                    onChange={(e) => setButtonText(e.target.value)}
                    placeholder="Contoh: WhatsApp Kami Sekarang"
                    className="mt-2 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-normal text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm"
                  />
                </div>
              </div>

              {/* Pilihan Seksyen */}
              <div className="mt-3">
                <label className="block text-sm font-semibold text-vivid-navy">
                  Seksyen Kandungan Laman Web Anda:
                </label>
                <p className="mt-1 text-xs text-fp-muted">Pilih blok yang ingin dimasukkan ke dalam draf pertama:</p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {sectionOptions.map((opt) => (
                    <label
                      key={opt.id}
                      className={cx(
                        "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-all",
                        sections[opt.id] ? "border-gosme/40 bg-gosme-soft/10" : "border-line bg-white",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={sections[opt.id] ?? false}
                        onChange={(e) => setSections((cur) => ({ ...cur, [opt.id]: e.target.checked }))}
                        className="mt-1 size-4 rounded accent-gosme"
                      />
                      <div>
                        <span className="font-bold text-ink block">{opt.label}</span>
                        <span className="text-xs text-muted block mt-0.5">{opt.desc}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Pilihan Visual & Gambar Laman */}
              <div className="pt-4 border-t border-line">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-sm font-semibold text-vivid-navy">
                      Gambar & Visual Laman
                    </label>
                    <p className="text-xs text-muted">
                      Disimpan dalam format WebP (&lt;200 KB) di Cloudflare R2 &amp; pustaka guna semula.
                    </p>
                  </div>
                  <span className="rounded-full bg-gosme-soft px-2.5 py-0.5 text-xs font-bold text-gosme">
                    Starter: Maks. {STARTER_MAX_AI_IMAGES} gambar AI
                  </span>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={mediaMode === "ai_generate"}
                    onClick={() => setMediaMode("ai_generate")}
                    className={cx(
                      "rounded-xl border p-3.5 text-left transition-all",
                      mediaMode === "ai_generate"
                        ? "border-gosme bg-gosme-soft/20 ring-2 ring-gosme/20"
                        : "border-line bg-white hover:border-line/80",
                    )}
                  >
                    <p className="font-bold text-sm text-ink">Jana dengan AI (OpenRouter)</p>
                    <p className="mt-1 text-xs text-muted">
                      Cipta visual unik ikut keterangan perniagaan anda ({countSelectedAiSlots(aiImageSlots)}/{STARTER_MAX_AI_IMAGES} slot dipilih).
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-pressed={mediaMode === "library"}
                    onClick={() => setMediaMode("library")}
                    className={cx(
                      "rounded-xl border p-3.5 text-left transition-all",
                      mediaMode === "library"
                        ? "border-gosme bg-gosme-soft/20 ring-2 ring-gosme/20"
                        : "border-line bg-white hover:border-line/80",
                    )}
                  >
                    <p className="font-bold text-sm text-ink">Pustaka Gambar Industri</p>
                    <p className="mt-1 text-xs text-muted">
                      Percuma &amp; tanpa had kuota. Guna gambar sedia ada ikut bidang perniagaan.
                    </p>
                  </button>
                </div>

                {mediaMode === "ai_generate" ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {MEDIA_SLOTS.map((slot) => (
                      <label
                        key={slot.id}
                        className="flex cursor-pointer items-start gap-2 rounded-xl border border-line bg-slate-50/70 p-3 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={aiImageSlots[slot.id]}
                          onChange={(event) =>
                            setAiImageSlots((current) => ({
                              ...current,
                              [slot.id]: event.target.checked,
                            }))
                          }
                          className="mt-0.5 size-4 accent-gosme"
                        />
                        <span>
                          <span className="block font-bold text-ink">{slot.label}</span>
                          <span className="text-muted">{slot.hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                ) : null}
              </div>
            </fieldset>
          ) : null}

          {/* LANGKAH 4: SEMAKAN AKHIR & PENJANAAN AI */}
          {step === 3 ? (
            <fieldset className="mt-6 grid gap-5 rounded-2xl border border-line bg-white p-6 shadow-card">
              <legend className="px-1 text-base font-bold text-vivid-navy">
                Langkah 4: Semakan Akhir Sebelum Penjanaan AI
              </legend>

              <div className="rounded-xl border border-gosme/40 bg-gosme-soft/30 p-4">
                <p className="font-bold text-gosme-dark text-sm">Pelan Starter (Percuma) Dikuatkuasakan:</p>
                <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-slate-700">
                  <li><strong>1 Kali AI Website Generation</strong> sepanjang hayat akaun Starter.</li>
                  <li><strong>Subdomain Percuma Selamanya:</strong> <code>https://{slug}.gosme.my</code></li>
                  <li><strong>Visual Editor GrapesJS:</strong> Anda bebas mengubah teks, susunan, dan gambar selepas ini.</li>
                </ul>
              </div>

              <div className="grid gap-4 rounded-xl border border-line bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs font-semibold text-muted uppercase">Perniagaan:</span>
                  <p className="font-bold text-vivid-navy">{business}</p>
                  <p className="text-xs text-muted mt-0.5">{tagline}</p>
                </div>
                <div>
                  <span className="text-xs font-semibold text-muted uppercase">Subdomain Pilihan:</span>
                  <p className="font-bold text-gosme">https://{slug}.gosme.my</p>
                </div>
                <div>
                  <span className="text-xs font-semibold text-muted uppercase">Templat & Industri:</span>
                  <p className="font-semibold text-slate-800">{chosen?.name} ({chosen?.category})</p>
                </div>
                <div>
                  <span className="text-xs font-semibold text-muted uppercase">WhatsApp & Butang:</span>
                  <p className="font-semibold text-slate-800">{phone} · "{buttonText}"</p>
                </div>
              </div>
            </fieldset>
          ) : null}

          {draftNote ? <p role="status" className="mt-3 text-sm text-fp-muted">{draftNote}</p> : null}
          {flowError ? (
            <Alert tone="danger" className="mt-4">
              {flowError}
            </Alert>
          ) : null}
          {generationNote ? <p className="mt-2 text-sm text-muted">{generationNote}</p> : null}

          {/* Butang Navigasi */}
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              variant="gosmeSecondary"
              size="lg"
              disabled={step === 0}
              onClick={() => {
                setStep((val) => val - 1);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Kembali
            </Button>
            <Button type="button" variant="gosmeSecondary" size="lg" onClick={saveDraft}>
              Simpan draf
            </Button>
            <Button
              type="submit"
              variant="gosme"
              size="lg"
              loading={generating}
              disabled={generating || starterLimitReached || (step === 0 && !slugValidation.valid)}
            >
              {step === steps.length - 1
                ? generating
                  ? "Enjin AI Sedang Menjana…"
                  : apiConfigured
                    ? "Jana Website Saya Sekarang"
                    : "Jana (Mod Percubaan)"
                : "Seterusnya"}
            </Button>
          </div>
          </>
          )}
        </div>

        {/* Panel Sisi: Pratonton Ringkas */}
        <Card as="aside" padding="sm" className="h-fit lg:sticky lg:top-22 shadow-card border-line">
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <p className="text-xs font-bold tracking-wide text-muted uppercase">Pratonton Langsung</p>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              Live Preview
            </span>
          </div>

          <p className="mt-3 font-bold text-vivid-navy truncate">{business}</p>
          <p className="text-xs text-muted line-clamp-1">{tagline}</p>

          <div className="mt-3 overflow-hidden rounded-xl border border-line bg-slate-100">
            <img
              src={chosen?.image}
              alt={chosen?.alt ?? ""}
              className="aspect-[16/10] w-full object-cover object-top"
            />
          </div>

          {/* Paparan Subdomain Live */}
          <div className="mt-3 rounded-lg bg-slate-50 p-2.5 border border-line/60">
            <span className="text-[10px] font-semibold text-muted uppercase block">URL Sasaran:</span>
            <p className="font-mono text-xs font-bold text-gosme truncate">
              https://{slug || "nama"}.gosme.my
            </p>
          </div>

          <div className="mt-3 space-y-1.5 text-xs text-slate-700">
            <p><strong>Lokasi:</strong> {location}</p>
            <p><strong>Templat:</strong> {chosen?.name}</p>
            <p><strong>Palet:</strong> {palettes.find((item) => item.id === palette)?.name}</p>
          </div>

          <div className="mt-4 pt-3 border-t border-line">
            <button
              type="button"
              className={cx(
                "w-full rounded-xl py-2 px-3 text-xs font-bold text-white shadow-xs text-center transition-all",
                palettes.find((item) => item.id === palette)?.swatch ?? "bg-gosme",
              )}
            >
              {buttonText}
            </button>
            <p className="mt-2 text-center text-[10px] text-muted">
              WhatsApp: {phone}
            </p>
          </div>
        </Card>
      </form>

      {generating ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-fp-ink/60 backdrop-blur-xs px-4" role="status">
          <div className="max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto size-12 animate-spin rounded-full border-4 border-gosme border-t-transparent" />
            <p className="mt-4 font-bold text-vivid-navy">Sedang Menjana Laman Web Anda…</p>
            <p className="mt-2 text-xs text-muted leading-relaxed">
              Enjin AI GOSME sedang menstruktur halaman, menyelaraskan teks dan menyediakan visual editor untuk perniagaan anda.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
