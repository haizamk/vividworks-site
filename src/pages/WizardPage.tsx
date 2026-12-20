import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { templates } from "../data/templates.ts";
import { cx } from "../lib/cx.ts";
import { IdentityApiError, laravelIdentityApiBase } from "../lib/identityApi.ts";
import {
  formatEntitlementApiMessage,
  wizardApiInfoBanner,
  wizardIntroParagraph,
  wizardSeoDescription,
} from "../lib/saasStudioEnvironment.ts";
import { generationStatusLabel, isGenerationInProgress } from "../lib/projectApi.ts";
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
import { Logo } from "../components/brand/Logo.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { Alert } from "../components/ui/Alert.tsx";
import { Button } from "../components/ui/Button.tsx";
import { Card } from "../components/ui/Card.tsx";
import { DemoBanner } from "../stitch/DemoBanner.tsx";
import { demoUser } from "../stitch/demo.ts";

const steps = ["Maklumat asas", "Templat & palet", "Struktur seksyen", "WhatsApp"] as const;

const palettes = [
  { id: "indigo", name: "GOSME Jade", swatch: "bg-gosme" },
  { id: "amber", name: "Warm Terracotta", swatch: "bg-gosme-accent" },
  { id: "emerald", name: "Midnight Navy", swatch: "bg-vivid-navy" },
] as const;

const sectionOptions = [
  { id: "hero", label: "Hero dan pengenalan" },
  { id: "menu", label: "Menu atau katalog" },
  { id: "story", label: "Kisah perniagaan" },
  { id: "booking", label: "Borang tempahan" },
  { id: "hours", label: "Waktu operasi dan peta" },
] as const;

