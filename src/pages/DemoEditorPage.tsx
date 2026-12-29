import { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  Grid2x2,
  Image as ImageIcon,
  Info,
  Layers,
  Loader2,
  Monitor,
  Paintbrush,
  PanelLeft,
  PanelRight,
  Redo2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smartphone,
  SquareDashed,
  Tablet,
  Trash2,
  Type,
  Undo2,
  X,
} from "lucide-react";
import { Logo } from "../components/brand/Logo.tsx";
import { MobileTextEditModal } from "../components/editor/MobileTextEditModal.tsx";
import type {
  GrapesDeviceName,
  GrapesEditorExport,
  GrapesEditorState,
  SelectedTextSnapshot,
} from "../components/editor/GrapesSpikeCanvas.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import {
  DEMO_FONT_URLS,
  DEMO_STATIC_MEDIA,
  DEMO_TEMPLATES,
} from "../data/demoEditorTemplates.ts";
import { cx } from "../lib/cx.ts";
import { gosmeMarketingBaseUrl, gosmeStudioBaseUrl } from "../lib/surfaceMode.ts";

const GrapesSpikeCanvas = lazy(() =>
  import("../components/editor/GrapesSpikeCanvas.tsx").then((module) => ({
    default: module.GrapesSpikeCanvas,
  })),
);

type Device = "desktop" | "tablet" | "phone";
type LeftTab = "blocks" | "layers" | "media";
type RightTab = "styles" | "traits";

const deviceMap: Record<Device, GrapesDeviceName> = {
  desktop: "Desktop",
  tablet: "Tablet",
  phone: "Mobile",
};

