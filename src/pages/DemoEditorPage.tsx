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
  Undo2,
} from "lucide-react";
import { Logo } from "../components/brand/Logo.tsx";
import type {
  GrapesDeviceName,
  GrapesEditorExport,
  GrapesEditorState,
} from "../components/editor/GrapesSpikeCanvas.tsx";
import { Seo } from "../components/seo/Seo.tsx";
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
type DemoTemplateKey = "restoran" | "runcit" | "servis";

const deviceMap: Record<Device, GrapesDeviceName> = {
  desktop: "Desktop",
  tablet: "Tablet",
  phone: "Mobile",
};

const staticDemoMedia = [
  { label: "Restoran & Kafe", url: "/templates/food-restaurant-desktop.svg" },
  { label: "Kedai & Runcit", url: "/templates/modern-commerce-desktop.svg" },
  { label: "Klinik & Kesihatan", url: "/templates/klinik-kesihatan-desktop.svg" },
  { label: "Butik & Fesyen", url: "/templates/fesyen-muslimah-desktop.svg" },
] as const;

type DemoTemplate = {
  key: DemoTemplateKey;
  label: string;
  html: string;
  css: string;
};

const DEMO_TEMPLATES: readonly DemoTemplate[] = [
  {
    key: "restoran",
    label: "Restoran & Kafe (Sajian Warisan)",
    css: `
      body { margin:0; font-family: system-ui, -apple-system, sans-serif; color:#18241d; background:#fdfbf7; }
      .dm-nav { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px; max-width:1120px; margin:0 auto; padding:18px 24px; }
      .dm-hero { background:linear-gradient(135deg,#0f3828 0%,#144d37 65%,#0a261b 100%); color:#fdfbf7; padding:64px 24px; text-align:center; }
      .dm-btn { display:inline-block; padding:12px 26px; border-radius:999px; background:#d6b267; color:#0f2a1f; font-weight:700; text-decoration:none; font-size:14px; }
      .dm-grid { max-width:1120px; margin:0 auto; padding:52px 24px; display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:20px; }
      .dm-card { border:1px solid #e6dfd0; border-radius:16px; background:#ffffff; padding:24px; }
    `.trim(),
    html: `
      <header style="border-bottom:1px solid #e6dfd0;background:#ffffff;">
        <div class="dm-nav">
          <a href="#utama" style="font-size:19px;font-weight:800;color:#0f3828;text-decoration:none;">Sajian Warisan</a>
          <nav style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;font-size:14px;">
            <a href="#menu" style="color:#3f4740;text-decoration:none;">Menu</a>
            <a href="#tentang" style="color:#3f4740;text-decoration:none;">Tentang</a>
            <a href="#hubungi" style="padding:8px 18px;border-radius:999px;background:#0f3828;color:#fff;font-weight:600;text-decoration:none;">Tempah Meja</a>
          </nav>
        </div>
      </header>
      <section id="utama" class="dm-hero">
        <div style="max-width:780px;margin:0 auto;">
          <p style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#d6b267;font-weight:700;margin:0 0 12px 0;">MASAKAN MELAYU ASLI · SHAH ALAM</p>
          <h1 style="font-size:clamp(2.1rem,5vw,3.3rem);line-height:1.1;font-weight:800;margin:0 0 14px 0;">Hidangan Tradisi, Rasa Diingati</h1>
          <div data-gosme-animated-text="1"
            data-messages='["Masakan segar setiap hari untuk seisi keluarga","Tempahan mudah melalui WhatsApp dalam 5 minit"]'
            data-animation-type="typewriter-highlight"
            data-highlight-enabled="true"
            data-highlight-words="segar, WhatsApp, 5 minit"
            data-highlight-color="#d6b267"
            data-typing-speed="70"
            data-erasing-speed="35"
            data-pause-duration="1500"
            data-loop="true"
            data-alignment="center"
            data-cursor="true"
            style="font-size:1.2rem;font-weight:700;color:#e8f5ee;margin:10px auto 18px;"></div>
          <p style="font-size:16px;line-height:1.65;color:#d8e6de;max-width:560px;margin:0 auto 28px;">Klik teks, warna atau blok di sebelah kiri untuk mencuba editor visual GOSME secara langsung.</p>
          <a href="#menu" class="dm-btn">Lihat Menu Pilihan</a>
        </div>
      </section>
      <section id="menu" class="dm-grid">
        <div class="dm-card">
          <p style="font-size:11px;font-weight:700;letter-spacing:0.1em;color:#0f6b54;margin:0 0 6px;">SIGNATURE 01</p>
          <h3 style="font-size:18px;font-weight:700;color:#0f3828;margin:0 0 6px;">Nasi Kerabu Diraja</h3>
          <p style="font-size:14px;color:#52525b;line-height:1.6;margin:0 0 12px;">Disaji bersama ayam percik arang, budu istimewa dan ulam segar harian.</p>
          <strong style="font-size:18px;color:#0f3828;">RM18.90</strong>
        </div>
        <div class="dm-card">
          <p style="font-size:11px;font-weight:700;letter-spacing:0.1em;color:#0f6b54;margin:0 0 6px;">SIGNATURE 02</p>
          <h3 style="font-size:18px;font-weight:700;color:#0f3828;margin:0 0 6px;">Asam Pedas Melaka</h3>
          <p style="font-size:14px;color:#52525b;line-height:1.6;margin:0 0 12px;">Ikan tenggiri segar dimasak dengan rempah asli dan daun kesum.</p>
          <strong style="font-size:18px;color:#0f3828;">RM24.00</strong>
        </div>
        <div class="dm-card">
          <p style="font-size:11px;font-weight:700;letter-spacing:0.1em;color:#0f6b54;margin:0 0 6px;">SIGNATURE 03</p>
          <h3 style="font-size:18px;font-weight:700;color:#0f3828;margin:0 0 6px;">Kopi Tarik Warisan</h3>
          <p style="font-size:14px;color:#52525b;line-height:1.6;margin:0 0 12px;">Campuran biji kopi kampung panggang segar dengan susu pekat berkrim.</p>
          <strong style="font-size:18px;color:#0f3828;">RM6.50</strong>
        </div>
      </section>
      <footer id="hubungi" style="background:#0f3828;color:#d8e6de;padding:34px 24px;text-align:center;font-size:13px;">
        <p style="margin:0;font-weight:700;color:#fff;">Sajian Warisan · Buka Setiap Hari 10:00 pagi – 10:00 malam</p>
        <p style="margin:6px 0 0;">No. 18, Jalan Kristal 7/70, Seksyen 7, Shah Alam, Selangor</p>
      </footer>
    `.trim(),
  },
  {
    key: "runcit",
    label: "Kedai & Runcit (Pasar Mini Harmoni)",
    css: `
      body { margin:0; font-family: system-ui, -apple-system, sans-serif; color:#18181b; background:#f8faf9; }
      .dr-wrap { max-width:1120px; margin:0 auto; padding:48px 24px; }
      .dr-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); gap:18px; }
      .dr-card { border:1px solid #e2e8e4; border-radius:16px; background:#fff; padding:22px; }
    `.trim(),
    html: `
      <header style="background:#ffffff;border-bottom:1px solid #e2e8e4;padding:16px 24px;">
        <div style="max-width:1120px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;">
          <strong style="font-size:18px;color:#0b6b4d;">Pasar Mini Harmoni</strong>
          <a href="#pesan" style="padding:9px 18px;border-radius:999px;background:#0b6b4d;color:#fff;font-size:13px;font-weight:700;text-decoration:none;">Pesan via WhatsApp</a>
        </div>
      </header>
      <section style="background:#eef7f3;padding:60px 24px;text-align:center;border-bottom:1px solid #d7ebe2;">
        <div style="max-width:740px;margin:0 auto;">
          <p style="font-size:12px;font-weight:700;color:#0b6b4d;letter-spacing:0.12em;text-transform:uppercase;margin:0 0 10px;">BARANGAN DAPUR SEGAR SETIAP HARI</p>
          <h1 style="font-size:clamp(2rem,4.5vw,3rem);font-weight:800;color:#051303;margin:0 0 14px;">Harga Patut, Penghantaran Pantas</h1>
          <p style="font-size:16px;color:#3f4740;line-height:1.65;margin:0 auto 24px;max-width:540px;">Bekalan sayur segar, barangan runcit harian dan keperluan dapur terus ke pintu rumah anda sekitar Lembah Klang.</p>
          <a href="#produk" style="display:inline-block;padding:12px 26px;border-radius:999px;background:#051303;color:#fff;font-weight:700;text-decoration:none;font-size:14px;">Teroka Barangan</a>
        </div>
      </section>
      <section id="produk" class="dr-wrap">
        <div class="dr-grid">
          <div class="dr-card"><h3 style="margin:0 0 6px;font-size:17px;">Sayur Kampung Segar</h3><p style="margin:0;font-size:14px;color:#52525b;">Dipetik setiap pagi daripada ladang tempatan.</p></div>
          <div class="dr-card"><h3 style="margin:0 0 6px;font-size:17px;">Barangan Runcit Asas</h3><p style="margin:0;font-size:14px;color:#52525b;">Beras, minyak masak, gula dan tepung harga borong.</p></div>
          <div class="dr-card"><h3 style="margin:0 0 6px;font-size:17px;">Hantar Hari Sama</h3><p style="margin:0;font-size:14px;color:#52525b;">Tempahan sebelum jam 4 petang dihantar pada hari yang sama.</p></div>
        </div>
      </section>
    `.trim(),
  },
  {
    key: "servis",
    label: "Servis Profesional (Apex Konsultasi)",
    css: `
      body { margin:0; font-family: system-ui, -apple-system, sans-serif; color:#0f172a; background:#ffffff; }
      .ds-hero { background:#0b192c; color:#ffffff; padding:68px 24px; text-align:center; }
      .ds-grid { max-width:1080px; margin:0 auto; padding:52px 24px; display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:20px; }
      .ds-card { border:1px solid #e2e8f0; border-radius:14px; padding:26px; background:#f8fafc; }
    `.trim(),
    html: `
      <header style="background:#0b192c;border-bottom:1px solid rgba(255,255,255,0.1);padding:16px 24px;">
        <div style="max-width:1080px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;">
          <strong style="color:#fff;font-size:18px;letter-spacing:0.04em;">APEX KONSULTASI</strong>
          <a href="#konsultasi" style="padding:9px 18px;border-radius:8px;background:#2dd4bf;color:#052e2b;font-size:13px;font-weight:700;text-decoration:none;">Tempah Sesi</a>
        </div>
      </header>
      <section class="ds-hero">
        <div style="max-width:740px;margin:0 auto;">
          <p style="font-size:12px;color:#5eead4;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;margin:0 0 12px;">NASIHAT PERNIAGAAN &amp; AKAUN</p>
          <h1 style="font-size:clamp(2rem,4.5vw,3.1rem);font-weight:800;line-height:1.12;margin:0 0 16px;">Strategi Tepat Untuk Pertumbuhan Mampan</h1>
          <p style="font-size:16px;color:#cbd5e1;line-height:1.65;max-width:560px;margin:0 auto 28px;">Kami membantu PKS Malaysia mengurus cukai, penskalaan operasi dan pelaporan kewangan dengan telus.</p>
          <a href="#servis" style="display:inline-block;padding:12px 26px;border-radius:8px;background:#2dd4bf;color:#052e2b;font-weight:700;font-size:14px;text-decoration:none;">Lihat Perkhidmatan</a>
        </div>
      </section>
      <section id="servis" class="ds-grid">
        <div class="ds-card"><h3 style="margin:0 0 8px;font-size:17px;">Pengurusan Akaun</h3><p style="margin:0;font-size:14px;color:#475569;line-height:1.6;">Penyata bulanan teratur dan pematuhan piawaian perakaunan.</p></div>
        <div class="ds-card"><h3 style="margin:0 0 8px;font-size:17px;">Perancangan Cukai</h3><p style="margin:0;font-size:14px;color:#475569;line-height:1.6;">Optimumkan pelepasan cukai perniagaan secara sah dan tepat masa.</p></div>
        <div class="ds-card"><h3 style="margin:0 0 8px;font-size:17px;">Konsultasi Pertumbuhan</h3><p style="margin:0;font-size:14px;color:#475569;line-height:1.6;">Pelan aliran tunai dan strategi pengembangan cawangan baharu.</p></div>
      </section>
    `.trim(),
  },
];

