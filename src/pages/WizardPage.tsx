import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ExternalLink, Info, Sparkles } from "lucide-react";
import { LEGACY_REPLACEMENT_MAP, templates } from "../data/templates.ts";
import {
  dispatchAiImageGeneration,
  fetchAiRoutingJob,
  fetchAiRoutingQuota,
} from "../lib/aiRoutingApi.ts";
import {
  IdentityApiError,
  fetchTenantProfile,
  laravelIdentityApiBase,
  postOnboarding,
} from "../lib/identityApi.ts";
import {
  checkSubdomainAvailability,
  fetchSelfContainedPreviewHtml,
  getGeneration,
  getProject,
  isGenerationInProgress,
  listProjects,
  postGenerationRender,
  putProjectProfile,
} from "../lib/projectApi.ts";
import { generateSuggestedSlug, validateSlug } from "../lib/slugHelper.ts";
import {
  createGenerationRequestId,
  ensureWizardAttempt,
  markWizardAttemptSubmitted,
  setActiveProjectId,
  setProjectPreferredSlug,
  startNewWizardAttempt,
  type WizardAttempt,
} from "../lib/projectSession.ts";
import {
  wizardApiInfoBanner,
  wizardSeoDescription,
} from "../lib/saasStudioEnvironment.ts";
import { startOrResumeDesignGeneration } from "../lib/wizardGenerationFlow.ts";
import { createOrResumeWizardProject } from "../lib/wizardProjectFlow.ts";
import {
  MAX_GENERATION_DESCRIPTION_CHARS,
  WIZARD_STEPS,
  buildGenerationDescriptionFull,
  buildWizardAiImageSpecs,
  clearWizardDraft,
  createDefaultWizardDraft,
  findCategoryByName,
  mapPlanCodeToPackage,
  readWizardDraft,
  resolveSelectableTemplateId,
  validateWhatsappPhone,
  writeWizardDraft,
  type WizardDraftState,
  type WizardStepIndex,
} from "../lib/wizardDraft.ts";
import {
  clearAllWizardMediaBlobs,
  deleteWizardMediaBlob,
  loadWizardMediaDataUrl,
  saveWizardMediaBlob,
} from "../lib/wizardMediaStore.ts";
import { Seo } from "../components/seo/Seo.tsx";
import { Alert } from "../components/ui/Alert.tsx";
import { Button } from "../components/ui/Button.tsx";
import { Card } from "../components/ui/Card.tsx";
import { WizardHeader } from "../components/wizard/WizardHeader.tsx";
import { WizardStepper } from "../components/wizard/WizardStepper.tsx";
import { WizardLivePreview } from "../components/wizard/WizardLivePreview.tsx";
import { StepBusinessIdentity } from "../components/wizard/StepBusinessIdentity.tsx";
import { StepBusinessInfo, type SubdomainCheckState } from "../components/wizard/StepBusinessInfo.tsx";
import { StepContactAndContent } from "../components/wizard/StepContactAndContent.tsx";
import { StepDesignSelection } from "../components/wizard/StepDesignSelection.tsx";
import {
  StepReviewAndGenerate,
  type Step5Phase,
  type Step5StageIndex,
} from "../components/wizard/StepReviewAndGenerate.tsx";