export default function DemoEditorPage() {
  const [templateKey, setTemplateKey] = useState<string>("restoran");
  const [resetNonce, setResetNonce] = useState(0);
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
  const [blockSearch, setBlockSearch] = useState("");
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [textEditModalOpen, setTextEditModalOpen] = useState(false);
  const [textEditSnapshot, setTextEditSnapshot] = useState<SelectedTextSnapshot | null>(null);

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
    selectedIsImageSlot: false,
    selectedIsAnimatedText: false,
    selectedIsTextEditable: false,
    selectedTextPreview: "",
    selectedFontFamily: "",
    selectedFontSize: "",
    selectedColor: "",
    outlines: true,
    preview: false,
  });

  const activeTemplate =
    DEMO_TEMPLATES.find((tpl) => tpl.key === templateKey) ?? DEMO_TEMPLATES[0]!;
  const marketingHomeUrl = gosmeMarketingBaseUrl();
  const registerUrl = `${gosmeStudioBaseUrl()}/register`;
  const lastLoadedRef = useRef<string>(`${DEMO_TEMPLATES[0]!.key}:0`);

  useEffect(() => {
    if (!grapesExport) return;
    const signature = `${activeTemplate.key}:${resetNonce}`;
    if (lastLoadedRef.current === signature) return;
    lastLoadedRef.current = signature;
    grapesExport.setCode(activeTemplate.html, activeTemplate.css);
  }, [grapesExport, activeTemplate, resetNonce]);

  useEffect(() => {
    if (grapesState.selectedIsAnimatedText) {
      setShowRightPanel(true);
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        setShowLeftPanel(false);
      }
      setRightTab("traits");
    }
  }, [grapesState.selectedIsAnimatedText]);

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

  return (
    <div className="fp-shell flex h-screen flex-col overflow-hidden bg-[#F9F9F8] text-[#18181B]">
      <Seo
        title="Demo Editor Visual · GOSME"
        description="Cuba editor visual GrapesJS GOSME secara terus di pelayar anda tanpa perlu log masuk."
        path="/"
        noIndex
      />

      {/* TOP DEMO TOOLBAR */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E8EAE8] bg-white px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <a
            href={marketingHomeUrl}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 text-xs font-medium text-[#051303] transition-colors hover:border-[#051303]"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Laman Utama</span>
          </a>
          <span className="hidden h-4 w-px bg-[#E8EAE8] sm:block" aria-hidden="true" />
          <div className="hidden sm:block">
            <Logo size="sm" markOnly />
          </div>
          <span className="hidden truncate rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 md:inline-flex">
            Mod Demo · Tidak disimpan
          </span>
        </div>

        <div className="hidden items-center gap-1.5 lg:flex">
          <div className="flex items-center rounded-full border border-[#E8EAE8] bg-[#F9F9F8] p-0.5">
            {(
              [
                ["desktop", Monitor, "Desktop"],
                ["tablet", Tablet, "Tablet"],
                ["phone", Smartphone, "Telefon"],
              ] as const
            ).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleDeviceChange(key)}
                className={cx(
                  "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors",
                  device === key
                    ? "bg-[#051303] text-white"
                    : "text-[#52525B] hover:text-[#051303]",
                )}
                aria-label={label}
                aria-pressed={device === key}
              >
                <Icon size={13} aria-hidden="true" />
                <span className="hidden xl:inline">{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => grapesExport?.undo()}
            disabled={!grapesState.canUndo}
            aria-label="Undur"
            title="Undur"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#3F4740] hover:bg-[#F3F4F2] disabled:opacity-35"
          >
            <Undo2 size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => grapesExport?.redo()}
            disabled={!grapesState.canRedo}
            aria-label="Ulang"
            title="Ulang"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#3F4740] hover:bg-[#F3F4F2] disabled:opacity-35"
          >
            <Redo2 size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => grapesExport?.toggleOutlines()}
            aria-label="Garis Panduan"
            title="Garis Panduan"
            className={cx(
              "inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors",
              grapesState.outlines
                ? "bg-[#EFFDF8] text-[#0F6B54]"
                : "text-[#3F4740] hover:bg-[#F3F4F2]",
            )}
          >
            <SquareDashed size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => grapesExport?.togglePreview()}
            aria-label="Pratonton"
            title="Pratonton"
            className={cx(
              "inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors",
              grapesState.preview
                ? "bg-[#051303] text-white"
                : "text-[#3F4740] hover:bg-[#F3F4F2]",
            )}
          >
            <Eye size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLeftPanel}
            aria-label="Panel kiri"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8EAE8] bg-white text-[#3F4740] hover:text-[#051303]"
          >
            <PanelLeft size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggleRightPanel}
            aria-label="Panel kanan"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8EAE8] bg-white text-[#3F4740] hover:text-[#051303]"
          >
            <PanelRight size={14} aria-hidden="true" />
          </button>
          <a
            href={registerUrl}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[#0F6B54] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0b5643]"
          >
            <span>Daftar Percuma untuk Simpan</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* ALWAYS-VISIBLE 4-DEMO SWITCHER BAR + NOTICE */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E0E6E2] bg-[#F3F8F5] px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="mr-1 shrink-0 text-[11px] font-bold text-[#0F3828]">Pilih Demo (4):</span>
          {DEMO_TEMPLATES.map((tpl) => {
            const active = tpl.key === templateKey;
            return (
              <button
                key={tpl.key}
                type="button"
                onClick={() => setTemplateKey(tpl.key)}
                aria-pressed={active}
                className={cx(
                  "shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                  active
                    ? "bg-[#0F6B54] text-white shadow-sm"
                    : "border border-[#CFD8D2] bg-white text-[#051303] hover:border-[#0F6B54] hover:text-[#0F6B54]",
                )}
              >
                {tpl.shortLabel}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setResetNonce((n) => n + 1)}
            className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full border border-[#CFD8D2] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#3F4740] hover:border-[#051303] hover:text-[#051303]"
            title="Reset kanvas kepada contoh asal"
          >
            <RotateCcw size={12} aria-hidden="true" />
            Reset
          </button>
        </div>
        <p className="hidden items-center gap-1.5 text-[11px] font-medium text-[#526058] xl:flex">
          <Info size={13} className="shrink-0 text-[#0F6B54]" aria-hidden="true" />
          Mod Demo: tiada simpan, muat turun HTML, muat naik R2 atau janaan AI.
        </p>
      </div>

      {/* MAIN 3-COLUMN WORKSPACE */}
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

        {/* LEFT PANEL: Blocks / Layers / Static Media */}
        <aside
          className={cx(
            "flex w-64 shrink-0 flex-col border-r border-[#E8EAE8] bg-white max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:w-[min(22rem,88vw)] max-md:shadow-2xl",
            !showLeftPanel && "hidden",
          )}
        >
          <div className="flex shrink-0 items-center gap-1 border-b border-[#E8EAE8] p-1.5">
            <div className="grid min-w-0 flex-1 grid-cols-3 gap-1">
            {(
              [
                ["blocks", Grid2x2, "Blok"],
                ["layers", Layers, "Lapisan"],
                ["media", ImageIcon, "Media"],
              ] as const
            ).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLeftTab(key)}
                className={cx(
                  "flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors",
                  leftTab === key
                    ? "bg-[#051303] text-white"
                    : "text-[#52525B] hover:bg-[#F3F4F2]",
                )}
              >
                <Icon size={12} aria-hidden="true" />
                {label}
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

          <div className={cx("flex min-h-0 flex-1 flex-col", leftTab !== "blocks" && "hidden")}>
            <div className="border-b border-[#E8EAE8] p-2.5">
              <div className="relative">
                <Search
                  size={13}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={blockSearch}
                  onChange={(e) => setBlockSearch(e.target.value)}
                  placeholder="Cari blok (cth. Animated Text)…"
                  className="h-8 w-full rounded-lg border border-[#E8EAE8] bg-[#F9F9F8] pl-8 pr-2.5 text-xs focus:border-[#051303] focus:outline-none"
                />
              </div>
            </div>
            <div ref={setBlocksEl} className="min-h-0 flex-1 overflow-y-auto p-2" />
          </div>

          <div
            ref={setLayersEl}
            className={cx("min-h-0 flex-1 overflow-y-auto p-2", leftTab !== "layers" && "hidden")}
          />

          <div
            className={cx(
              "min-h-0 flex-1 space-y-3 overflow-y-auto p-3 text-xs",
              leftTab !== "media" && "hidden",
            )}
          >
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-900">
              Muat naik gambar ke storan R2 &amp; Penjana Imej AI tersedia selepas anda{" "}
              <a href={registerUrl} className="font-semibold underline">
                daftar percuma
              </a>
              .
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = customImageUrl.trim();
                if (!clean) return;
                grapesExport?.insertImageUrl(clean, "Gambar demo");
                setCustomImageUrl("");
              }}
              className="space-y-2"
            >
              <label className="block text-[11px] font-semibold text-[#3F4740]" htmlFor="demo-media-url">
                Sisip melalui URL Gambar
              </label>
              <input
                id="demo-media-url"
                type="url"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="https://..."
                className="h-8 w-full rounded-lg border border-[#E8EAE8] bg-[#F9F9F8] px-2.5 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#051303] py-1.5 text-[11px] font-semibold text-white hover:bg-[#1a2e18]"
              >
                Sisip / Ganti Gambar
              </button>
            </form>
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-semibold text-[#3F4740]">Galeri Foto Perniagaan (12)</p>
              <p className="text-[10px] leading-relaxed text-[#71717A]">
                Klik mana-mana gambar di kanvas, kemudian klik foto di bawah untuk terus tukar.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_STATIC_MEDIA.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => grapesExport?.insertImageUrl(preset.url, preset.label)}
                    className="overflow-hidden rounded-lg border border-[#E8EAE8] bg-[#F9F9F8] text-left transition-colors hover:border-[#0F6B54]"
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      loading="lazy"
                      className="aspect-video w-full object-cover"
                    />
                    <span className="block truncate px-1.5 py-1 text-[10px] font-medium text-[#3F4740]">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* CENTER CANVAS */}
        <main className="relative min-w-0 flex-1 bg-[#ECEDEB]">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center gap-2 text-sm text-[#52525B]">
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Memuatkan editor demo…
              </div>
            }
          >
            <GrapesSpikeCanvas
              initialHtml={activeTemplate.html}
              initialCss={activeTemplate.css}
              fontUrls={DEMO_FONT_URLS}
              planTier="grow"
              blocksContainer={blocksEl}
              layersContainer={layersEl}
              selectorsContainer={selectorsEl}
              stylesContainer={stylesEl}
              traitsContainer={traitsEl}
              onEditorReady={setGrapesExport}
              onStateChange={setGrapesState}
              onRequestMediaTab={() => {
                setShowLeftPanel(true);
                if (typeof window !== "undefined" && window.innerWidth < 768) {
                  setShowRightPanel(false);
                }
                setLeftTab("media");
              }}
              onRequestTextEdit={openTextEditorModal}
            />
          </Suspense>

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
                      setShowLeftPanel(true);
                      if (typeof window !== "undefined" && window.innerWidth < 768) {
                        setShowRightPanel(false);
                      }
                      setLeftTab("media");
                    }}
                    className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#0F6B54] px-2.5 text-[11px] font-semibold text-white hover:bg-[#138568]"
                  >
                    <ImageIcon size={12} aria-hidden="true" />
                    Ganti Gambar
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

        {/* RIGHT PANEL: Styles & Traits */}
        <aside
          className={cx(
            "flex w-64 shrink-0 flex-col border-l border-[#E8EAE8] bg-white max-md:fixed max-md:inset-y-0 max-md:right-0 max-md:z-40 max-md:w-[min(22rem,88vw)] max-md:shadow-2xl",
            !showRightPanel && "hidden",
          )}
        >
          <div className="flex shrink-0 items-center gap-1 border-b border-[#E8EAE8] p-1.5">
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-1">
            {(
              [
                ["styles", Paintbrush, "Gaya"],
                ["traits", SlidersHorizontal, "Tetapan"],
              ] as const
            ).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRightTab(key)}
                className={cx(
                  "flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors",
                  rightTab === key
                    ? "bg-[#051303] text-white"
                    : "text-[#52525B] hover:bg-[#F3F4F2]",
                )}
              >
                <Icon size={12} aria-hidden="true" />
                {label}
              </button>
            ))}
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

          <div className="shrink-0 border-b border-[#E8EAE8] px-3 py-2 text-[11px] text-[#52525B]">
            <span className="font-semibold text-[#051303]">Dipilih:</span>{" "}
            {grapesState.selectedLabel ?? "Klik elemen di kanvas"}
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

      <MobileTextEditModal
        open={textEditModalOpen}
        snapshot={textEditSnapshot}
        onClose={() => setTextEditModalOpen(false)}
        onApply={(patch) => {
          grapesExport?.updateSelectedText(patch);
          setTextEditModalOpen(false);
        }}
      />
    </div>
  );
}
