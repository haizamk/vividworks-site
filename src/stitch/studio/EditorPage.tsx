import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  Paintbrush,
  PanelLeft,
  PanelRight,
  Redo2,
  Save,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  SquareDashed,
  Tablet,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { Logo } from "../../components/brand/Logo.tsx";
import { Seo } from "../../components/seo/Seo.tsx";
import { EditorPublishModal } from "../../components/studio/EditorPublishModal.tsx";
import { KoleksiMediaModal } from "../../components/studio/KoleksiMediaModal.tsx";
import { MobileTextEditModal } from "../../components/editor/MobileTextEditModal.tsx";
import type {
  GrapesDeviceName,
  GrapesEditorExport,
  GrapesEditorState,
  SelectedTextSnapshot,
} from "../../components/editor/GrapesSpikeCanvas.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Modal } from "../../components/ui/Modal.tsx";
import { useBackendProject } from "../../hooks/useBackendProject.ts";
import { useEnsureEditorProjectQuery } from "../../hooks/useEnsureEditorProjectQuery.ts";
import { useGrapesEditorSource } from "../../hooks/useGrapesEditorSource.ts";
import { useTenantProfile } from "../../hooks/useTenantProfile.ts";
import {
  dispatchAiImageGeneration,
  fetchAiRoutingJob,
  fetchAiRoutingQuota,
  type AiRoutingQuotaResponse,
} from "../../lib/aiRoutingApi.ts";
import {
  fetchCustomerUploads,
  uploadCustomerMedia,
  type CustomerUploadedMedia,
} from "../../lib/customerMediaApi.ts";
import { injectAnimatedTextRuntimeIntoHtml } from "../../lib/animatedTextRuntime.ts";
import { cx } from "../../lib/cx.ts";
import { IdentityApiError, laravelIdentityApiBase } from "../../lib/identityApi.ts";
import { putGenerationGrapesDraft } from "../../lib/projectApi.ts";
import {
  getProjectPreferredSlug,
  readWizardAttempt,
  setProjectPreferredSlug,
} from "../../lib/projectSession.ts";
import { readWizardDraft } from "../../lib/wizardDraft.ts";
import { demoUser } from "../demo.ts";
import { StudioShell } from "./Shell.tsx";

const grapesSpikeEnabled = import.meta.env.VITE_GRAPES_SPIKE_ENABLED === "true";
const GrapesSpikeCanvas = lazy(() =>
  import("../../components/editor/GrapesSpikeCanvas.tsx").then((module) => ({
    default: module.GrapesSpikeCanvas,
  })),
);

type Device = "desktop" | "tablet" | "phone";
type LeftTab = "blocks" | "layers" | "media";
type RightTab = "styles" | "traits";
type Block = { id: number; kind: string; text: string };

const deviceMap: Record<Device, GrapesDeviceName> = {
  desktop: "Desktop",
  tablet: "Tablet",
  phone: "Mobile",
};

const quickMediaPresets = [
  { label: "Dapur & Kafe", url: "/templates/food-restaurant-desktop.svg" },
  { label: "Klinik & Kesihatan", url: "/templates/klinik-kesihatan-desktop.svg" },
  { label: "Kedai & Runcit", url: "/templates/modern-commerce-desktop.svg" },
  { label: "Butik & Fesyen", url: "/templates/fesyen-muslimah-desktop.svg" },
] as const;

const fallbackPalette = [
  { kind: "Tajuk", text: "Nikmati selera warisan, dengan sentuhan baharu." },
  { kind: "Teks", text: "Perenggan contoh untuk menu dan suasana kafe." },
  { kind: "WhatsApp", text: "Butang WhatsApp demo. Tiada sembang dibuka." },
  { kind: "Gambar", text: "Slot gambar. Tiada muat naik ke pelayan." },
];

