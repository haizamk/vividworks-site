import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Eye,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Monitor,
  Paintbrush,
  PanelLeft,
  PanelRight,
  Redo2,
  Save,
  SlidersHorizontal,
  Smartphone,
  SquareDashed,
  Tablet,
  Undo2,
} from "lucide-react";
import { Logo } from "../../components/brand/Logo.tsx";
import { Seo } from "../../components/seo/Seo.tsx";
import { EditorPublishModal } from "../../components/studio/EditorPublishModal.tsx";
import type {
  GrapesDeviceName,
  GrapesEditorExport,
  GrapesEditorState,
} from "../../components/editor/GrapesSpikeCanvas.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Modal } from "../../components/ui/Modal.tsx";
import { useBackendProject } from "../../hooks/useBackendProject.ts";
import { useEnsureEditorProjectQuery } from "../../hooks/useEnsureEditorProjectQuery.ts";
import { useGrapesEditorSource } from "../../hooks/useGrapesEditorSource.ts";
import { useTenantProfile } from "../../hooks/useTenantProfile.ts";
import { cx } from "../../lib/cx.ts";
import { IdentityApiError, laravelIdentityApiBase } from "../../lib/identityApi.ts";
import { putGenerationGrapesDraft } from "../../lib/projectApi.ts";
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
  const inserted = (location.state as { insert?: string } | null)?.insert;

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
  const [device, setDevice] = useState<Device>("desktop");
  const [leftTab, setLeftTab] = useState<LeftTab>("blocks");
  const [rightTab, setRightTab] = useState<RightTab>("styles");
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [publishOpen, setPublishOpen] = useState(false);

  // External GrapesJS panel container elements (state refs so GrapesJS mounts once ready)
  const [blocksEl, setBlocksEl] = useState<HTMLDivElement | null>(null);
  const [layersEl, setLayersEl] = useState<HTMLDivElement | null>(null);
  const [selectorsEl, setSelectorsEl] = useState<HTMLDivElement | null>(null);
  const [stylesEl, setStylesEl] = useState<HTMLDivElement | null>(null);
  const [traitsEl, setTraitsEl] = useState<HTMLDivElement | null>(null);

  const [grapesExport, setGrapesExport] = useState<GrapesEditorExport | null>(null);
  const [grapesState, setGrapesState] = useState<GrapesEditorState>({
    canUndo: false,
    canRedo: false,
    selectedLabel: null,
    outlines: true,
    preview: false,
  });
  const [grapesSaveState, setGrapesSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [grapesSaveNote, setGrapesSaveNote] = useState<string | null>(null);

  const apiProject = Boolean(projectId) && laravelIdentityApiBase().length > 0;
  const { state: backendState } = useBackendProject(projectId);
  const { publishSlug, state: tenantState } = useTenantProfile(apiProject);
  const publishParentHost =
    tenantState.kind === "ready" ? tenantState.profile.publish_parent_host ?? null : null;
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

  function handleDeviceChange(next: Device) {
    setDevice(next);
    grapesExport?.setDevice(deviceMap[next]);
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

  // ============================================================================
  // FULL-BLEED GOSME VISUAL STUDIO (when GrapesJS is enabled)
  // ============================================================================
  if (grapesSpikeEnabled) {
    return (
      <div className="fp-shell flex h-screen flex-col overflow-hidden bg-[#F9F9F8] text-[#18181B]">
        <Seo title={`Editor · ${projectDisplayName}`} description="GOSME Visual Studio" path="/studio/editor" noIndex />

        {/* TOP STUDIO TOOLBAR (h-14, editorial hairline) */}
        <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E8EAE8] bg-white px-3 sm:px-4">
          {/* Left: Back to Studio + Brand + Project Title */}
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
                  <span className="hidden rounded-full bg-[#EAF5F0] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0F6B54] uppercase md:inline-block">
                    {editorSource.source === "draft" ? "DRAF" : "SITESPEC"}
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

          {/* Center: Device Switcher + Undo/Redo + Outlines/Preview */}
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
                  <span className="hidden xl:inline">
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
          </div>

          {/* Right: Panel Toggles + Preview Link + Save Draft + Publish */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLeftPanel((v) => !v)}
              aria-pressed={showLeftPanel}
              title="Tunjuk/sembunyi panel kiri"
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-full border transition-colors lg:hidden",
                showLeftPanel ? "border-[#051303] bg-[#051303] text-white" : "border-[#E8EAE8] bg-white text-[#52525B]",
              )}
            >
              <PanelLeft size={14} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setShowRightPanel((v) => !v)}
              aria-pressed={showRightPanel}
              title="Tunjuk/sembunyi panel gaya"
              className={cx(
                "grid size-8 cursor-pointer place-items-center rounded-full border transition-colors lg:hidden",
                showRightPanel ? "border-[#051303] bg-[#051303] text-white" : "border-[#E8EAE8] bg-white text-[#52525B]",
              )}
            >
              <PanelRight size={14} aria-hidden="true" />
            </button>

            {publishGenerationId ? (
              <Link
                to={`/studio/preview?generation=${encodeURIComponent(publishGenerationId)}`}
                className="hidden h-8 items-center gap-1 rounded-full border border-[#E8EAE8] bg-white px-3 text-xs font-medium text-[#051303] transition-colors hover:border-[#051303] xl:inline-flex"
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
                {grapesSaveState === "saving" ? "Menyimpan…" : "Simpan Draf"}
              </button>
            ) : null}

            <button
              type="button"
              disabled={!publishGenerationId && apiProject}
              onClick={() => setPublishOpen(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#051303] px-4 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {publishGenerationId ? "Terbit ke URL" : apiProject ? "Tunggu SiteSpec" : "Terbit Demo"}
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
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* LEFT SIDEBAR: Blok / Lapisan / Media */}
          <aside
            className={cx(
              "flex w-64 shrink-0 flex-col border-r border-[#E8EAE8] bg-white",
              showLeftPanel ? "flex" : "hidden",
            )}
          >
            <div className="grid grid-cols-3 gap-1 border-b border-[#E8EAE8] p-2">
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

            <div className="gosme-gjs-panel min-h-0 flex-1 overflow-y-auto">
              {/* Keep GrapesJS containers mounted at all times; toggle via hidden class */}
              <div ref={setBlocksEl} className={leftTab === "blocks" ? "block" : "hidden"} />
              <div ref={setLayersEl} className={leftTab === "layers" ? "block" : "hidden"} />

              {leftTab === "media" ? (
                <div className="space-y-4 p-3">
                  <div>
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
                blocksContainer={blocksEl}
                layersContainer={layersEl}
                selectorsContainer={selectorsEl}
                stylesContainer={stylesEl}
                traitsContainer={traitsEl}
                onEditorReady={(editor) => setGrapesExport(editor)}
                onStateChange={(nextState) => setGrapesState(nextState)}
              />
            </Suspense>
          </main>

          {/* RIGHT INSPECTOR: Gaya (Selectors + Style Manager) / Tetapan (Traits) */}
          <aside
            className={cx(
              "flex w-72 shrink-0 flex-col border-l border-[#E8EAE8] bg-white",
              showRightPanel ? "flex" : "hidden",
            )}
          >
            <div className="flex items-center justify-between border-b border-[#E8EAE8] px-3 py-2">
              <div className="grid w-full grid-cols-2 gap-1">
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
                <div ref={setSelectorsEl} />
                <div ref={setStylesEl} />
              </div>
              <div ref={setTraitsEl} className={rightTab === "traits" ? "block" : "hidden"} />
            </div>
          </aside>
        </div>

        {/* Publish Modal */}
        {publishGenerationId ? (
          <EditorPublishModal
            open={publishOpen}
            generationId={publishGenerationId}
            projectId={projectId}
            defaultPublishSlug={publishSlug}
            publishParentHost={publishParentHost}
            onClose={() => setPublishOpen(false)}
          />
        ) : (
          <Modal
            open={publishOpen}
            title="Penerbitan belum dibuka"
            description="Apabila SiteSpec sedia pada projek API, butang Terbit ke URL akan membolehkan anda menerbitkan terus ke subdomain gosme.my."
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