export default function WizardPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const templateParam = params.get("templat") ?? params.get("template");
  const requested = templates.some((item) => item.id === templateParam)
    ? templateParam!
    : "food-restaurant";
  const [step, setStep] = useState(0);
  const [business, setBusiness] = useState<string>(demoUser.business);
  const [tagline, setTagline] = useState<string>(demoUser.tagline);
  const [location, setLocation] = useState<string>(demoUser.location);
  const [templateId, setTemplateId] = useState(requested);
  const [palette, setPalette] = useState<(typeof palettes)[number]["id"]>("indigo");
  const [sections, setSections] = useState<Record<string, boolean>>({
    hero: true,
    menu: true,
    story: true,
    booking: false,
    hours: true,
  });
  const [phone, setPhone] = useState<string>(demoUser.phone);
  const [buttonText, setButtonText] = useState("Tanya / tempah meja");
  const [draftNote, setDraftNote] = useState("");
  const [generating, setGenerating] = useState(false);
  const [flowError, setFlowError] = useState<string | null>(null);
  const [generationNote, setGenerationNote] = useState<string | null>(null);
  const generationInFlight = useRef(false);
  const [wizardAttempt, setWizardAttempt] = useState<WizardAttempt>(() =>
    typeof window === "undefined"
      ? { attemptId: "ssr", creationRequestId: "wpc-ssr", submitted: false }
      : ensureWizardAttempt(),
  );
  const apiConfigured = laravelIdentityApiBase().length > 0;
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

  const progress = Math.round(((step + 1) / steps.length) * 100);
  const chosen = useMemo(() => templates.find((item) => item.id === templateId) ?? templates[0], [templateId]);

  function saveDraft() {
    setDraftNote(
      apiConfigured
        ? "Draf borang kekal pada pelayar ini. Projek dan penjanaan disimpan melalui API apabila anda selesaikan wizard."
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

  async function onGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFlowError(null);
    if (step < steps.length - 1) {
      setStep((value) => value + 1);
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

      const requestId = createGenerationRequestId(projectId);
      const authoritative = await startOrResumeDesignGeneration(projectId, requestId, {
        project_id: projectId,
        request_id: requestId,
        page_count: 1,
        package: "free",
        design_mode: "template_inspired",
        language: "ms",
        template_inspiration: { template_id: templateId },
        business: {
          name: business.trim() || "Perniagaan",
          category: chosen?.businessCategorySlug || "general_business",
          description: `${tagline.trim() || business}. ${location.trim()}`.slice(0, 4000),
        },
      });

      let statusText = generationStatusLabel(authoritative);
      if (authoritative && isGenerationInProgress(authoritative.status)) {
        statusText += " Status ini datang terus daripada API; penjanaan mungkin masih berjalan.";
      }

      setGenerationNote(statusText);
      markWizardAttemptSubmitted(attempt, projectId);
      setWizardAttempt({ ...attempt, projectId, submitted: true });
      setActiveProjectId(projectId);
      navigate(`/studio/editor?project=${encodeURIComponent(projectId)}`, {
        state: { insert: `${business}: ${tagline}` },
      });
    } catch (error) {
      generationInFlight.current = false;
      setGenerating(false);
      if (error instanceof IdentityApiError) {
        setFlowError(formatEntitlementApiMessage(error.message, error.fieldErrors));
        return;
      }
      setFlowError("Ralat rangkaian semasa mencipta projek atau memulakan penjanaan.");
    }
  }

  return (
    <div className="fp-shell min-h-screen bg-fp-surface text-fp-ink">
      <Seo
        title="Wizard konfigurasi"
        description={wizardSeoDescription(apiConfigured)}
        path="/wizard"
        noIndex
      />
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="rounded-lg" aria-label="gosme.my, halaman utama">
            <Logo size="sm" />
          </Link>
          <p className="hidden text-sm font-medium text-muted sm:block">Langkah {step + 1} daripada {steps.length}</p>
          <div className="flex items-center gap-3">
            <button type="button" className="cursor-pointer text-sm font-semibold text-gosme hover:text-gosme-dark" onClick={saveDraft}>
              Simpan draf
            </button>
            <button type="button" className="cursor-pointer text-sm font-semibold text-muted underline-offset-4 hover:underline" onClick={beginNewProjectSession}>
              Projek baharu
            </button>
          </div>
        </div>
      </header>
      <form className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_22rem]" onSubmit={onGenerate}>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Konfigurasi templat dan bisnes</h1>
          <p className="mt-2 text-sm text-fp-muted">{wizardIntroParagraph(apiConfigured)}</p>
          <div className="mt-4">
            {apiConfigured ? (
              <Alert tone="gosme" title={wizardBanner.label}>
                {wizardBanner.body}
              </Alert>
            ) : (
              <DemoBanner />
            )}
          </div>
          <div className="mt-4">
            <div className="h-2 overflow-hidden rounded-full bg-white ring-1 ring-line">
              <div className="h-full rounded-full bg-gosme transition-[width] duration-200" style={{ width: `${progress}%` }} />
            </div>
            <p className="vw-tabular-nums mt-2 text-xs font-medium text-muted">{progress}% paparan langkah</p>
          </div>
          <ol className="mt-4 grid gap-2 sm:grid-cols-4">
            {steps.map((label, index) => (
              <li key={label}>
                <button
                  type="button"
                  aria-current={index === step ? "step" : undefined}
                  onClick={() => setStep(index)}
                  className={cx(
                    "min-h-11 w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors",
                    index === step
                      ? "bg-gosme text-white shadow-xs"
                      : "border border-line bg-white text-ink hover:bg-gosme-soft",
                  )}
                >
                  {index + 1}. {label}
                </button>
              </li>
            ))}
          </ol>

          {step === 0 ? (
            <fieldset className="mt-4 grid gap-4 rounded-2xl border border-line bg-white p-5 shadow-card">
              <legend className="px-1 font-semibold text-vivid-navy">Maklumat asas</legend>
              <label className="text-sm font-semibold text-vivid-navy" htmlFor="wizard-bisnes">Nama perniagaan
                <input id="wizard-bisnes" value={business} onChange={(event) => setBusiness(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-normal text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm" />
              </label>
              <label className="text-sm font-semibold text-vivid-navy" htmlFor="wizard-tagline">Tagline
                <input id="wizard-tagline" value={tagline} onChange={(event) => setTagline(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-normal text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm" />
              </label>
              <label className="text-sm font-semibold text-vivid-navy" htmlFor="wizard-lokasi">Lokasi
                <input id="wizard-lokasi" value={location} onChange={(event) => setLocation(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-border-strong/75 bg-white px-3.5 py-2.5 text-base font-normal text-ink shadow-xs focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm" />
              </label>
            </fieldset>
          ) : null}

          {step === 1 ? (
            <fieldset className="mt-4 rounded-3xl border border-fp-line bg-white p-5">
              <legend className="px-1 font-semibold">Templat dan palet</legend>
              <div className="mt-3 grid gap-2">
                {templates.map((item) => (
                  <label key={item.id} className={cx("flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2", templateId === item.id ? "border-fp-indigo bg-fp-indigo-soft" : "border-fp-line")}>
                    <input type="radio" name="templat" checked={templateId === item.id} onChange={() => setTemplateId(item.id)} />
                    <span className="text-sm font-medium">{item.name} · {item.sampleName}</span>
                  </label>
                ))}
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {palettes.map((item) => (
                  <button key={item.id} type="button" aria-pressed={palette === item.id} onClick={() => setPalette(item.id)} className={cx("rounded-2xl border p-3 text-left text-sm font-semibold", palette === item.id ? "border-fp-indigo" : "border-fp-line")}>
                    <span className={cx("mb-2 block size-6 rounded-full", item.swatch)} />
                    {item.name}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          {step === 2 ? (
            <fieldset className="mt-4 rounded-3xl border border-fp-line bg-white p-5">
              <legend className="px-1 font-semibold">Struktur seksyen</legend>
              <div className="mt-3 grid gap-2">
                {sectionOptions.map((item) => (
                  <label key={item.id} className="flex items-center gap-3 rounded-xl border border-fp-line px-3 py-3 text-sm">
                    <input
                      type="checkbox"
                      checked={sections[item.id]}
                      onChange={(event) => setSections((current) => ({ ...current, [item.id]: event.target.checked }))}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {step === 3 ? (
            <fieldset className="mt-4 rounded-3xl border border-fp-line bg-white p-5">
              <legend className="px-1 font-semibold">WhatsApp</legend>
              <label className="mt-3 block text-sm font-semibold" htmlFor="wizard-telefon">Nombor paparan
                <input id="wizard-telefon" value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-fp-line px-3 font-normal" />
              </label>
              <label className="mt-4 block text-sm font-semibold" htmlFor="wizard-butang">Teks butang
                <input id="wizard-butang" value={buttonText} onChange={(event) => setButtonText(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-fp-line px-3 font-normal" />
              </label>
              <p className="mt-4 rounded-2xl bg-fp-indigo-soft px-4 py-3 text-sm leading-6">
                {apiConfigured
                  ? "Penjanaan AI mematuhi kuota pelan langganan anda pada API. Nombor WhatsApp di sini untuk paparan pratonton wizard."
                  : "Starter: 1 AI Generate sepanjang hayat pelan, sehingga 3 halaman. Kredit tidak digunakan pada demo tempatan."}
              </p>
            </fieldset>
          ) : null}

          {draftNote ? <p role="status" className="mt-3 text-sm text-fp-muted">{draftNote}</p> : null}
          {flowError ? (
            <Alert tone="danger" className="mt-4">
              {flowError}
            </Alert>
          ) : null}
          {generationNote ? <p className="mt-2 text-sm text-muted">{generationNote}</p> : null}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="gosmeSecondary" size="lg" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>
              Kembali
            </Button>
            <Button type="button" variant="gosmeSecondary" size="lg" onClick={saveDraft}>
              Simpan draf
            </Button>
            <Button type="submit" variant="gosme" size="lg" loading={generating} disabled={generating}>
              {step === steps.length - 1
                ? generating
                  ? "Memproses API…"
                  : apiConfigured
                    ? "Cipta projek & jana"
                    : "Jana (API tidak dikonfigurasi)"
                : "Seterusnya"}
            </Button>
          </div>
        </div>
        <Card as="aside" padding="sm" className="h-fit lg:sticky lg:top-22">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Pratonton tempatan</p>
          <p className="mt-1.5 font-bold text-vivid-navy">{business}</p>
          <p className="text-sm text-muted">{tagline}</p>
          <img src={chosen?.image} alt={chosen?.alt ?? ""} className="mt-3 aspect-[16/10] w-full rounded-xl border border-line object-cover object-top" />
          <p className="mt-3 text-sm text-muted">{location}</p>
          <p className="mt-1 text-sm text-ink">Palet: {palettes.find((item) => item.id === palette)?.name}</p>
          <p className="mt-3 inline-flex rounded-full bg-gosme px-3.5 py-1.5 text-xs font-semibold text-white">{buttonText}</p>
          <p className="mt-2 text-xs text-muted">
            {phone}
            {apiConfigured ? " · paparan pratonton" : " · tidak dihantar"}
          </p>
        </Card>
      </form>
      {generating ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-fp-ink/45 px-4" role="status">
          <p className="max-w-sm rounded-3xl bg-white px-6 py-5 text-center text-sm font-semibold">
            Memanggil API projek dan penjanaan…
          </p>
        </div>
      ) : null}
    </div>
  );
}