export default function WizardPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const templateParam = params.get("templat") ?? params.get("template");
  const requestedTemplateId = resolveSelectableTemplateId(
    templateParam,
    templates,
    LEGACY_REPLACEMENT_MAP,
    "sajian-signature",
  );

  const [draft, setDraft] = useState<WizardDraftState>(() => {
    const saved = typeof window !== "undefined" ? readWizardDraft() : null;
    if (saved) {
      if (templateParam && templates.some((t) => t.id === templateParam)) {
        return { ...saved, templateId: requestedTemplateId };
      }
      return {
        ...saved,
        templateId: resolveSelectableTemplateId(
          saved.templateId,
          templates,
          LEGACY_REPLACEMENT_MAP,
          "sajian-signature",
        ),
      };
    }
    return createDefaultWizardDraft(requestedTemplateId);
  });

  const [highestReachedStep, setHighestReachedStep] = useState<WizardStepIndex>(draft.step);
  const [draftNote, setDraftNote] = useState("");
  const [generating, setGenerating] = useState(false);
  const [starterLimitReached, setStarterLimitReached] = useState(false);
  const [planCode, setPlanCode] = useState<string | null>(() =>
    laravelIdentityApiBase().length > 0 ? null : "starter",
  );
  const [flowError, setFlowError] = useState<string | null>(null);
  const [generationNote, setGenerationNote] = useState<string | null>(null);
  const [subdomainCheckState, setSubdomainCheckState] = useState<SubdomainCheckState>("idle");
  const [subdomainCheckMessage, setSubdomainCheckMessage] = useState<string | null>(null);
  const subdomainInputRef = useRef<HTMLInputElement | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [productImageUrls, setProductImageUrls] = useState<Record<string, string>>({});
  const [step5Phase, setStep5Phase] = useState<Step5Phase>("review");
  const [step5Stage, setStep5Stage] = useState<Step5StageIndex>(1);
  const [step5TimedOut, setStep5TimedOut] = useState(false);
  const [activeGenerationId, setActiveGenerationId] = useState<string | null>(null);
  const [activeProjectIdState, setActiveProjectIdState] = useState<string | null>(null);
  const [renderedHtml, setRenderedHtml] = useState<string | null>(null);
  const generationInFlight = useRef(false);
  const renderInFlightRef = useRef<string | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);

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
    if (!apiConfigured) return;
    let cancelled = false;
    void (async () => {
      try {
        const [profile, projects] = await Promise.all([
          fetchTenantProfile().catch(() => null),
          listProjects({ page: 1, perPage: 1 }).catch(() => null),
        ]);
        if (cancelled) return;
        let rawPlan = (profile?.plan_code ?? "").trim().toLowerCase();
        if (!profile?.onboarded || !rawPlan) {
          const onboarding = await postOnboarding().catch(() => null);
          if (cancelled) return;
          rawPlan = (profile?.plan_code ?? onboarding?.plan_code ?? "").trim().toLowerCase();
        }
        const resolvedPlan = rawPlan || "starter";
        setPlanCode(resolvedPlan);
        const isFreePlan = resolvedPlan === "starter" || resolvedPlan === "free";
        const projectCount = projects?.meta?.total ?? projects?.data?.length ?? 0;
        setStarterLimitReached(rawPlan !== "" && isFreePlan && projectCount >= 1);
      } catch {
        // fail open on transient errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiConfigured]);

  useEffect(() => {
    setWizardAttempt(ensureWizardAttempt({ forceNew, resume: resumeAttempt }));
  }, [forceNew, resumeAttempt]);

  useEffect(() => {
    if (templateParam && templates.some((item) => item.id === templateParam)) {
      setDraft((prev) => ({ ...prev, templateId: templateParam }));
    }
  }, [templateParam]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (draft.logoAssetKey) {
        const url = await loadWizardMediaDataUrl(draft.logoAssetKey);
        if (!cancelled) setLogoPreviewUrl(url);
      } else if (!cancelled) {
        setLogoPreviewUrl(null);
      }

      const entries: [string, string][] = [];
      for (const product of draft.products) {
        if (product.imageAssetKey) {
          const url = await loadWizardMediaDataUrl(product.imageAssetKey);
          if (url) entries.push([product.id, url]);
        }
      }
      if (!cancelled) {
        setProductImageUrls(Object.fromEntries(entries));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draft.logoAssetKey, draft.products]);

  const chosenTemplate = useMemo(
    () => templates.find((item) => item.id === draft.templateId) ?? templates[0]!,
    [draft.templateId],
  );
  const planLabel =
    planCode === null
      ? "Memuatkan pelan..."
      : planCode === "grow"
        ? "Pelan Grow"
        : planCode === "pro" || planCode === "professional"
          ? "GOSME Suite (Pro)"
          : planCode === "elite" || planCode === "business"
            ? "Pelan Elite"
            : "Pelan Starter (Percuma)";

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (draft.step !== 1) return;
    const slug = draft.slug.trim().toLowerCase();
    const validation = validateSlug(slug);
    if (!validation.valid) {
      setSubdomainCheckState("idle");
      setSubdomainCheckMessage(null);
      return;
    }

    const hasApi = Boolean(laravelIdentityApiBase());
    if (!hasApi) {
      setSubdomainCheckState("offline");
      setSubdomainCheckMessage(
        "Format subdomain sah. Semakan ketersediaan sebenar memerlukan sambungan pelayan.",
      );
      return;
    }

    setSubdomainCheckState("checking");
    setSubdomainCheckMessage(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void checkSubdomainAvailability(slug, {
        projectId: activeProjectIdState ?? undefined,
        signal: controller.signal,
      })
        .then((result) => {
          if (controller.signal.aborted) return;
          if (result.available) {
            setSubdomainCheckState("available");
            setSubdomainCheckMessage(result.message ?? "Subdomain tersedia");
          } else if (result.reason === "taken") {
            setSubdomainCheckState("taken");
            setSubdomainCheckMessage(
              result.message ?? "Subdomain ini telah digunakan. Sila pilih nama lain.",
            );
          } else {
            setSubdomainCheckState("error");
            setSubdomainCheckMessage(result.message ?? "Subdomain tidak sah.");
          }
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          setSubdomainCheckState("error");
          setSubdomainCheckMessage(
            err instanceof Error ? err.message : "Gagal menyemak ketersediaan subdomain.",
          );
        });
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [draft.step, draft.slug, activeProjectIdState]);

  function updateDraft(patch: Partial<WizardDraftState>) {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      writeWizardDraft(next);
      return next;
    });
  }

  function goToStep(nextStep: WizardStepIndex) {
    updateDraft({ step: nextStep });
    setHighestReachedStep((prev) => (nextStep > prev ? nextStep : prev));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function saveDraft() {
    writeWizardDraft(draft);
    setDraftNote(
      "Draf borang disimpan pada pelayar ini (localStorage). Anda boleh menyegarkan halaman atau kembali kemudian pada pelayar yang sama.",
    );
  }

  function beginNewProjectSession() {
    const nextAttempt = startNewWizardAttempt();
    clearWizardDraft();
    void clearAllWizardMediaBlobs();
    setLogoPreviewUrl(null);
    setProductImageUrls({});
    const freshDraft = createDefaultWizardDraft(requestedTemplateId);
    setDraft(freshDraft);
    setHighestReachedStep(0);
    setWizardAttempt(nextAttempt);
    generationInFlight.current = false;
    setGenerating(false);
    setFlowError(null);
    setGenerationNote(null);
    setStep5Phase("review");
    setStep5Stage(1);
    setStep5TimedOut(false);
    setActiveGenerationId(null);
    setActiveProjectIdState(null);
    setRenderedHtml(null);
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setDraftNote("Sesi baharu dimulakan.");
  }

  async function generateWizardAiImages(projectId: string, generationId: string): Promise<string | null> {
    if (draft.mediaMode !== "ai_generate" || !apiConfigured) {
      return null;
    }

    const quota = await fetchAiRoutingQuota().catch(() => null);
    if (quota && !quota.enabled) {
      return null;
    }

    const ledger = quota?.ledgers.find(
      (l) => l.bucket === "image_cycle" || l.bucket === "image_lifetime",
    );
    const remaining = quota
      ? ledger
        ? ledger.remaining
        : quota.plan.image_quota_limit
      : 6;
    const requested = Math.min(6, Math.max(1, draft.aiImageCount || 2));
    const targetCount = Math.min(requested, Math.max(0, remaining));
    if (targetCount <= 0) {
      return "Tiada baki kuota imej AI untuk dijana secara automatik.";
    }

    const specs = buildWizardAiImageSpecs(draft, targetCount);
    setGenerationNote(`Menjana ${specs.length} imej AI pilihan anda…`);

    const dispatched = await Promise.all(
      specs.map(async (spec) => {
        try {
          const res = await dispatchAiImageGeneration({
            idempotency_key: `wizard-${generationId}-${spec.assetId}`,
            website_id: projectId,
            asset_id: spec.assetId,
            prompt_en: spec.promptEn,
            aspect_ratio: spec.aspectRatio,
          });
          return res.job_id ?? null;
        } catch {
          return null;
        }
      }),
    );

    const jobIds = dispatched.filter((id): id is string => Boolean(id));
    if (jobIds.length === 0) {
      return "Imej AI tidak dapat dijana sekarang. Anda boleh menjana semula di menu Penjana AI.";
    }

    const results = await Promise.all(
      jobIds.map(async (jobId) => {
        for (let attempt = 0; attempt < 36; attempt += 1) {
          if (unmountedRef.current) return false;
          try {
            const job = await fetchAiRoutingJob(jobId);
            if (job.status === "succeeded") return true;
            if (job.status === "failed" || job.status === "timed_out") return false;
          } catch {
            return false;
          }
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, 2500);
          });
        }
        return false;
      }),
    );

    const succeeded = results.filter(Boolean).length;
    if (succeeded === 0) {
      return "Imej AI belum siap atau gagal dijana. Anda boleh menjana imej tambahan di menu Penjana AI.";
    }
    return `${succeeded}/${specs.length} imej AI berjaya dijana dan dipautkan ke website.`;
  }

  async function renderAndShowPreview(projectId: string, generationId: string) {
    if (unmountedRef.current || renderInFlightRef.current === generationId) return;
    renderInFlightRef.current = generationId;
    setStep5Phase("generating");
    setStep5Stage(4);
    setStep5TimedOut(false);
    try {
      const imageSummary = await generateWizardAiImages(projectId, generationId);
      if (unmountedRef.current) return;
      await postGenerationRender(generationId);
      const html = await fetchSelfContainedPreviewHtml(generationId);
      if (unmountedRef.current) return;
      setRenderedHtml(html);
      setActiveProjectIdState(projectId);
      setActiveGenerationId(generationId);
      setActiveProjectId(projectId);
      setStep5Stage(5);
      setStep5Phase("ready");
      setGenerationNote(
        imageSummary
          ? `Website berjaya dijana dan dirender. ${imageSummary}`
          : "Website berjaya dijana dan dirender. Sedia untuk dibuka di Editor GrapesJS.",
      );
      generationInFlight.current = false;
      setGenerating(false);
    } catch (error) {
      if (unmountedRef.current) return;
      generationInFlight.current = false;
      setGenerating(false);
      setStep5Phase("render_error");
      const msg =
        error instanceof IdentityApiError
          ? error.message
          : "Pratonton website tidak dapat dirender buat masa ini. Anda boleh mencuba render semula.";
      setFlowError(msg);
    } finally {
      if (renderInFlightRef.current === generationId) {
        renderInFlightRef.current = null;
      }
    }
  }

  async function pollGenerationUntilReady(projectId: string, generationId: string, pollCount = 0) {
    if (unmountedRef.current) return;
    try {
      const summary = await getGeneration(generationId);
      if (unmountedRef.current) return;

      if (summary.has_sitespec === true) {
        await renderAndShowPreview(projectId, generationId);
        return;
      }

      if (!isGenerationInProgress(summary.status)) {
        generationInFlight.current = false;
        setGenerating(false);
        setStep5Phase("error");
        setFlowError(
          summary.status === "failed"
            ? "Penjanaan AI gagal pada pelayan. Sila cuba semula."
            : "Penjanaan tidak dapat diselesaikan. Sila cuba semula.",
        );
        return;
      }

      setStep5Stage(pollCount >= 2 ? 3 : 2);
      if (pollCount >= 60) {
        setStep5TimedOut(true);
        return;
      }

      pollTimerRef.current = window.setTimeout(() => {
        void pollGenerationUntilReady(projectId, generationId, pollCount + 1);
      }, 3000);
    } catch (error) {
      if (unmountedRef.current) return;
      generationInFlight.current = false;
      setGenerating(false);
      setStep5Phase("error");
      setFlowError(
        error instanceof IdentityApiError
          ? error.message
          : "Ralat rangkaian semasa menyemak status penjanaan.",
      );
    }
  }

  // Sambung semula polling jika pelanggan refresh semasa penjanaan aktif pada Langkah 5
  useEffect(() => {
    if (!apiConfigured || draft.step !== 4 || !wizardAttempt.projectId || generationInFlight.current) return;
    let cancelled = false;
    void (async () => {
      try {
        const project = await getProject(wizardAttempt.projectId!);
        if (cancelled || generationInFlight.current || !project.latest_generation) return;
        const latest = project.latest_generation;
        setActiveProjectIdState(project.project_id);
        setActiveGenerationId(latest.generation_id);
        if (latest.has_sitespec) {
          void renderAndShowPreview(project.project_id, latest.generation_id);
        } else if (isGenerationInProgress(latest.status)) {
          generationInFlight.current = true;
          setGenerating(true);
          setStep5Phase("generating");
          setStep5Stage(2);
          void pollGenerationUntilReady(project.project_id, latest.generation_id, 1);
        }
      } catch {
        // Ignore transient resume checks
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiConfigured, wizardAttempt.projectId]);

  function runDemoGenerationSimulation() {
    if (generationInFlight.current) return;
    generationInFlight.current = true;
    setGenerating(true);
    setFlowError(null);
    setStep5TimedOut(false);
    setStep5Phase("generating");
    setStep5Stage(1);

    const catObj = findCategoryByName(draft.businessCategory);
    const title = catObj?.sampleTitle ?? (draft.businessName.trim() || "Dapur Warisan Selera");

    window.setTimeout(() => {
      if (unmountedRef.current) return;
      setStep5Stage(2);
    }, 250);
    window.setTimeout(() => {
      if (unmountedRef.current) return;
      setStep5Stage(3);
    }, 500);
    window.setTimeout(() => {
      if (unmountedRef.current) return;
      setStep5Stage(4);
    }, 750);
    window.setTimeout(() => {
      if (unmountedRef.current) return;
      const demoHtml = `<!doctype html><html lang="ms"><head><meta charset="utf-8"/><style>body{margin:0;font-family:system-ui,sans-serif;background:#faf9f6;color:#18181b}header{background:#0b7a5c;color:#fff;padding:16px 20px;font-weight:700}main{padding:24px 20px}h1{margin:0 0 8px;font-size:22px}p{margin:0 0 12px;color:#52525b;font-size:14px;line-height:1.5}.cta{display:inline-block;background:#0b7a5c;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px}</style></head><body><header>${title}</header><main><h1>${title}</h1><p>${draft.tagline || catObj?.sampleTagline || ""}</p><p>${draft.servicesSummary || ""}</p><a class="cta" href="#hubungi">${draft.ctaButtonText || "Tempah via WhatsApp"}</a></main></body></html>`;
      setRenderedHtml(demoHtml);
      setActiveProjectIdState("demo-project-1");
      setActiveGenerationId("demo-gen-1");
      setStep5Stage(5);
      setStep5Phase("ready");
      setGenerating(false);
      generationInFlight.current = false;
    }, 1050);
  }

  function handleOpenGrapesEditor() {
    const targetProject = activeProjectIdState ?? wizardAttempt.projectId ?? "demo-project-1";
    const targetGen = activeGenerationId ?? "demo-gen-1";
    const chosenSlug = draft.slug.trim().toLowerCase();
    setActiveProjectId(targetProject);
    if (chosenSlug) {
      setProjectPreferredSlug(targetProject, chosenSlug);
    }
    navigate(
      `/studio/editor?project=${encodeURIComponent(targetProject)}&generation=${encodeURIComponent(targetGen)}`,
      {
        state: {
          insert: `${draft.businessName}: ${draft.tagline}`,
          preferredSlug: chosenSlug,
        },
      },
    );
  }

  async function handleUploadLogo(file: File) {
    const assetKey = `logo-${Date.now()}`;
    if (draft.logoAssetKey) {
      await deleteWizardMediaBlob(draft.logoAssetKey);
    }
    await saveWizardMediaBlob(assetKey, file);
    const dataUrl = await loadWizardMediaDataUrl(assetKey);
    setLogoPreviewUrl(dataUrl);
    updateDraft({
      showLogo: true,
      noLogo: false,
      logoAssetKey: assetKey,
      logoFileName: file.name,
      logoDataUrl: null,
    });
  }

  async function handleRemoveLogo() {
    if (draft.logoAssetKey) {
      await deleteWizardMediaBlob(draft.logoAssetKey);
    }
    setLogoPreviewUrl(null);
    updateDraft({
      logoAssetKey: null,
      logoFileName: null,
      logoDataUrl: null,
    });
  }

  async function handleUploadProductImage(productId: string, file: File) {
    const assetKey = `prod-${productId}-${Date.now()}`;
    const existing = draft.products.find((p) => p.id === productId);
    if (existing?.imageAssetKey) {
      await deleteWizardMediaBlob(existing.imageAssetKey);
    }
    await saveWizardMediaBlob(assetKey, file);
    const dataUrl = await loadWizardMediaDataUrl(assetKey);
    if (dataUrl) {
      setProductImageUrls((prev) => ({ ...prev, [productId]: dataUrl }));
    }
    updateDraft({
      products: draft.products.map((p) =>
        p.id === productId ? { ...p, imageAssetKey: assetKey, imageFileName: file.name } : p,
      ),
    });
  }

  async function handleRemoveProductImage(productId: string) {
    const existing = draft.products.find((p) => p.id === productId);
    if (existing?.imageAssetKey) {
      await deleteWizardMediaBlob(existing.imageAssetKey);
    }
    setProductImageUrls((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
    updateDraft({
      products: draft.products.map((p) =>
        p.id === productId ? { ...p, imageAssetKey: null, imageFileName: null } : p,
      ),
    });
  }

  async function onNextOrSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFlowError(null);

    if (draft.step === WIZARD_STEPS.length - 1 && step5Phase === "ready") {
      handleOpenGrapesEditor();
      return;
    }

    if (draft.step === 0) {
      if (!draft.businessCategory.trim()) {
        setFlowError("Sila pilih satu kategori aktiviti perniagaan anda sebelum meneruskan.");
        return;
      }
      if (draft.businessCategory === "Lain-lain" && !draft.customCategory.trim()) {
        setFlowError("Sila nyatakan aktiviti perniagaan anda untuk pilihan Lain-lain.");
        return;
      }
    }

    if (draft.step === 1) {
      if (!draft.businessName.trim()) {
        setFlowError("Sila masukkan nama perniagaan anda sebelum meneruskan.");
        return;
      }
      const slugCheck = validateSlug(draft.slug);
      if (!slugCheck.valid) {
        setFlowError(slugCheck.error ?? "Format subdomain tidak sah.");
        return;
      }
      if (subdomainCheckState === "checking") {
        setFlowError("Sila tunggu semakan ketersediaan subdomain selesai.");
        return;
      }
      if (subdomainCheckState === "taken") {
        setFlowError("Subdomain ini telah digunakan. Sila pilih nama lain.");
        return;
      }
      if (!draft.servicesSummary.trim()) {
        setFlowError("Sila isi penerangan ringkas perniagaan anda sebelum meneruskan.");
        return;
      }
      if (draft.servicesSummary.length > 300) {
        setFlowError("Penerangan ringkas perniagaan tidak boleh melebihi 300 aksara.");
        return;
      }
    }

    if (draft.step === 2 && draft.whatsappOrderEnabled) {
      const waCheck = validateWhatsappPhone(draft.whatsappPhone);
      if (!waCheck.valid) {
        setFlowError(waCheck.error ?? "Nombor WhatsApp tidak sah.");
        return;
      }
      if (!draft.ctaButtonText.trim()) {
        setFlowError("Sila masukkan teks butang WhatsApp sebelum meneruskan.");
        return;
      }
    }

    if (draft.step < WIZARD_STEPS.length - 1) {
      goToStep((draft.step + 1) as WizardStepIndex);
      return;
    }

    // Final Step 5 Pre-flight validations
    if (!draft.businessCategory.trim() || !draft.servicesSummary.trim()) {
      setFlowError("Sila lengkapkan maklumat wajib pada Langkah 1 dan Langkah 2 sebelum menjana.");
      return;
    }

    const fullDescription = buildGenerationDescriptionFull(
      draft,
      chosenTemplate.name,
      chosenTemplate.category,
    );
    if (fullDescription.length > MAX_GENERATION_DESCRIPTION_CHARS) {
      setFlowError(
        `Jumlah kandungan konteks melebihi had ${MAX_GENERATION_DESCRIPTION_CHARS} aksara (${fullDescription.length} aksara). Sila ringkaskan penerangan atau senarai produk anda.`,
      );
      return;
    }

    if (starterLimitReached) {
      setFlowError("Had kuota Pakej Starter telah dicapai. Sila naik taraf pelan anda.");
      return;
    }

    if (!apiConfigured) {
      runDemoGenerationSimulation();
      return;
    }

    if (generationInFlight.current) return;
    generationInFlight.current = true;
    setGenerating(true);
    setStep5TimedOut(false);
    setStep5Phase("generating");
    setStep5Stage(1);

    try {
      const profilePayload = {
        business_name: draft.businessName.trim() || null,
        primary_whatsapp:
          draft.whatsappOrderEnabled && draft.whatsappPhone.trim()
            ? draft.whatsappPhone.trim()
            : null,
        primary_phone: draft.officePhone.trim() || null,
        primary_email: draft.contactEmail.trim() || null,
        business_address: draft.location.trim() || null,
      };
      let attempt = wizardAttempt;
      const projectResult = await createOrResumeWizardProject(attempt, {
        display_name: draft.businessName.trim() || "Projek GOSME",
        selected_template_id: draft.templateId,
        profile: profilePayload,
      });
      attempt = projectResult.attempt;
      const projectId = projectResult.projectId;
      await putProjectProfile(projectId, profilePayload).catch(() => undefined);
      setWizardAttempt(attempt);
      setActiveProjectIdState(projectId);
      const chosenSlug = draft.slug.trim().toLowerCase();
      if (chosenSlug) {
        setProjectPreferredSlug(projectId, chosenSlug);
      }

      const requestId = createGenerationRequestId(projectId);
      const authoritative = await startOrResumeDesignGeneration(projectId, requestId, {
        project_id: projectId,
        request_id: requestId,
        page_count: 1,
        package: mapPlanCodeToPackage(planCode),
        design_mode: "template_inspired",
        language: "ms",
        template_inspiration: {
          template_id: draft.templateId,
        },
        business: {
          name: draft.businessName.trim() || "Perniagaan",
          category: chosenTemplate.businessCategorySlug || "general_business",
          description: fullDescription,
        },
      });

      markWizardAttemptSubmitted(attempt, projectId);
      setWizardAttempt({ ...attempt, projectId, submitted: true });
      setActiveProjectId(projectId);
      setActiveGenerationId(authoritative.generation_id);

      if (authoritative.has_sitespec === true) {
        await renderAndShowPreview(projectId, authoritative.generation_id);
        return;
      }

      if (!isGenerationInProgress(authoritative.status)) {
        generationInFlight.current = false;
        setGenerating(false);
        setStep5Phase("error");
        setFlowError("Penjanaan AI gagal dimulakan. Sila cuba semula.");
        return;
      }

      setStep5Stage(2);
      pollTimerRef.current = window.setTimeout(() => {
        void pollGenerationUntilReady(projectId, authoritative.generation_id, 1);
      }, 2500);
    } catch (error) {
      generationInFlight.current = false;
      setGenerating(false);
      setStep5Phase("error");
      if (error instanceof IdentityApiError) {
        setFlowError(error.message);
        return;
      }
      setFlowError("Ralat rangkaian semasa mencipta projek atau memulakan penjanaan AI.");
    }
  }

  return (
    <div className="fp-shell min-h-screen bg-[#F5F4F0] text-[#18181B]">
      <Seo
        title="Bina Laman Web Perniagaan Anda · GOSME"
        description={wizardSeoDescription(apiConfigured)}
        path="/wizard"
        noIndex
      />

      <WizardHeader
        planLabel={planLabel}
        currentStep={draft.step}
        totalSteps={WIZARD_STEPS.length}
        onSaveDraft={saveDraft}
        onReset={beginNewProjectSession}
      />

      <main className="mx-auto w-full max-w-[1280px] px-4 py-5 sm:px-6 sm:py-6">
        {apiConfigured && (wizardBanner.label || wizardBanner.body) ? (
          <div className="mb-4">
            <Alert tone="gosme" title={wizardBanner.label}>
              {wizardBanner.body}
            </Alert>
          </div>
        ) : null}

        {starterLimitReached ? (
          <Card padding="lg" className="border-amber-300 bg-amber-50/80 shadow-xs">
            <div className="space-y-3">
              <span className="inline-flex rounded-full bg-amber-200/80 px-3 py-1 text-xs font-bold text-amber-900">
                Had Pelan Starter (Percuma)
              </span>
              <h2 className="text-xl font-bold text-[#18181B]">
                Kuota 1 laman percuma pelan Starter anda telah digunakan
              </h2>
              <p className="text-sm text-[#3F3F46]">
                Pelan Starter (RM0) membenarkan <strong>1 laman web &amp; 1 subdomain percuma</strong> sepanjang hayat.
                Untuk membina laman web baharu, sila naik taraf ke <strong>Pelan Grow</strong>.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/studio/langganan"
                  className="inline-flex items-center justify-center rounded-xl bg-[#0B7A5C] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#059669]"
                >
                  Naik Taraf ke Pelan Grow
                </Link>
                <Link
                  to="/studio/laman"
                  className="inline-flex items-center justify-center rounded-xl border border-[#DDD9D0] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] transition hover:bg-[#FAF9F6]"
                >
                  Urus Website
                </Link>
              </div>
            </div>
          </Card>
        ) : (
          <form className="space-y-5" onSubmit={onNextOrSubmit}>
            <WizardStepper
              currentStep={draft.step}
              highestReachedStep={highestReachedStep}
              onSelectStep={goToStep}
            />

            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24.5rem]">
              <div className="min-w-0 space-y-5">
                {/* Mobile collapsible preview sits above active step card */}
                <div className="lg:hidden">
                  <WizardLivePreview
                    draft={draft}
                    template={chosenTemplate}
                    logoPreviewUrl={logoPreviewUrl}
                    productImageUrls={productImageUrls}
                    renderedHtml={draft.step === 4 ? renderedHtml : null}
                  />
                </div>

                {/* STEP 1: AKTIVITI PERNIAGAAN */}
                {draft.step === 0 ? (
                  <StepBusinessIdentity
                    draft={draft}
                    onSelectCategory={(category) => {
                      setFlowError(null);
                      updateDraft({
                        businessCategory: category.name,
                        templateId: category.recommendedTemplateId,
                      });
                    }}
                    onCustomCategoryChange={(value) => updateDraft({ customCategory: value })}
                  />
                ) : null}

              {/* STEP 2: MAKLUMAT PERNIAGAAN */}
              {draft.step === 1 ? (
                <StepBusinessInfo
                  draft={draft}
                  subdomainCheckState={subdomainCheckState}
                  subdomainCheckMessage={subdomainCheckMessage}
                  subdomainInputRef={subdomainInputRef}
                  onBusinessNameChange={(value) => {
                    setFlowError(null);
                    setDraft((prev) => {
                      const next: WizardDraftState = {
                        ...prev,
                        businessName: value,
                        slug: prev.isSlugManuallyEdited ? prev.slug : generateSuggestedSlug(value),
                      };
                      writeWizardDraft(next);
                      return next;
                    });
                  }}
                  onSubdomainChange={(value) => {
                    setFlowError(null);
                    const sanitized = value
                      .toLowerCase()
                      .replace(/\s+/g, "-")
                      .replace(/[^a-z0-9-]/g, "");
                    updateDraft({ slug: sanitized, isSlugManuallyEdited: true });
                  }}
                  onTaglineChange={(value) => updateDraft({ tagline: value })}
                  onSummaryChange={(value) => {
                    setFlowError(null);
                    updateDraft({ servicesSummary: value });
                  }}
                  onLocationChange={(value) => updateDraft({ location: value })}
                  onSellingPointsChange={(points) => updateDraft({ sellingPoints: points.slice(0, 5) })}
                />
              ) : null}

              {/* STEP 3: HUBUNGAN & WHATSAPP */}
              {draft.step === 2 ? (
                <StepContactAndContent
                  draft={draft}
                  fallbackImage={chosenTemplate.image}
                  logoPreviewUrl={logoPreviewUrl}
                  productImageUrls={productImageUrls}
                  onUpdateDraft={(patch) => {
                    setFlowError(null);
                    updateDraft(patch);
                  }}
                  onUploadLogo={handleUploadLogo}
                  onRemoveLogo={handleRemoveLogo}
                  onUploadProductImage={handleUploadProductImage}
                  onRemoveProductImage={handleRemoveProductImage}
                />
              ) : null}

              {/* STEP 4: REKA BENTUK WEBSITE */}
              {draft.step === 3 ? (
                <StepDesignSelection
                  draft={draft}
                  onUpdateDraft={(patch) => {
                    setFlowError(null);
                    updateDraft(patch);
                  }}
                />
              ) : null}

              {/* STEP 5: SEMAKAN & JANA */}
              {draft.step === 4 ? (
                <StepReviewAndGenerate
                  draft={draft}
                  chosenTemplate={chosenTemplate}
                  planCode={planCode ?? "starter"}
                  starterLimitReached={starterLimitReached}
                  apiConfigured={apiConfigured}
                  logoPreviewUrl={logoPreviewUrl}
                  productImageUrls={productImageUrls}
                  phase={step5Phase}
                  activeStage={step5Stage}
                  generationError={flowError}
                  generationTimedOut={step5TimedOut}
                  projectId={activeProjectIdState}
                  generationId={activeGenerationId}
                  onJumpToStep={goToStep}
                  onEditSubdomain={() => {
                    goToStep(1);
                    window.setTimeout(() => {
                      subdomainInputRef.current?.focus();
                    }, 80);
                  }}
                  onRetryGeneration={() => {
                    const syntheticEvent = {
                      preventDefault: () => undefined,
                    } as FormEvent<HTMLFormElement>;
                    void onNextOrSubmit(syntheticEvent);
                  }}
                  onRetryRender={() => {
                    if (activeProjectIdState && activeGenerationId) {
                      void renderAndShowPreview(activeProjectIdState, activeGenerationId);
                    }
                  }}
                  onCheckStatus={() => {
                    if (activeProjectIdState && activeGenerationId) {
                      setStep5TimedOut(false);
                      void pollGenerationUntilReady(activeProjectIdState, activeGenerationId, 0);
                    }
                  }}
                  onBackToReview={() => {
                    setFlowError(null);
                    setStep5Phase("review");
                  }}
                  onOpenEditor={handleOpenGrapesEditor}
                  onSimulateDemoFailure={() => {
                    setFlowError(
                      "Simulasi ralat: Pelayan AI sibuk sebentar. Sila klik Cuba Semula.",
                    );
                    setStep5Phase("error");
                  }}
                />
              ) : null}

                {draftNote ? (
                  <p role="status" className="rounded-xl border border-[#0B7A5C]/25 bg-[#ECFDF5] px-4 py-2.5 text-xs font-semibold text-[#0B7A5C]">
                    {draftNote}
                  </p>
                ) : null}
                {flowError ? <Alert tone="danger">{flowError}</Alert> : null}
                {generationNote ? <p className="text-sm text-[#52525B]">{generationNote}</p> : null}
              </div>

              {/* Desktop Persistent Live Preview */}
              <div className="hidden lg:block">
                <WizardLivePreview
                  draft={draft}
                  template={chosenTemplate}
                  logoPreviewUrl={logoPreviewUrl}
                  productImageUrls={productImageUrls}
                  renderedHtml={draft.step === 4 ? renderedHtml : null}
                />
              </div>
            </div>

            {/* Full-width Bottom Action Bar */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[#DDD9D0] bg-white px-5 py-3.5 shadow-[0_1px_3px_rgba(24,24,27,0.04)] sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="gosmeSecondary"
                size="lg"
                disabled={draft.step === 0 || step5Phase === "generating"}
                onClick={() => goToStep((draft.step - 1) as WizardStepIndex)}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Kembali
              </Button>
              {draft.step === WIZARD_STEPS.length - 1 ? (
                <p className="flex items-center gap-2 text-xs text-[#52525B]">
                  <Info size={14} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                  <span>
                    {step5Phase === "ready"
                      ? "Website anda sudah siap dan sedia untuk disunting di Editor."
                      : "Penjanaan mungkin mengambil masa beberapa minit. Kemajuan proses akan dipaparkan."}
                  </span>
                </p>
              ) : null}
              {draft.step === WIZARD_STEPS.length - 1 && step5Phase === "ready" ? (
                <Button
                  type="button"
                  variant="gosme"
                  size="lg"
                  onClick={handleOpenGrapesEditor}
                >
                  <ExternalLink size={16} aria-hidden="true" />
                  Edit di Editor
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="gosme"
                  size="lg"
                  loading={generating}
                  disabled={
                    generating ||
                    step5Phase === "generating" ||
                    starterLimitReached ||
                    (draft.step === 0 &&
                      (!draft.businessCategory.trim() ||
                        (draft.businessCategory === "Lain-lain" && !draft.customCategory.trim()))) ||
                    (draft.step === 1 && !draft.servicesSummary.trim()) ||
                    (draft.step === 2 &&
                      draft.whatsappOrderEnabled &&
                      (!validateWhatsappPhone(draft.whatsappPhone).valid ||
                        !draft.ctaButtonText.trim())) ||
                    (draft.step === 4 &&
                      (!draft.businessCategory.trim() ||
                        !draft.servicesSummary.trim() ||
                        buildGenerationDescriptionFull(
                          draft,
                          chosenTemplate.name,
                          chosenTemplate.category,
                        ).length > MAX_GENERATION_DESCRIPTION_CHARS))
                  }
                >
                  {draft.step === WIZARD_STEPS.length - 1 ? (
                    <>
                      <Sparkles size={16} aria-hidden="true" />
                      {generating ? "Sedang Menjana…" : "Jana Website"}
                    </>
                  ) : (
                    <>
                      Teruskan
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </Button>
              )}
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