export function EditorPage() {
  const location = useLocation();
  const projectId = useEnsureEditorProjectQuery();
  const locationState = location.state as { insert?: string; preferredSlug?: string } | null;
  const inserted = locationState?.insert;
  const locationPreferredSlug = locationState?.preferredSlug?.trim().toLowerCase() || null;

  // Fallback local demo state (only used when VITE_GRAPES_SPIKE_ENABLED !== "true")
  const initial = useMemo<Block[]>(() => {
    const blocks: Block[] = [{ id: 1, kind: "Tajuk", text: "Nikmati selera warisan, dengan sentuhan baharu." }];
    if (inserted) blocks.push({ id: 2, kind: "AI demo", text: inserted });
    return blocks;
  }, [inserted]);
  const [history, setHistory] = useState<Block[][]>([initial]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(initial[0]?.id ?? 1);
  const nextId = useRef(initial.length + 1);
  const blocks = history[index] ?? initial;

  // Pro GrapesJS Studio UI state
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<Device>(() =>
    typeof window !== "undefined" && window.innerWidth < 768 ? "phone" : "desktop",
  );
  const [leftTab, setLeftTab] = useState<LeftTab>("blocks");
  const [rightTab, setRightTab] = useState<RightTab>("styles");
  const [showLeftPanel, setShowLeftPanel] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
  );
  const [showRightPanel, setShowRightPanel] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [blockSearch, setBlockSearch] = useState("");
  const [customImageUrl, setCustomImageUrl] = useState("");
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [uploadedMedia, setUploadedMedia] = useState<CustomerUploadedMedia[]>([]);
  const [mediaQuota, setMediaQuota] = useState<AiRoutingQuotaResponse | null>(null);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<{ tone: "info" | "success" | "error"; text: string } | null>(null);
  const [editorAiPrompt, setEditorAiPrompt] = useState("");
  const [editorAiRatio, setEditorAiRatio] = useState<"16:9" | "1:1" | "3:2">("16:9");
  const [generatingEditorAi, setGeneratingEditorAi] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [codeTab, setCodeTab] = useState<"html" | "css">("html");
  const [copiedCode, setCopiedCode] = useState(false);
  const [importHtml, setImportHtml] = useState("");
  const [importCss, setImportCss] = useState("");

  // External GrapesJS panel container elements
  const [blocksEl, setBlocksEl] = useState<HTMLDivElement | null>(null);
  const [layersEl, setLayersEl] = useState<HTMLDivElement | null>(null);
  const [selectorsEl, setSelectorsEl] = useState<HTMLDivElement | null>(null);
  const [stylesEl, setStylesEl] = useState<HTMLDivElement | null>(null);
  const [traitsEl, setTraitsEl] = useState<HTMLDivElement | null>(null);

  const [grapesExport, setGrapesExport] = useState<GrapesEditorExport | null>(null);
  const [koleksiMediaOpen, setKoleksiMediaOpen] = useState(false);
  const [textEditModalOpen, setTextEditModalOpen] = useState(false);
  const [textEditSnapshot, setTextEditSnapshot] = useState<SelectedTextSnapshot | null>(null);
  const [grapesState, setGrapesState] = useState<GrapesEditorState>({
    canUndo: false,
    canRedo: false,
    selectedLabel: null,
    selectedIsImageSlot: false,
    selectedImageUrl: null,
    selectedIsAnimatedText: false,
    selectedIsTextEditable: false,
    selectedTextPreview: "",
    selectedFontFamily: "",
    selectedFontSize: "",
    selectedColor: "",
    outlines: true,
    preview: false,
  });
  const [grapesSaveState, setGrapesSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [grapesSaveNote, setGrapesSaveNote] = useState<string | null>(null);

  const apiProject = Boolean(projectId) && laravelIdentityApiBase().length > 0;
  const apiConfigured = laravelIdentityApiBase().length > 0;

  async function refreshEditorMediaLibrary() {
    if (!apiConfigured) return;
    setMediaLoading(true);
    try {
      const [uploads, quotaRes] = await Promise.all([
        fetchCustomerUploads().catch(() => [] as CustomerUploadedMedia[]),
        fetchAiRoutingQuota().catch(() => null),
      ]);
      setUploadedMedia(uploads);
      if (quotaRes) setMediaQuota(quotaRes);
    } finally {
      setMediaLoading(false);
    }
  }

  useEffect(() => {
    if (leftTab === "media" && apiConfigured) {
      void refreshEditorMediaLibrary();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftTab, apiConfigured]);

  async function handleCustomerFileUpload(file: File | undefined) {
    if (!file) return;
    setMediaNotice({ tone: "info", text: "Mengoptimumkan & memuat naik gambar…" });
    setUploadingMedia(true);
    try {
      const uploaded = await uploadCustomerMedia(file, projectId);
      setUploadedMedia((prev) => [uploaded, ...prev]);
      grapesExport?.insertImageUrl(uploaded.public_url, uploaded.label);
      setMediaNotice({
        tone: "success",
        text: grapesState.selectedIsImageSlot
          ? "Gambar berjaya dimuat naik & terus diganti pada slot pilihan!"
          : "Gambar berjaya dimuat naik & disisip ke kanvas!",
      });
    } catch (error) {
      setMediaNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Gagal memuat naik gambar.",
      });
    } finally {
      setUploadingMedia(false);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  }

  async function handleGenerateEditorAiImage(event: React.FormEvent) {
    event.preventDefault();
    const trimmedPrompt = editorAiPrompt.trim();
    if (!trimmedPrompt || !projectId) return;
    setGeneratingEditorAi(true);
    setMediaNotice({ tone: "info", text: "Menjana imej AI…" });
    try {
      const assetId = `editor-${Date.now().toString(36)}`;
      const res = await dispatchAiImageGeneration({
        idempotency_key: `editor-${projectId}-${assetId}`,
        website_id: projectId,
        asset_id: assetId,
        prompt_en: trimmedPrompt,
        aspect_ratio: editorAiRatio,
      });
      if (!res.job_id) {
        throw new Error(res.message ?? "Gagal memulakan penjanaan imej AI.");
      }
      let finalUrl: string | null = null;
      for (let attempt = 0; attempt < 36; attempt += 1) {
        const job = await fetchAiRoutingJob(res.job_id);
        if (job.status === "succeeded") {
          finalUrl = job.generated_images?.[0]?.public_url ?? null;
          break;
        }
        if (job.status === "failed" || job.status === "timed_out") {
          throw new Error(job.error_message ?? "Penjanaan imej AI gagal.");
        }
        await new Promise<void>((resolve) => window.setTimeout(resolve, 2500));
      }
      if (finalUrl) {
        grapesExport?.insertImageUrl(finalUrl, trimmedPrompt.slice(0, 80));
        setMediaNotice({ tone: "success", text: "Imej AI siap & terus dimasukkan ke kanvas!" });
        setEditorAiPrompt("");
      } else {
        setMediaNotice({ tone: "info", text: "Imej masih diproses. Klik semula bila muncul di bawah." });
      }
      void refreshEditorMediaLibrary();
    } catch (error) {
      setMediaNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Gagal menjana imej AI.",
      });
    } finally {
      setGeneratingEditorAi(false);
    }
  }

  const editorImageLedger = mediaQuota?.ledgers.find(
    (l) => l.bucket === "image_cycle" || l.bucket === "image_lifetime",
  );
  const editorImageRemaining = mediaQuota
    ? editorImageLedger
      ? editorImageLedger.remaining
      : mediaQuota.plan.image_quota_limit
    : null;
  const editorImageLimit = mediaQuota?.plan.image_quota_limit ?? null;
  const { state: backendState } = useBackendProject(projectId);
  const { publishSlug, state: tenantState } = useTenantProfile(apiProject);
  const publishParentHost =
    tenantState.kind === "ready" ? tenantState.profile.publish_parent_host ?? null : null;

  const publishedProjectSlug =
    backendState.kind === "ready"
      ? backendState.project.publication?.slug?.trim().toLowerCase() || null
      : null;

  useEffect(() => {
    const nextSlug = publishedProjectSlug || locationPreferredSlug;
    if (projectId && nextSlug) {
      setProjectPreferredSlug(projectId, nextSlug);
    }
  }, [projectId, publishedProjectSlug, locationPreferredSlug]);

  const storedPreferredSlug = projectId ? getProjectPreferredSlug(projectId) : null;
  const wizardAttemptProjectId = readWizardAttempt()?.projectId ?? null;
  const draftPreferredSlug =
    projectId && wizardAttemptProjectId === projectId
      ? readWizardDraft()?.slug?.trim().toLowerCase() || null
      : null;
  const effectivePublishSlug =
    publishedProjectSlug || locationPreferredSlug || storedPreferredSlug || draftPreferredSlug || publishSlug;
  const rawPlanCode =
    tenantState.kind === "ready" && "plan_code" in tenantState.profile
      ? String((tenantState.profile as { plan_code?: string }).plan_code ?? "starter").toLowerCase()
      : "starter";
  const planTier: "starter" | "grow" | "pro" =
    rawPlanCode === "pro" ? "pro" : rawPlanCode === "grow" ? "grow" : "starter";
  const publishGenerationId =
    backendState.kind === "ready" && backendState.generation?.has_sitespec
      ? backendState.generation.generation_id
      : null;
  const projectDisplayName =
    backendState.kind === "ready" ? backendState.project.display_name : demoUser.business;

  const editorSource = useGrapesEditorSource(
    grapesSpikeEnabled && publishGenerationId ? publishGenerationId : null,
  );
  const grapesInitialHtml = editorSource.kind === "ready" ? editorSource.html : undefined;
  const grapesInitialCss = editorSource.kind === "ready" ? editorSource.css : undefined;
  const grapesFontUrls = editorSource.kind === "ready" ? editorSource.fontUrls : undefined;

  // Sync browser Fullscreen API state (handles Esc key cleanly)
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Close mobile overlay drawers on Escape
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || textEditModalOpen) return;
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        setShowLeftPanel(false);
        setShowRightPanel(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [textEditModalOpen]);

  // Default mobile viewport to Mobile canvas device when editor mounts
  const didInitMobileDeviceRef = useRef(false);
  useEffect(() => {
    if (!grapesExport || didInitMobileDeviceRef.current) return;
    didInitMobileDeviceRef.current = true;
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      grapesExport.setDevice("Mobile");
      setDevice("phone");
    }
  }, [grapesExport]);

  function toggleLeftPanel() {
    setShowLeftPanel((prev) => {
      const next = !prev;
      if (next && typeof window !== "undefined" && window.innerWidth < 768) {
        setShowRightPanel(false);
      }
      return next;
    });
  }

  function toggleRightPanel() {
    setShowRightPanel((prev) => {
      const next = !prev;
      if (next && typeof window !== "undefined" && window.innerWidth < 768) {
        setShowLeftPanel(false);
      }
      return next;
    });
  }

  function openTextEditorModal() {
    const snap = grapesExport?.getSelectedTextSnapshot();
    if (!snap) return;
    setTextEditSnapshot(snap);
    setTextEditModalOpen(true);
  }

  // Filter GrapesJS block cards in the DOM cleanly when user searches
  useEffect(() => {
    if (!blocksEl) return;
    const needle = blockSearch.trim().toLowerCase();
    const cards = blocksEl.querySelectorAll<HTMLElement>(".gjs-block");
    cards.forEach((card) => {
      const label = (card.textContent ?? "").toLowerCase();
      card.style.display = !needle || label.includes(needle) ? "" : "none";
    });
  }, [blockSearch, blocksEl, leftTab]);

  function handleDeviceChange(next: Device) {
    setDevice(next);
    grapesExport?.setDevice(deviceMap[next]);
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await (workspaceRef.current ?? document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }

  async function onSaveGrapesDraft() {
    if (!publishGenerationId || !grapesExport) return;
    setGrapesSaveState("saving");
    setGrapesSaveNote(null);
    try {
      const result = await putGenerationGrapesDraft(publishGenerationId, {
        html: grapesExport.getHtml(),
        css: grapesExport.getCss(),
        rerender: true,
      });
      setGrapesSaveState("saved");
      setGrapesSaveNote(
        result.preview_updated
          ? `Disimpan (${result.saved_at})`
          : `Draf disimpan (${result.saved_at})`,
      );
    } catch (error) {
      setGrapesSaveState("error");
      setGrapesSaveNote(
        error instanceof IdentityApiError ? error.message : "Gagal menyimpan draf ke API.",
      );
    }
  }

  useEffect(() => {
    if (grapesState.selectedIsAnimatedText) {
      setShowRightPanel(true);
      setRightTab("traits");
    }
  }, [grapesState.selectedIsAnimatedText]);

  function downloadFullHtml() {
    if (!grapesExport) return;
    const html = grapesExport.getHtml();
    const css = grapesExport.getCss();
    const rawDoc = `<!doctype html>\n<html lang="ms">\n<head>\n<meta charset="utf-8" />\n<meta name="viewport" content="width=device-width,initial-scale=1" />\n<title>${projectDisplayName}</title>\n<style>\n${css}\n</style>\n</head>\n<body>\n${html}\n</body>\n</html>`;
    const doc = injectAnimatedTextRuntimeIntoHtml(rawDoc);
    const blob = new Blob([doc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectDisplayName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "gosme-site"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ============================================================================
  // FULL-BLEED GOSME VISUAL STUDIO (GrapesJS Pro Mode)
  // ============================================================================
  if (grapesSpikeEnabled) {
    const exportedHtml = codeModalOpen && grapesExport ? grapesExport.getHtml() : "";
    const exportedCss = codeModalOpen && grapesExport ? grapesExport.getCss() : "";

    return (
      <div
        ref={workspaceRef}
        className="fp-shell flex h-screen flex-col overflow-hidden bg-[#F9F9F8] text-[#18181B]"
      >
        <Seo title={`Editor · ${projectDisplayName}`} description="GOSME Visual Studio" path="/studio/editor" noIndex />

        {/* TOP STUDIO TOOLBAR (h-14, editorial hairline) */}
        <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E8EAE8] bg-white px-3 sm:px-4">
          {/* Left: Back + Brand + Project Name */}
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/studio/laman"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 text-xs font-medium text-[#051303] transition-colors hover:border-[#051303]"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span className="hidden sm:inline">Studio</span>
            </Link>

            <span className="hidden h-4 w-px bg-[#E8EAE8] sm:block" aria-hidden="true" />

            <div className="hidden sm:block">
              <Logo size="sm" markOnly />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-xs font-semibold text-[#051303] sm:text-sm">{projectDisplayName}</p>
                {editorSource.kind === "ready" ? (
                  <span className="hidden rounded-full bg-[#EAF5F0] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0F6B54] uppercase xl:inline-block">
                    {editorSource.source === "draft" ? "DRAF" : "SEDIA"}
                  </span>
                ) : null}
              </div>
              {grapesSaveNote ? (
                <p
                  className={cx(
                    "truncate font-mono text-[10px]",
                    grapesSaveState === "error" ? "text-[#9F1D35]" : "text-[#0F6B54]",
                  )}
                >
                  {grapesSaveNote}
                </p>
              ) : null}
            </div>
          </div>

          {/* Center: Device Switcher + Undo/Redo + Outlines + Preview + Fullscreen + Code/Import/Clear */}
          <div className="hidden items-center gap-1.5 md:flex">
            <div
              className="inline-flex items-center rounded-full border border-[#E8EAE8] bg-[#F9F9F8] p-0.5"
              role="group"
              aria-label="Paparan peranti"
            >
              {(["desktop", "tablet", "phone"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={device === item}
                  onClick={() => handleDeviceChange(item)}
                  title={item === "desktop" ? "Desktop" : item === "tablet" ? "Tablet" : "Telefon"}
                  className={cx(
                    "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors",
                    device === item ? "bg-[#051303] text-white" : "text-[#52525B] hover:text-[#051303]",
                  )}
                >
                  {item === "desktop" ? (
                    <Monitor size={13} aria-hidden="true" />
                  ) : item === "tablet" ? (
                    <Tablet size={13} aria-hidden="true" />
                  ) : (
                    <Smartphone size={13} aria-hidden="true" />
                  )}
                  <span className="hidden 2xl:inline">
                    {item === "desktop" ? "Desktop" : item === "tablet" ? "Tablet" : "Telefon"}
                  </span>
                </button>
              ))}
            </div>

            <span className="h-4 w-px bg-[#E8EAE8]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => grapesExport?.undo()}
              disabled={!grapesState.canUndo}
              title="Buat asal (Undo)"
              aria-label="Buat asal"
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-white text-[#051303] transition-colors hover:bg-[#F3F4F3] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => grapesExport?.redo()}
              disabled={!grapesState.canRedo}
              title="Buat semula (Redo)"
              aria-label="Buat semula"
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-white text-[#051303] transition-colors hover:bg-[#F3F4F3] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Redo2 size={14} aria-hidden="true" />
            </button>

            <span className="h-4 w-px bg-[#E8EAE8]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => grapesExport?.toggleOutlines()}
              aria-pressed={grapesState.outlines}
              title="Garis panduan blok"
              aria-label="Garis panduan blok"
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-full border transition-colors",
                grapesState.outlines
                  ? "border-[#051303] bg-[#051303] text-white"
                  : "border-[#E8EAE8] bg-white text-[#52525B] hover:text-[#051303]",
              )}
            >
              <SquareDashed size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => grapesExport?.togglePreview()}
              aria-pressed={grapesState.preview}
              title="Mod pratonton"
              aria-label="Mod pratonton"
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-full border transition-colors",
                grapesState.preview
                  ? "border-[#0F6B54] bg-[#0F6B54] text-white"
                  : "border-[#E8EAE8] bg-white text-[#52525B] hover:text-[#051303]",
              )}
            >
              <Eye size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-pressed={isFullscreen}
              title={isFullscreen ? "Keluar Skrin Penuh" : "Skrin Penuh (Fullscreen)"}
              aria-label={isFullscreen ? "Keluar skrin penuh" : "Skrin penuh"}
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-full border transition-colors",
                isFullscreen
                  ? "border-[#051303] bg-[#051303] text-white"
                  : "border-[#E8EAE8] bg-white text-[#52525B] hover:text-[#051303]",
              )}
            >
              {isFullscreen ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
            </button>

            <span className="h-4 w-px bg-[#E8EAE8]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => {
                setCopiedCode(false);
                setCodeModalOpen(true);
              }}
              title="Lihat & Eksport Kod HTML/CSS"
              aria-label="Lihat kod"
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-white text-[#52525B] transition-colors hover:border-[#051303] hover:text-[#051303]"
            >
              <Code2 size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setImportHtml(grapesExport?.getHtml() ?? "");
                setImportCss(grapesExport?.getCss() ?? "");
                setImportModalOpen(true);
              }}
              title="Import Kod HTML/CSS"
              aria-label="Import kod"
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-white text-[#52525B] transition-colors hover:border-[#051303] hover:text-[#051303]"
            >
              <FileCode2 size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setClearModalOpen(true)}
              title="Kosongkan Kanvas"
              aria-label="Kosongkan kanvas"
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-white text-[#52525B] transition-colors hover:border-[#9F1D35] hover:text-[#9F1D35]"
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>

          {/* Right: Panel Toggles + Preview Link + Save Draft + Publish */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title="Skrin Penuh"
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-white text-[#051303] md:hidden"
            >
              {isFullscreen ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={toggleLeftPanel}
              aria-pressed={showLeftPanel}
              title="Tunjuk/sembunyi panel kiri"
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-full border transition-colors",
                showLeftPanel
                  ? "border-[#E8EAE8] bg-[#F3F4F3] text-[#051303]"
                  : "border-[#E8EAE8] bg-white text-[#71717A]",
              )}
            >
              <PanelLeft size={14} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleRightPanel}
              aria-pressed={showRightPanel}
              title="Tunjuk/sembunyi panel gaya"
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-full border transition-colors",
                showRightPanel
                  ? "border-[#E8EAE8] bg-[#F3F4F3] text-[#051303]"
                  : "border-[#E8EAE8] bg-white text-[#71717A]",
              )}
            >
              <PanelRight size={14} aria-hidden="true" />
            </button>

            {publishGenerationId ? (
              <Link
                to={`/studio/preview?generation=${encodeURIComponent(publishGenerationId)}`}
                className="hidden h-8 items-center gap-1 rounded-full border border-[#E8EAE8] bg-white px-3 text-xs font-medium text-[#051303] transition-colors hover:border-[#051303] 2xl:inline-flex"
              >
                Pratonton
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            ) : null}

            {publishGenerationId ? (
              <button
                type="button"
                disabled={!grapesExport || grapesSaveState === "saving"}
                onClick={() => void onSaveGrapesDraft()}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#051303] bg-white px-3.5 text-xs font-medium text-[#051303] transition-colors hover:bg-[#F3F4F3] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {grapesSaveState === "saved" ? (
                  <Check size={13} className="text-[#0F6B54]" aria-hidden="true" />
                ) : (
                  <Save size={13} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {grapesSaveState === "saving" ? "Menyimpan…" : "Simpan Draf"}
                </span>
              </button>
            ) : null}

            <button
              type="button"
              disabled={!publishGenerationId && apiProject}
              onClick={() => setPublishOpen(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#051303] px-4 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {publishGenerationId ? "Terbitkan" : apiProject ? "Sedang Sedia" : "Terbit Demo"}
            </button>
          </div>
        </header>

        {/* Status alert bar if loading or error */}
        {editorSource.kind === "loading" || editorSource.kind === "error" ? (
          <div
            className={cx(
              "flex items-center justify-between border-b px-4 py-2 text-xs",
              editorSource.kind === "error"
                ? "border-[#F2BCC6] bg-[#FDF1F3] text-[#9F1D35]"
                : "border-[#E8EAE8] bg-[#F9F9F8] text-[#52525B]",
            )}
            role="status"
          >
            <span>
              {editorSource.kind === "loading"
                ? "Memuatkan kandungan laman daripada pelayan…"
                : editorSource.message}
            </span>
            {editorSource.kind === "error" && publishGenerationId ? (
              <Link
                to={`/studio/preview?generation=${encodeURIComponent(publishGenerationId)}`}
                className="font-semibold underline"
              >
                Buka Pratonton Studio
              </Link>
            ) : null}
          </div>
        ) : null}

        {/* MAIN 3-COLUMN STUDIO WORKSPACE */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {(showLeftPanel || showRightPanel) && !grapesState.preview ? (
            <button
              type="button"
              aria-label="Tutup panel"
              onClick={() => {
                setShowLeftPanel(false);
                setShowRightPanel(false);
              }}
              className="fixed inset-0 z-30 bg-black/40 md:hidden"
            />
          ) : null}

          {/* LEFT SIDEBAR: Blok (28 komponen + carian) / Lapisan / Media */}
          <aside
            className={cx(
              "flex w-64 shrink-0 flex-col border-r border-[#E8EAE8] bg-white max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:w-[min(22rem,88vw)] max-md:shadow-2xl",
              showLeftPanel && !grapesState.preview ? "flex" : "hidden",
            )}
          >
            <div className="flex items-center gap-1 border-b border-[#E8EAE8] p-2">
              <div className="grid min-w-0 flex-1 grid-cols-3 gap-1">
              {(
                [
                  { id: "blocks", label: "Blok", icon: Grid2x2 },
                  { id: "layers", label: "Lapisan", icon: Layers },
                  { id: "media", label: "Media", icon: ImageIcon },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeftTab(tab.id)}
                  className={cx(
                    "inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-full text-[11px] font-medium transition-colors",
                    leftTab === tab.id ? "bg-[#051303] text-white" : "text-[#52525B] hover:bg-[#F3F4F3] hover:text-[#051303]",
                  )}
                >
                  <tab.icon size={12} aria-hidden="true" />
                  {tab.label}
                </button>
              ))}
              </div>
              <button
                type="button"
                onClick={() => setShowLeftPanel(false)}
                aria-label="Tutup panel kiri"
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-[#F9F9F8] text-[#52525B] hover:text-[#051303] md:hidden"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            {leftTab === "blocks" ? (
              <div className="border-b border-[#E8EAE8] p-2.5">
                <div className="relative">
                  <Search
                    size={13}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#71717A]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={blockSearch}
                    onChange={(event) => setBlockSearch(event.target.value)}
                    placeholder="Cari blok (cth. borang, peta)…"
                    className="h-8 w-full rounded-full border border-[#E8EAE8] bg-[#F9F9F8] pr-3 pl-8 text-xs text-[#051303] placeholder:text-[#71717A] focus:border-[#051303] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            ) : null}

            <div className="gosme-gjs-panel min-h-0 flex-1 overflow-y-auto">
              <div ref={setBlocksEl} className={leftTab === "blocks" ? "block" : "hidden"} />
              <div ref={setLayersEl} className={leftTab === "layers" ? "block" : "hidden"} />

              {leftTab === "media" ? (
                <div className="space-y-4 p-3">
                  <div
                    className={cx(
                      "rounded-lg border px-2.5 py-2 text-[11px] leading-snug",
                      grapesState.selectedIsImageSlot
                        ? "border-[#0B7A5C]/30 bg-[#ECFDF5] font-medium text-[#0B7A5C]"
                        : "border-[#E8EAE8] bg-[#F9F9F8] text-[#52525B]",
                    )}
                  >
                    {grapesState.selectedIsImageSlot
                      ? "Slot gambar dipilih — klik mana-mana gambar untuk ganti terus (1-klik)."
                      : "Tip: Klik kotak gambar/kelabu di kanvas dahulu (atau double-click), kemudian pilih gambar di bawah."}
                  </div>

                  {apiConfigured ? (
                    <button
                      type="button"
                      onClick={() => setKoleksiMediaOpen(true)}
                      className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#0F6B54] bg-[#E8F3EF] text-xs font-bold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white"
                    >
                      <ImageIcon size={14} aria-hidden="true" />
                      Buka Koleksi Media &amp; Video
                    </button>
                  ) : null}

                  {mediaNotice ? (
                    <div
                      role="status"
                      className={cx(
                        "rounded-lg border px-2.5 py-2 text-[11px]",
                        mediaNotice.tone === "success" && "border-[#0B7A5C]/30 bg-[#ECFDF5] text-[#0B7A5C]",
                        mediaNotice.tone === "error" && "border-red-200 bg-red-50 text-red-700",
                        mediaNotice.tone === "info" && "border-sky-200 bg-sky-50 text-sky-800",
                      )}
                    >
                      {mediaNotice.text}
                    </div>
                  ) : null}

                  {/* 1. Muat Naik Gambar Sendiri */}
                  <div>
                    <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#52525B] uppercase">
                      MUAT NAIK GAMBAR ANDA
                    </p>
                    <input
                      ref={uploadInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(event) => void handleCustomerFileUpload(event.target.files?.[0])}
                    />
                    <button
                      type="button"
                      disabled={!apiConfigured || uploadingMedia}
                      onClick={() => uploadInputRef.current?.click()}
                      className="mt-2 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#0B7A5C] bg-[#0B7A5C] text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {uploadingMedia ? (
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload size={14} aria-hidden="true" />
                      )}
                      {uploadingMedia ? "Memuat naik…" : "Muat Naik Gambar Anda"}
                    </button>
                    <p className="mt-1 text-center text-[10px] text-[#71717A]">
                      JPG, PNG, WebP — dioptimumkan automatik
                    </p>
                  </div>

                  {/* 2. Jana Imej AI Terus Dalam Editor */}
                  {apiProject ? (
                    <div className="border-t border-[#E8EAE8] pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#52525B] uppercase">
                          JANA IMEJ AI
                        </p>
                        {editorImageRemaining !== null && editorImageLimit !== null ? (
                          <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#0B7A5C]">
                            Baki: {editorImageRemaining}/{editorImageLimit}
                          </span>
                        ) : null}
                      </div>
                      <form className="mt-2 space-y-2" onSubmit={(e) => void handleGenerateEditorAiImage(e)}>
                        <textarea
                          rows={2}
                          value={editorAiPrompt}
                          onChange={(e) => setEditorAiPrompt(e.target.value)}
                          placeholder="Cth: Modern Malaysian bungalow exterior, daylight, no text"
                          className="w-full rounded-xl border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-xs text-[#051303] focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
                        />
                        <div className="flex gap-1.5">
                          <select
                            value={editorAiRatio}
                            onChange={(e) => setEditorAiRatio(e.target.value as "16:9" | "1:1" | "3:2")}
                            aria-label="Nisbah imej AI"
                            className="h-8 rounded-full border border-[#E8EAE8] bg-white px-2.5 text-[11px] font-medium text-[#051303]"
                          >
                            <option value="16:9">16:9</option>
                            <option value="1:1">1:1</option>
                            <option value="3:2">3:2</option>
                          </select>
                          <button
                            type="submit"
                            disabled={
                              generatingEditorAi ||
                              !editorAiPrompt.trim() ||
                              (editorImageRemaining !== null && editorImageRemaining <= 0)
                            }
                            className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#051303] text-xs font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {generatingEditorAi ? (
                              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <Sparkles size={13} aria-hidden="true" />
                            )}
                            {generatingEditorAi ? "Menjana…" : "Jana & Ganti"}
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : null}

                  {/* 3. Gambar Saya (Muat Naik & Imej AI) */}
                  {apiConfigured ? (
                    <div className="border-t border-[#E8EAE8] pt-3">
                      <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#52525B] uppercase">
                        GAMBAR SAYA ({uploadedMedia.length + (mediaQuota?.generated_images.length ?? 0)})
                      </p>
                      {mediaLoading &&
                      uploadedMedia.length === 0 &&
                      (mediaQuota?.generated_images.length ?? 0) === 0 ? (
                        <p className="mt-2 text-[11px] text-[#71717A]">Memuatkan galeri…</p>
                      ) : uploadedMedia.length === 0 &&
                        (mediaQuota?.generated_images.length ?? 0) === 0 ? (
                        <p className="mt-2 text-[11px] text-[#71717A]">
                          Belum ada gambar. Muat naik gambar anda atau jana imej AI di atas.
                        </p>
                      ) : (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {uploadedMedia.map((item) => (
                            <button
                              key={`up-${item.id}`}
                              type="button"
                              onClick={() => grapesExport?.insertImageUrl(item.public_url, item.label)}
                              className="group relative cursor-pointer overflow-hidden rounded-lg border border-[#E8EAE8] bg-[#F9F9F8] text-left transition hover:border-[#0B7A5C]"
                              title={item.label}
                            >
                              <img
                                src={item.public_url}
                                alt={item.label}
                                className="aspect-[16/10] w-full object-cover"
                              />
                              <span className="absolute top-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                                Muat Naik
                              </span>
                            </button>
                          ))}
                          {(mediaQuota?.generated_images ?? []).map((img) => (
                            <button
                              key={`ai-${img.id}`}
                              type="button"
                              onClick={() =>
                                grapesExport?.insertImageUrl(
                                  img.public_url,
                                  img.alt_text || img.asset_id,
                                )
                              }
                              className="group relative cursor-pointer overflow-hidden rounded-lg border border-[#E8EAE8] bg-[#F9F9F8] text-left transition hover:border-[#0B7A5C]"
                              title={img.prompt_en}
                            >
                              <img
                                src={img.public_url}
                                alt={img.alt_text || img.asset_id}
                                className="aspect-[16/10] w-full object-cover"
                              />
                              <span className="absolute top-1 left-1 rounded bg-[#0B7A5C]/90 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                                AI
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : null}

                  <div className="border-t border-[#E8EAE8] pt-3">
                    <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#52525B] uppercase">
                      MASUKKAN URL GAMBAR
                    </p>
                    <form
                      className="mt-2 space-y-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const trimmed = customImageUrl.trim();
                        if (!trimmed) return;
                        grapesExport?.insertImageUrl(trimmed);
                        setCustomImageUrl("");
                      }}
                    >
                      <input
                        type="url"
                        value={customImageUrl}
                        onChange={(event) => setCustomImageUrl(event.target.value)}
                        placeholder="https://…/gambar.webp"
                        className="h-9 w-full rounded-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 text-xs text-[#051303] focus:border-[#051303] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-8 w-full cursor-pointer rounded-full bg-[#051303] text-xs font-medium text-white hover:opacity-90"
                      >
                        Sisip ke Kanvas
                      </button>
                    </form>
                  </div>

                  <div className="border-t border-[#E8EAE8] pt-3">
                    <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#52525B] uppercase">
                      VISUAL CONTOH PANTAS
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-2.5">
                      {quickMediaPresets.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => grapesExport?.insertImageUrl(preset.url, preset.label)}
                          className="group overflow-hidden border border-[#E8EAE8] bg-[#F9F9F8] text-left transition-colors hover:border-[#051303]"
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="aspect-[16/9] w-full object-cover object-top"
                          />
                          <p className="px-2.5 py-1.5 text-[11px] font-medium text-[#051303]">+ {preset.label}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </aside>

          {/* CENTER: Full-Height GrapesJS Canvas */}
          <main className="relative min-w-0 flex-1 overflow-hidden bg-[#F2F2EF]">
            <Suspense
              fallback={
                <div className="grid h-full place-items-center text-xs font-medium text-[#52525B]">
                  Memuatkan GOSME Visual Studio…
                </div>
              }
            >
              <GrapesSpikeCanvas
                initialHtml={grapesInitialHtml}
                initialCss={grapesInitialCss}
                fontUrls={grapesFontUrls}
                planTier={planTier}
                blocksContainer={blocksEl}
                layersContainer={layersEl}
                selectorsContainer={selectorsEl}
                stylesContainer={stylesEl}
                traitsContainer={traitsEl}
                onEditorReady={(editor) => setGrapesExport(editor)}
                onStateChange={(nextState) => setGrapesState(nextState)}
                onRequestMediaTab={() => {
                  if (apiConfigured) {
                    setKoleksiMediaOpen(true);
                    return;
                  }
                  setShowLeftPanel(true);
                  if (typeof window !== "undefined" && window.innerWidth < 768) {
                    setShowRightPanel(false);
                  }
                  setLeftTab("media");
                }}
                onRequestTextEdit={openTextEditorModal}
              />
            </Suspense>

            {/* Quick Selection Bar (mobile-friendly 1-tap text edit, image swap, style, delete) */}
            {grapesState.selectedLabel && !grapesState.preview ? (
              <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex justify-center px-3 md:absolute">
                <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-[#051303]/15 bg-[#051303]/95 px-3 py-1.5 text-white shadow-xl backdrop-blur">
                  <span className="max-w-[110px] truncate pr-1 text-[11px] font-medium text-white/80">
                    {grapesState.selectedLabel}
                  </span>
                  {grapesState.selectedIsTextEditable ? (
                    <button
                      type="button"
                      onClick={openTextEditorModal}
                      className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#0F6B54] px-2.5 text-[11px] font-semibold text-white hover:bg-[#138568]"
                    >
                      <Type size={12} aria-hidden="true" />
                      Edit Teks, URL &amp; Font
                    </button>
                  ) : null}
                  {grapesState.selectedIsImageSlot ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (apiConfigured) {
                          setKoleksiMediaOpen(true);
                          return;
                        }
                        setShowLeftPanel(true);
                        if (typeof window !== "undefined" && window.innerWidth < 768) {
                          setShowRightPanel(false);
                        }
                        setLeftTab("media");
                      }}
                      className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#0F6B54] px-2.5 text-[11px] font-semibold text-white hover:bg-[#138568]"
                    >
                      <ImageIcon size={12} aria-hidden="true" />
                      Koleksi Media
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setShowRightPanel(true);
                      if (typeof window !== "undefined" && window.innerWidth < 768) {
                        setShowLeftPanel(false);
                      }
                      setRightTab("styles");
                    }}
                    className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-medium text-white hover:bg-white/25"
                  >
                    <Paintbrush size={12} aria-hidden="true" />
                    Gaya
                  </button>
                  <button
                    type="button"
                    onClick={() => grapesExport?.deleteSelected()}
                    aria-label="Padam elemen dipilih"
                    className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full bg-white/10 text-red-200 hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}
          </main>

          {/* RIGHT INSPECTOR: Gaya / Tetapan */}
          <aside
            className={cx(
              "flex w-72 shrink-0 flex-col border-l border-[#E8EAE8] bg-white max-md:fixed max-md:inset-y-0 max-md:right-0 max-md:z-40 max-md:w-[min(22rem,88vw)] max-md:shadow-2xl",
              showRightPanel && !grapesState.preview ? "flex" : "hidden",
            )}
          >
            <div className="flex items-center gap-1.5 border-b border-[#E8EAE8] px-3 py-2">
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setRightTab("styles")}
                  className={cx(
                    "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[11px] font-medium transition-colors",
                    rightTab === "styles" ? "bg-[#051303] text-white" : "text-[#52525B] hover:bg-[#F3F4F3] hover:text-[#051303]",
                  )}
                >
                  <Paintbrush size={12} aria-hidden="true" />
                  Gaya
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab("traits")}
                  className={cx(
                    "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[11px] font-medium transition-colors",
                    rightTab === "traits" ? "bg-[#051303] text-white" : "text-[#52525B] hover:bg-[#F3F4F3] hover:text-[#051303]",
                  )}
                >
                  <SlidersHorizontal size={12} aria-hidden="true" />
                  Tetapan
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowRightPanel(false)}
                aria-label="Tutup panel gaya"
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-[#F9F9F8] text-[#52525B] hover:text-[#051303] md:hidden"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2">
              <p className="font-mono text-[10px] tracking-[0.06em] text-[#52525B] uppercase">
                DIPILIH:{" "}
                <span className="font-semibold text-[#051303]">
                  {grapesState.selectedLabel ?? "Klik elemen di kanvas"}
                </span>
              </p>
            </div>

            <div className="gosme-gjs-panel min-h-0 flex-1 overflow-y-auto">
              <div className={rightTab === "styles" ? "block" : "hidden"}>
                <div ref={setSelectorsEl} className="gosme-gjs-selectors" />
                <div ref={setStylesEl} className="gosme-gjs-styles-only" />
              </div>
              <div ref={setTraitsEl} className={rightTab === "traits" ? "block" : "hidden"} />
            </div>
          </aside>
        </div>

        <KoleksiMediaModal
          open={koleksiMediaOpen}
          onClose={() => setKoleksiMediaOpen(false)}
          projectId={projectId}
          selectedImageUrl={grapesState.selectedImageUrl ?? null}
          allowVideoReplace
          onSelectImage={(url, alt) => grapesExport?.insertImageUrl(url, alt)}
          onInsertVideoHtml={(html) => grapesExport?.insertVideoHtml?.(html)}
          onCollectionChanged={() => void refreshEditorMediaLibrary()}
        />

        <MobileTextEditModal
          open={textEditModalOpen}
          snapshot={textEditSnapshot}
          onClose={() => setTextEditModalOpen(false)}
          onApply={(patch) => {
            grapesExport?.updateSelectedText(patch);
            setTextEditModalOpen(false);
          }}
        />

        {/* Export / View Code Modal */}
        <Modal
          open={codeModalOpen}
          title="Kod HTML & CSS"
          description="Salin atau muat turun kod bersih daripada kanvas semasa."
          onClose={() => setCodeModalOpen(false)}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-[#E8EAE8] bg-[#F9F9F8] p-0.5">
                <button
                  type="button"
                  onClick={() => setCodeTab("html")}
                  className={cx(
                    "cursor-pointer rounded-full px-3 py-1 text-xs font-medium",
                    codeTab === "html" ? "bg-[#051303] text-white" : "text-[#52525B]",
                  )}
                >
                  HTML
                </button>
                <button
                  type="button"
                  onClick={() => setCodeTab("css")}
                  className={cx(
                    "cursor-pointer rounded-full px-3 py-1 text-xs font-medium",
                    codeTab === "css" ? "bg-[#051303] text-white" : "text-[#52525B]",
                  )}
                >
                  CSS
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(codeTab === "html" ? exportedHtml : exportedCss);
                      setCopiedCode(true);
                    } catch {
                      setCopiedCode(false);
                    }
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#E8EAE8] bg-white px-3 text-xs font-medium text-[#051303] hover:border-[#051303]"
                >
                  <Copy size={12} aria-hidden="true" />
                  {copiedCode ? "Disalin!" : "Salin"}
                </button>
                <button
                  type="button"
                  onClick={downloadFullHtml}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#051303] px-3 text-xs font-medium text-white hover:opacity-90"
                >
                  <Download size={12} aria-hidden="true" />
                  Muat Turun .html
                </button>
              </div>
            </div>

            <pre className="max-h-80 overflow-auto border border-[#E8EAE8] bg-[#051303] p-4 font-mono text-xs leading-5 text-[#EDEDED]">
              <code>{codeTab === "html" ? exportedHtml : exportedCss}</code>
            </pre>
          </div>
        </Modal>

        {/* Import HTML/CSS Modal */}
        <Modal
          open={importModalOpen}
          title="Import Kod HTML & CSS"
          description="Tampal kod HTML dan CSS anda untuk dimuatkan terus ke dalam kanvas."
          onClose={() => setImportModalOpen(false)}
        >
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[#051303]">
              HTML
              <textarea
                rows={6}
                value={importHtml}
                onChange={(event) => setImportHtml(event.target.value)}
                className="mt-1.5 w-full border border-[#E8EAE8] bg-[#F9F9F8] p-2.5 font-mono text-xs text-[#051303] focus:border-[#051303] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block text-xs font-semibold text-[#051303]">
              CSS (Pilihan)
              <textarea
                rows={4}
                value={importCss}
                onChange={(event) => setImportCss(event.target.value)}
                className="mt-1.5 w-full border border-[#E8EAE8] bg-[#F9F9F8] p-2.5 font-mono text-xs text-[#051303] focus:border-[#051303] focus:bg-white focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="h-9 cursor-pointer rounded-full border border-[#E8EAE8] bg-white px-4 text-xs font-medium text-[#051303]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  grapesExport?.setCode(importHtml, importCss);
                  setImportModalOpen(false);
                }}
                className="h-9 cursor-pointer rounded-full bg-[#051303] px-5 text-xs font-medium text-white hover:opacity-90"
              >
                Import ke Kanvas
              </button>
            </div>
          </div>
        </Modal>

        {/* Clear Canvas Confirmation Modal */}
        <Modal
          open={clearModalOpen}
          title="Kosongkan Kanvas?"
          description="Semua blok pada kanvas semasa akan dipadam. Anda masih boleh klik Buat Asal (Undo) jika tersilap."
          onClose={() => setClearModalOpen(false)}
        >
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setClearModalOpen(false)}
              className="h-9 cursor-pointer rounded-full border border-[#E8EAE8] bg-white px-4 text-xs font-medium text-[#051303]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                grapesExport?.clearCanvas();
                setClearModalOpen(false);
              }}
              className="h-9 cursor-pointer rounded-full bg-[#9F1D35] px-5 text-xs font-medium text-white hover:opacity-90"
            >
              Ya, Kosongkan
            </button>
          </div>
        </Modal>

        {/* Publish Modal */}
        {publishGenerationId ? (
          <EditorPublishModal
            open={publishOpen}
            generationId={publishGenerationId}
            projectId={projectId}
            defaultPublishSlug={effectivePublishSlug}
            publishParentHost={publishParentHost}
            onClose={() => setPublishOpen(false)}
          />
        ) : (
          <Modal
            open={publishOpen}
            title="Laman belum sedia diterbitkan"
            description="Sila pastikan draf laman anda telah dijana terlebih dahulu sebelum menerbitkan ke alamat gosme.my."
            onClose={() => setPublishOpen(false)}
          >
            <Button variant="gosme" shape="full" onClick={() => setPublishOpen(false)}>
              Faham
            </Button>
          </Modal>
        )}
      </div>
    );
  }

  // ============================================================================
  // FALLBACK DEMO EDITOR (when VITE_GRAPES_SPIKE_ENABLED !== "true")
  // ============================================================================
  function commit(next: Block[]) {
    const trimmed = history.slice(0, index + 1);
    setHistory([...trimmed, next]);
    setIndex(trimmed.length);
  }

  function add(kind: string, text: string) {
    const id = nextId.current;
    nextId.current += 1;
    commit([...blocks, { id, kind, text }]);
    setSelected(id);
  }

  const active = blocks.find((block) => block.id === selected) ?? blocks[0];

  return (
    <StudioShell title="Editor visual demo" hideDemoBanner={apiProject}>
      <div className="grid gap-4 xl:grid-cols-[14rem_minmax(0,1fr)_16rem]">
        <aside className="border border-[#E8EAE8] bg-white p-4">
          <h2 className="font-mono text-[11px] font-semibold tracking-widest text-[#52525B] uppercase">Blok</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-1">
            {fallbackPalette.map((item) => (
              <li key={item.kind}>
                <button
                  type="button"
                  className="w-full cursor-pointer border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-left text-xs font-medium text-[#051303] hover:border-[#051303]"
                  onClick={() => add(item.kind, item.text)}
                >
                  {item.kind}
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <div className="border border-[#E8EAE8] bg-white p-6">
          <p className="font-mono text-xs text-[#52525B]">{demoUser.business}</p>
          <ul className="mt-4 space-y-3">
            {blocks.map((block) => (
              <li key={block.id}>
                <button
                  type="button"
                  onClick={() => setSelected(block.id)}
                  className={cx(
                    "w-full border px-4 py-3 text-left",
                    selected === block.id ? "border-[#051303] bg-[#F9F9F8]" : "border-[#E8EAE8]",
                  )}
                >
                  <span className="font-mono text-[10px] font-semibold text-[#0F6B54] uppercase">{block.kind}</span>
                  <span className="mt-1 block text-sm text-[#051303]">{block.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <aside className="border border-[#E8EAE8] bg-white p-4">
          <h2 className="font-mono text-[11px] font-semibold tracking-widest text-[#52525B] uppercase">Gaya</h2>
          {active ? (
            <label className="mt-3 block text-xs font-medium text-[#52525B]" htmlFor="teks-blok">
              Teks blok dipilih
              <textarea
                id="teks-blok"
                value={active.text}
                onChange={(event) => {
                  const text = event.target.value;
                  commit(blocks.map((block) => (block.id === active.id ? { ...block, text } : block)));
                }}
                rows={5}
                className="mt-2 w-full border border-[#E8EAE8] p-2.5 text-sm text-[#051303]"
              />
            </label>
          ) : null}
        </aside>
      </div>
    </StudioShell>
  );
}