export default function DemoEditorPage() {
  const [templateKey, setTemplateKey] = useState<DemoTemplateKey>("restoran");
  const [resetNonce, setResetNonce] = useState(0);
  const [device, setDevice] = useState<Device>("desktop");
  const [leftTab, setLeftTab] = useState<LeftTab>("blocks");
  const [rightTab, setRightTab] = useState<RightTab>("styles");
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [blockSearch, setBlockSearch] = useState("");
  const [customImageUrl, setCustomImageUrl] = useState("");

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
    outlines: true,
    preview: false,
  });

  const activeTemplate =
    DEMO_TEMPLATES.find((tpl) => tpl.key === templateKey) ?? DEMO_TEMPLATES[0]!;
  const marketingHomeUrl = gosmeMarketingBaseUrl();
  const registerUrl = `${gosmeStudioBaseUrl()}/register`;
  const lastLoadedRef = useRef<string>("");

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
      setRightTab("traits");
    }
  }, [grapesState.selectedIsAnimatedText]);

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
          <label className="sr-only" htmlFor="demo-template-select">
            Pilih contoh laman
          </label>
          <select
            id="demo-template-select"
            value={templateKey}
            onChange={(e) => setTemplateKey(e.target.value as DemoTemplateKey)}
            className="h-8 rounded-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 text-xs font-medium text-[#051303]"
          >
            {DEMO_TEMPLATES.map((tpl) => (
              <option key={tpl.key} value={tpl.key}>
                {tpl.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setResetNonce((n) => n + 1)}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E8EAE8] bg-white px-2.5 text-xs font-medium text-[#3F4740] hover:border-[#051303] hover:text-[#051303]"
            title="Reset kanvas kepada contoh asal"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Reset
          </button>

          <span className="mx-1 h-4 w-px bg-[#E8EAE8]" aria-hidden="true" />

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
            onClick={() => setShowLeftPanel((v) => !v)}
            aria-label="Panel kiri"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8EAE8] bg-white text-[#3F4740] hover:text-[#051303]"
          >
            <PanelLeft size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowRightPanel((v) => !v)}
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

      {/* THIN DEMO NOTICE BANNER */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900 sm:px-4">
        <p className="flex items-center gap-1.5 font-medium">
          <Info size={13} className="shrink-0" aria-hidden="true" />
          Mod Demo interaktif: tiada fungsi simpan, muat turun HTML, muat naik gambar atau janaan AI. Perubahan hanya dalam pelayar anda.
        </p>
        <div className="flex items-center gap-2 lg:hidden">
          <select
            aria-label="Pilih contoh laman"
            value={templateKey}
            onChange={(e) => setTemplateKey(e.target.value as DemoTemplateKey)}
            className="h-6 rounded-md border border-amber-300 bg-white px-2 text-[11px] text-[#051303]"
          >
            {DEMO_TEMPLATES.map((tpl) => (
              <option key={tpl.key} value={tpl.key}>
                {tpl.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setResetNonce((n) => n + 1)}
            className="rounded-md border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#051303]"
          >
            Reset
          </button>
        </div>
      </div>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT PANEL: Blocks / Layers / Static Media */}
        <aside
          className={cx(
            "flex w-64 shrink-0 flex-col border-r border-[#E8EAE8] bg-white",
            !showLeftPanel && "hidden",
          )}
        >
          <div className="grid shrink-0 grid-cols-3 border-b border-[#E8EAE8] p-1.5">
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
              <p className="text-[11px] font-semibold text-[#3F4740]">Imej Contoh Statik</p>
              <div className="grid grid-cols-2 gap-2">
                {staticDemoMedia.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => grapesExport?.insertImageUrl(preset.url, preset.label)}
                    className="overflow-hidden rounded-lg border border-[#E8EAE8] bg-[#F9F9F8] text-left transition-colors hover:border-[#0F6B54]"
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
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
                setLeftTab("media");
              }}
            />
          </Suspense>
        </main>

        {/* RIGHT PANEL: Styles & Traits */}
        <aside
          className={cx(
            "flex w-64 shrink-0 flex-col border-l border-[#E8EAE8] bg-white",
            !showRightPanel && "hidden",
          )}
        >
          <div className="grid shrink-0 grid-cols-2 border-b border-[#E8EAE8] p-1.5">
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

          <div className="shrink-0 border-b border-[#E8EAE8] px-3 py-2 text-[11px] text-[#52525B]">
            <span className="font-semibold text-[#051303]">Dipilih:</span>{" "}
            {grapesState.selectedLabel ?? "Klik elemen di kanvas"}
          </div>

          <div className={cx("flex min-h-0 flex-1 flex-col overflow-y-auto", rightTab !== "styles" && "hidden")}>
            <div ref={setSelectorsEl} className="shrink-0 border-b border-[#E8EAE8] p-2" />
            <div ref={setStylesEl} className="min-h-0 flex-1 p-2" />
          </div>

          <div
            ref={setTraitsEl}
            className={cx("min-h-0 flex-1 overflow-y-auto p-2", rightTab !== "traits" && "hidden")}
          />
        </aside>
      </div>
    </div>
  );
}
