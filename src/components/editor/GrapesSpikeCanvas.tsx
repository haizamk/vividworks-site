import { useEffect, useRef } from "react";
import grapesjs from "grapesjs";
import "grapesjs/dist/css/grapes.min.css";
import "./gosme-grapes.css";
import { registerAnimatedTextComponent } from "./registerAnimatedTextComponent.ts";
import {
  ANIMATED_TEXT_STANDALONE_CSS,
  syncAnimatedTextInDocument,
} from "../../lib/animatedTextRuntime.ts";
import {
  EDITOR_FONT_OPTIONS,
  EDITOR_GOOGLE_FONTS_URL,
  normalizeFontFamilyValue,
} from "../../lib/editorFonts.ts";
import { sanitizeEditorHref } from "../../lib/editorLinkUrl.ts";

export type GrapesDeviceName = "Desktop" | "Tablet" | "Mobile";

export type SelectedTextSnapshot = {
  text: string;
  tagName: string;
  label: string;
  fontFamily: string;
  fontSize: string;
  color: string;
  href: string;
  openInNewTab: boolean;
  isLinkElement: boolean;
};

export type GrapesEditorState = {
  canUndo: boolean;
  canRedo: boolean;
  selectedLabel: string | null;
  selectedIsImageSlot: boolean;
  selectedImageUrl?: string | null;
  selectedIsAnimatedText: boolean;
  selectedIsTextEditable: boolean;
  selectedTextPreview: string;
  selectedFontFamily: string;
  selectedFontSize: string;
  selectedColor: string;
  outlines: boolean;
  preview: boolean;
};

export type GrapesEditorExport = {
  getHtml: () => string;
  getCss: () => string;
  setCode: (html: string, css?: string) => void;
  clearCanvas: () => void;
  setDevice: (device: GrapesDeviceName) => void;
  undo: () => void;
  redo: () => void;
  toggleOutlines: () => void;
  togglePreview: () => void;
  insertImageUrl: (url: string, alt?: string) => void;
  insertVideoHtml?: (html: string) => void;
  getSelectedTextSnapshot: () => SelectedTextSnapshot | null;
  updateSelectedText: (patch: {
    text?: string;
    fontFamily?: string;
    fontSize?: string;
    color?: string;
    href?: string;
    openInNewTab?: boolean;
  }) => boolean;
  deleteSelected: () => void;
};

type GrapesSpikeCanvasProps = {
  initialHtml?: string;
  initialCss?: string;
  fontUrls?: string[];
  planTier?: "starter" | "grow" | "pro";
  blocksContainer: HTMLDivElement | null;
  layersContainer: HTMLDivElement | null;
  selectorsContainer: HTMLDivElement | null;
  stylesContainer: HTMLDivElement | null;
  traitsContainer: HTMLDivElement | null;
  onEditorReady?: (editor: GrapesEditorExport) => void;
  onStateChange?: (state: GrapesEditorState) => void;
  onRequestMediaTab?: () => void;
  onRequestTextEdit?: () => void;
};

type GjsComponentLike = {
  get: (key: string) => unknown;
  set?: (key: string, value: unknown) => void;
  getClasses?: () => string[];
  getName?: () => string;
  getEl?: () => HTMLElement | null;
  getStyle?: () => Record<string, string>;
  addStyle?: (style: Record<string, string>) => void;
  removeStyle?: (prop: string) => void;
  getAttributes?: () => Record<string, string>;
  setAttributes?: (attrs: Record<string, string>) => void;
  removeAttributes?: (attrs: string | string[]) => void;
  find?: (selector: string) => GjsComponentLike[];
  components?: (content?: unknown) => { models?: GjsComponentLike[]; length?: number } | GjsComponentLike[];
  replaceWith?: (content: unknown) => GjsComponentLike | GjsComponentLike[];
  remove?: () => void;
};

const TEXT_EDITABLE_TAGS = new Set([
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "span",
  "a",
  "button",
  "li",
  "blockquote",
  "cite",
  "label",
  "dt",
  "dd",
  "strong",
  "em",
  "small",
  "figcaption",
]);

const NON_TEXT_TAGS = new Set([
  "img",
  "svg",
  "path",
  "circle",
  "rect",
  "line",
  "video",
  "iframe",
  "hr",
  "br",
  "input",
  "select",
  "textarea",
]);

function escapeTextToHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\r?\n/g, "<br />");
}

function rgbToHex(color: string): string {
  const trimmed = color.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase();
  const short = trimmed.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (short) {
    return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase();
  }
  const rgb = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!rgb) return "";
  const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0");
  return `#${toHex(rgb[1]!)}${toHex(rgb[2]!)}${toHex(rgb[3]!)}`;
}

function isTextEditableComponent(comp: GjsComponentLike | null | undefined): boolean {
  if (!comp) return false;
  const type = String(comp.get("type") ?? "").toLowerCase();
  if (type === "gosme-badge-starter" || type === "gosme-animated-text" || type === "image") {
    return false;
  }
  if (isFallbackPlaceholder(comp)) return false;
  const tag = String(comp.get("tagName") ?? "").toLowerCase();
  if (NON_TEXT_TAGS.has(tag)) return false;
  if (type === "text" || type === "link" || type === "textnode") return true;
  if (TEXT_EDITABLE_TAGS.has(tag)) return true;
  return false;
}

function extractComponentText(comp: GjsComponentLike): string {
  const el = comp.getEl?.();
  if (el) {
    const raw = (typeof el.innerText === "string" ? el.innerText : el.textContent) ?? "";
    return raw.replace(/\u00a0/g, " ").trim();
  }
  const content = comp.get("content");
  if (typeof content === "string") {
    return content.replace(/<[^>]*>/g, " ").trim();
  }
  return "";
}

function applyComponentText(comp: GjsComponentLike, nextText: string): void {
  const type = String(comp.get("type") ?? "").toLowerCase();
  if (type === "textnode") {
    comp.set?.("content", nextText);
    return;
  }
  const svgChildren = comp.find?.("svg") ?? [];
  if (svgChildren.length > 0) {
    const spanChildren = comp.find?.("span") ?? [];
    if (spanChildren.length > 0 && spanChildren[0]) {
      spanChildren[0].components?.(escapeTextToHtml(nextText));
      return;
    }
  }
  comp.components?.(escapeTextToHtml(nextText));
}

function ensureGoogleFontsLink(doc: Document | null | undefined): void {
  if (!doc?.head) return;
  if (doc.head.querySelector("#gosme-editor-google-fonts")) return;
  const link = doc.createElement("link");
  link.id = "gosme-editor-google-fonts";
  link.rel = "stylesheet";
  link.href = EDITOR_GOOGLE_FONTS_URL;
  doc.head.appendChild(link);
}

function dedupeSelectorManagerPanels(
  selectorsContainer: HTMLDivElement | null,
  stylesContainer: HTMLDivElement | null,
): void {
  if (selectorsContainer) {
    const tags = selectorsContainer.querySelectorAll(".gjs-clm-tags");
    tags.forEach((el, index) => {
      if (index > 0) el.remove();
    });
  }
  if (stylesContainer) {
    stylesContainer.querySelectorAll(".gjs-clm-tags").forEach((el) => el.remove());
  }
}

function isFallbackPlaceholder(comp: GjsComponentLike | null | undefined): boolean {
  if (!comp) return false;
  const classes = comp.getClasses?.() ?? [];
  return classes.some((cls) => cls === "fallback" || cls.endsWith("-fallback"));
}

function findImageOrFallbackTarget(comp: GjsComponentLike | null | undefined): GjsComponentLike | null {
  if (!comp) return null;
  if (comp.get("type") === "image" || String(comp.get("tagName") ?? "").toLowerCase() === "img") {
    return comp;
  }
  if (isFallbackPlaceholder(comp)) {
    return comp;
  }
  const nested = comp.find?.("img, [class*='-fallback']") ?? [];
  if (nested.length === 1) {
    return nested[0] ?? null;
  }
  if (nested.length > 1) {
    const firstFallback = nested.find((item) => isFallbackPlaceholder(item));
    return firstFallback ?? null;
  }
  return null;
}

const STARTER_BADGE_HTML =
  '<div data-gosme-badge="starter" style="border-top:1px solid #E4E4E0;background:#F9F9F8;padding:12px 16px;text-align:center;font-family:system-ui,-apple-system,sans-serif;font-size:12px;color:#3F4740;"><a href="https://gosme.my" target="_blank" rel="noopener noreferrer" style="color:#051303;font-weight:600;text-decoration:none;display:inline-flex;align-items:center;gap:6px;"><span style="display:inline-block;width:7px;height:7px;border-radius:999px;background:#0F6B54;"></span>Dibina Percuma oleh GOSME</a></div>';

const GROW_DEFAULT_BADGE_HTML =
  '<div data-gosme-badge="grow" style="border-top:1px solid #E4E4E0;background:#F9F9F8;padding:12px 16px;text-align:center;font-family:system-ui,-apple-system,sans-serif;font-size:12px;color:#3F4740;"><a href="https://gosme.my" target="_blank" rel="noopener noreferrer" style="color:#051303;font-weight:600;text-decoration:none;">Dibina Percuma oleh GOSME</a></div>';

function stripGosmeBadges(html: string): string {
  return html.replace(/<div\b[^>]*data-gosme-badge="[^"]*"[^>]*>[\s\S]*?<\/div>/gi, "");
}

function ensureBadgeHtml(html: string, planTier: "starter" | "grow" | "pro", forceDefaultForPaid: boolean): string {
  if (planTier === "starter") {
    return `${stripGosmeBadges(html).trim()}\n${STARTER_BADGE_HTML}`;
  }
  if (forceDefaultForPaid && !/data-gosme-badge=/i.test(html)) {
    return `${html.trim()}\n${GROW_DEFAULT_BADGE_HTML}`;
  }
  return html;
}

function iconSvg(path: string): string {
  return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
}

function registerGosmeBlocks(editor: ReturnType<typeof grapesjs.init>) {
  const bm = editor.BlockManager;

  // =========================================================================
  // 1. SUSUN ATUR (Layout — matching grapesjs-blocks-basic)
  // =========================================================================
  bm.add("gjs-col-1", {
    label: "1 Kolum",
    category: "Susun Atur",
    media: iconSvg('<rect x="3" y="4" width="18" height="16" rx="1"/>'),
    content: `<div style="display:flex;flex-wrap:wrap;padding:16px;min-height:80px;max-width:1120px;margin:0 auto;"><div style="flex:1 1 100%;padding:16px;min-height:60px;border:1px dashed #D4D4CE;"></div></div>`,
  });

  bm.add("gjs-col-2", {
    label: "2 Kolum",
    category: "Susun Atur",
    media: iconSvg('<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/>'),
    content: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;padding:24px;max-width:1120px;margin:0 auto;"><div style="padding:20px;min-height:90px;border:1px solid #E4E4E0;background:#FFFFFF;"><p style="margin:0;font-size:14px;color:#3F4740;">Kolum 1 — seret blok ke sini</p></div><div style="padding:20px;min-height:90px;border:1px solid #E4E4E0;background:#FFFFFF;"><p style="margin:0;font-size:14px;color:#3F4740;">Kolum 2 — seret blok ke sini</p></div></div>`,
  });

  bm.add("gjs-col-3", {
    label: "3 Kolum",
    category: "Susun Atur",
    media: iconSvg('<rect x="2" y="5" width="5" height="14" rx="1"/><rect x="9.5" y="5" width="5" height="14" rx="1"/><rect x="17" y="5" width="5" height="14" rx="1"/>'),
    content: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;padding:24px;max-width:1120px;margin:0 auto;"><div style="padding:20px;border:1px solid #E4E4E0;background:#FFFFFF;"><p style="margin:0;font-size:14px;color:#3F4740;">Kolum 1</p></div><div style="padding:20px;border:1px solid #E4E4E0;background:#FFFFFF;"><p style="margin:0;font-size:14px;color:#3F4740;">Kolum 2</p></div><div style="padding:20px;border:1px solid #E4E4E0;background:#FFFFFF;"><p style="margin:0;font-size:14px;color:#3F4740;">Kolum 3</p></div></div>`,
  });

  bm.add("gjs-col-3-7", {
    label: "2 Kolum 3/7",
    category: "Susun Atur",
    media: iconSvg('<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="11" y="4" width="10" height="16" rx="1"/>'),
    content: `<div style="display:flex;flex-wrap:wrap;gap:20px;padding:24px;max-width:1120px;margin:0 auto;"><div style="flex:3 1 220px;padding:20px;border:1px solid #E4E4E0;background:#F9F9F8;"><p style="margin:0;font-size:14px;color:#3F4740;">Panel 30%</p></div><div style="flex:7 1 360px;padding:20px;border:1px solid #E4E4E0;background:#FFFFFF;"><p style="margin:0;font-size:14px;color:#3F4740;">Kandungan Utama 70%</p></div></div>`,
  });

  bm.add("gjs-divider", {
    label: "Pembahagi",
    category: "Susun Atur",
    media: iconSvg('<line x1="3" y1="12" x2="21" y2="12"/>'),
    content: `<hr style="border:none;border-top:1px solid #E4E4E0;margin:28px 0;" />`,
  });

  bm.add("gjs-spacer", {
    label: "Ruang Kosong",
    category: "Susun Atur",
    media: iconSvg('<path d="M12 5v14"/><path d="m8 9 4-4 4 4"/><path d="m8 15 4 4 4-4"/>'),
    content: `<div style="height:48px;width:100%;"></div>`,
  });

  // =========================================================================
  // 2. ASAS (Basic Elements — matching GrapesJS official demo)
  // =========================================================================
  bm.add("gosme-heading", {
    label: "Tajuk Utama",
    category: "Asas",
    media: iconSvg('<path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M17 12h3v6"/>'),
    content: `<h2 style="font-size:2rem;font-weight:700;letter-spacing:-0.03em;color:#051303;margin:0 0 12px 0;">Tajuk Bahagian Anda</h2>`,
  });

  bm.add("gosme-text", {
    label: "Perenggan",
    category: "Asas",
    media: iconSvg('<path d="M17 6.1H3"/><path d="M21 12.1H3"/><path d="M15.1 18H3"/>'),
    content: `<p style="font-size:15px;line-height:1.65;color:#3F4740;margin:0 0 16px 0;max-width:60ch;">Tulis penerangan ringkas mengenai produk, perkhidmatan atau keunikan perniagaan anda di sini.</p>`,
  });

  bm.add("gosme-link", {
    label: "Pautan",
    category: "Asas",
    media: iconSvg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
    content: `<a href="#" style="color:#0F6B54;font-weight:600;text-decoration:underline;font-size:15px;">Ketahui lebih lanjut →</a>`,
  });

  bm.add("gosme-button", {
    label: "Butang CTA",
    category: "Asas",
    media: iconSvg('<rect x="3" y="7" width="18" height="10" rx="5"/>'),
    content: `<a href="#hubungi" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#051303;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">Hubungi Kami</a>`,
  });

  bm.add("gosme-image", {
    label: "Gambar",
    category: "Asas",
    media: iconSvg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'),
    content: { type: "image" },
  });

  bm.add("gosme-video", {
    label: "Video",
    category: "Asas",
    media: iconSvg('<rect x="2" y="5" width="20" height="14" rx="2"/><polygon points="10 9 15 12 10 15 10 9"/>'),
    content: {
      type: "video",
      src: "",
      style: { height: "350px", width: "100%", "max-width": "640px", margin: "16px auto", display: "block" },
    },
  });

  bm.add("gosme-map", {
    label: "Peta Lokasi",
    category: "Asas",
    media: iconSvg('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'),
    content: {
      type: "map",
      style: { height: "320px", width: "100%" },
    },
  });

  bm.add("gosme-quote", {
    label: "Petikan",
    category: "Asas",
    media: iconSvg('<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>'),
    content: `<blockquote style="border-left:3px solid #0F6B54;padding:12px 20px;margin:16px 0;background:#F9F9F8;color:#051303;font-size:16px;line-height:1.6;">“Kualiti kerja yang konsisten membina kepercayaan pelanggan jangka panjang.”</blockquote>`,
  });

  // =========================================================================
  // 3. SEKSYEN LAMAN (Pre-built Webpage Sections)
  // =========================================================================
  bm.add("gosme-navbar", {
    label: "Bar Navigasi",
    category: "Seksyen",
    media: iconSvg('<rect x="3" y="4" width="18" height="5" rx="1"/><line x1="6" y1="6.5" x2="10" y2="6.5"/><line x1="14" y1="6.5" x2="18" y2="6.5"/>'),
    content: `
      <header style="border-bottom:1px solid #E4E4E0;background:#FFFFFF;padding:16px 24px;">
        <div style="max-width:1120px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
          <a href="#" style="font-size:18px;font-weight:700;letter-spacing:-0.03em;color:#051303;text-decoration:none;">Jenama Anda</a>
          <nav style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;font-size:14px;">
            <a href="#utama" style="color:#3F4740;text-decoration:none;">Utama</a>
            <a href="#servis" style="color:#3F4740;text-decoration:none;">Perkhidmatan</a>
            <a href="#harga" style="color:#3F4740;text-decoration:none;">Pakej</a>
            <a href="#hubungi" style="padding:8px 18px;border-radius:999px;background:#051303;color:#FFFFFF;font-weight:600;text-decoration:none;">Hubungi</a>
          </nav>
        </div>
      </header>
    `,
  });

  bm.add("gosme-hero", {
    label: "Hero Editorial",
    category: "Seksyen",
    media: iconSvg('<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="10" x2="17" y2="10"/><line x1="9" y1="14" x2="15" y2="14"/>'),
    content: `
      <section style="padding:72px 24px;background:#F9F9F8;border-bottom:1px solid #E4E4E0;text-align:center;">
        <div style="max-width:760px;margin:0 auto;">
          <p style="font-family:monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#0F6B54;margin:0 0 14px 0;">PERNIAGAAN TEMPATAN MALAYSIA</p>
          <h1 style="font-size:2.75rem;line-height:1.08;font-weight:700;letter-spacing:-0.03em;color:#051303;margin:0 0 16px 0;">Penyelesaian dipercayai untuk pelanggan anda.</h1>
          <p style="font-size:16px;line-height:1.6;color:#3F4740;margin:0 auto 28px;max-width:560px;">Terangkan nilai utama perniagaan anda dengan jelas supaya pelawat terus yakin untuk membuat tempahan.</p>
          <a href="#hubungi" style="display:inline-block;padding:12px 28px;border-radius:999px;background:#051303;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">Tempah Sekarang</a>
        </div>
      </section>
    `,
  });

  bm.add("gosme-3grid", {
    label: "Grid 3 Ciri",
    category: "Seksyen",
    media: iconSvg('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'),
    content: `
      <section style="padding:56px 24px;max-width:1120px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;">
        <div style="border:1px solid #E4E4E0;background:#FFFFFF;padding:24px;">
          <p style="font-family:monospace;font-size:11px;color:#0F6B54;margin:0 0 8px 0;">01</p>
          <h3 style="font-size:17px;font-weight:600;color:#051303;margin:0 0 6px 0;">Kualiti Terjamin</h3>
          <p style="font-size:14px;line-height:1.6;color:#3F4740;margin:0;">Penerangan ringkas tentang tawaran atau keistimewaan pertama perniagaan anda.</p>
        </div>
        <div style="border:1px solid #E4E4E0;background:#FFFFFF;padding:24px;">
          <p style="font-family:monospace;font-size:11px;color:#0F6B54;margin:0 0 8px 0;">02</p>
          <h3 style="font-size:17px;font-weight:600;color:#051303;margin:0 0 6px 0;">Servis Pantas</h3>
          <p style="font-size:14px;line-height:1.6;color:#3F4740;margin:0;">Penerangan ringkas tentang tawaran atau keistimewaan kedua perniagaan anda.</p>
        </div>
        <div style="border:1px solid #E4E4E0;background:#FFFFFF;padding:24px;">
          <p style="font-family:monospace;font-size:11px;color:#0F6B54;margin:0 0 8px 0;">03</p>
          <h3 style="font-size:17px;font-weight:600;color:#051303;margin:0 0 6px 0;">Harga Telus</h3>
          <p style="font-size:14px;line-height:1.6;color:#3F4740;margin:0;">Penerangan ringkas tentang tawaran atau keistimewaan ketiga perniagaan anda.</p>
        </div>
      </section>
    `,
  });

  bm.add("gosme-faq", {
    label: "Seksyen FAQ",
    category: "Seksyen",
    media: iconSvg('<circle cx="12" cy="12" r="9"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'),
    content: `
      <section style="padding:56px 24px;max-width:860px;margin:0 auto;">
        <p style="font-family:monospace;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#0F6B54;margin:0 0 8px 0;">SOALAN LAZIM</p>
        <h2 style="font-size:2rem;font-weight:700;letter-spacing:-0.03em;color:#051303;margin:0 0 24px 0;">Pertanyaan pelanggan</h2>
        <div style="border-top:1px solid #E4E4E0;padding:18px 0;">
          <h3 style="font-size:16px;font-weight:600;color:#051303;margin:0 0 6px 0;">Bagaimana cara membuat tempahan?</h3>
          <p style="font-size:14px;line-height:1.6;color:#3F4740;margin:0;">Anda boleh hubungi kami terus melalui butang WhatsApp atau isi borang pertanyaan di bawah.</p>
        </div>
        <div style="border-top:1px solid #E4E4E0;border-bottom:1px solid #E4E4E0;padding:18px 0;">
          <h3 style="font-size:16px;font-weight:600;color:#051303;margin:0 0 6px 0;">Di manakah lokasi operasi anda?</h3>
          <p style="font-size:14px;line-height:1.6;color:#3F4740;margin:0;">Kami beroperasi di Lembah Klang dan menerima tempahan dari seluruh Malaysia.</p>
        </div>
      </section>
    `,
  });

  bm.add("gosme-footer", {
    label: "Footer Laman",
    category: "Seksyen",
    media: iconSvg('<rect x="3" y="15" width="18" height="5" rx="1"/><line x1="6" y1="17.5" x2="12" y2="17.5"/>'),
    content: `
      <footer style="border-top:1px solid #E4E4E0;background:#F9F9F8;padding:40px 24px;">
        <div style="max-width:1120px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;">
          <div>
            <p style="font-size:16px;font-weight:700;color:#051303;margin:0;">Jenama Anda</p>
            <p style="font-size:13px;color:#52525B;margin:4px 0 0 0;">© 2026 Hak cipta terpelihara.</p>
          </div>
          <div style="display:flex;gap:16px;font-size:13px;">
            <a href="#utama" style="color:#3F4740;text-decoration:none;">Utama</a>
            <a href="#servis" style="color:#3F4740;text-decoration:none;">Servis</a>
            <a href="#hubungi" style="color:#3F4740;text-decoration:none;">Hubungi</a>
          </div>
        </div>
      </footer>
    `,
  });

  // =========================================================================
  // 4. BORANG (Forms — matching grapesjs-plugin-forms in demo.html)
  // =========================================================================
  bm.add("gosme-form", {
    label: "Borang Hubungi",
    category: "Borang",
    media: iconSvg('<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="13" y2="13"/>'),
    content: `
      <form style="max-width:520px;border:1px solid #E4E4E0;background:#FFFFFF;padding:28px;margin:16px auto;">
        <h3 style="font-size:20px;font-weight:700;color:#051303;margin:0 0 16px 0;">Hantar Pertanyaan</h3>
        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:12px;font-weight:600;color:#3F4740;margin-bottom:6px;">Nama Penuh</label>
          <input type="text" placeholder="Nama anda" style="width:100%;padding:10px 12px;border:1px solid #E4E4E0;background:#F9F9F8;font-size:14px;box-sizing:border-box;" />
        </div>
        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:12px;font-weight:600;color:#3F4740;margin-bottom:6px;">No. Telefon / WhatsApp</label>
          <input type="tel" placeholder="012-345 6789" style="width:100%;padding:10px 12px;border:1px solid #E4E4E0;background:#F9F9F8;font-size:14px;box-sizing:border-box;" />
        </div>
        <div style="margin-bottom:18px;">
          <label style="display:block;font-size:12px;font-weight:600;color:#3F4740;margin-bottom:6px;">Mesej</label>
          <textarea rows="3" placeholder="Nyatakan tarikh atau keperluan anda…" style="width:100%;padding:10px 12px;border:1px solid #E4E4E0;background:#F9F9F8;font-size:14px;box-sizing:border-box;"></textarea>
        </div>
        <button type="submit" style="width:100%;padding:12px 20px;border:none;border-radius:999px;background:#051303;color:#FFFFFF;font-size:14px;font-weight:600;cursor:pointer;">Hantar Mesej</button>
      </form>
    `,
  });

  bm.add("gosme-input", {
    label: "Medan Input",
    category: "Borang",
    media: iconSvg('<rect x="3" y="8" width="18" height="8" rx="1"/>'),
    content: `<input type="text" placeholder="Masukkan teks…" style="width:100%;max-width:360px;padding:10px 12px;border:1px solid #E4E4E0;background:#FFFFFF;font-size:14px;" />`,
  });

  bm.add("gosme-textarea", {
    label: "Kotak Teks",
    category: "Borang",
    media: iconSvg('<rect x="3" y="5" width="18" height="14" rx="1"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="14" y2="13"/>'),
    content: `<textarea rows="4" placeholder="Tulis catatan anda…" style="width:100%;max-width:360px;padding:10px 12px;border:1px solid #E4E4E0;background:#FFFFFF;font-size:14px;"></textarea>`,
  });

  bm.add("gosme-select", {
    label: "Menu Pilihan",
    category: "Borang",
    media: iconSvg('<rect x="3" y="8" width="18" height="8" rx="1"/><path d="m15 11 2 2 2-2"/>'),
    content: `<select style="width:100%;max-width:360px;padding:10px 12px;border:1px solid #E4E4E0;background:#FFFFFF;font-size:14px;"><option value="">Pilih pakej…</option><option value="1">Pakej Asas</option><option value="2">Pakej Lengkap</option></select>`,
  });

  // =========================================================================
  // 5. BISNES MALAYSIA (GOSME Exclusive)
  // =========================================================================
  bm.add("gosme-whatsapp", {
    label: "Butang WhatsApp",
    category: "Bisnes Malaysia",
    media: iconSvg('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>'),
    content: `<a href="https://wa.me/60123456789?text=Hai%2C%20saya%20berminat%20untuk%20bertanya%20tentang%20servis%20anda" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;padding:12px 24px;border-radius:999px;background:#0F6B54;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">Hubungi via WhatsApp →</a>`,
  });

  bm.add("gosme-pricing-card", {
    label: "Kad Harga",
    category: "Bisnes Malaysia",
    media: iconSvg('<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="13" y2="9"/><line x1="7" y1="14" x2="17" y2="14"/>'),
    content: `
      <div style="max-width:340px;border:1px solid #051303;background:#FFFFFF;padding:28px;">
        <p style="font-family:monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#0F6B54;margin:0 0 8px 0;">PAKEJ PILIHAN</p>
        <h3 style="font-size:22px;font-weight:700;color:#051303;margin:0 0 6px 0;">Pakej Lengkap</h3>
        <p style="font-size:32px;font-weight:700;letter-spacing:-0.03em;color:#051303;margin:12px 0;">RM199</p>
        <p style="font-size:14px;line-height:1.6;color:#3F4740;margin:0 0 20px 0;">Termasuk khidmat penuh, konsultasi dan jaminan kepuasan pelanggan.</p>
        <a href="#hubungi" style="display:block;text-align:center;padding:11px 20px;border-radius:999px;background:#051303;color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none;">Tempah Pakej Ini</a>
      </div>
    `,
  });

  bm.add("gosme-hours", {
    label: "Waktu Operasi",
    category: "Bisnes Malaysia",
    media: iconSvg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>'),
    content: `
      <div style="max-width:440px;border:1px solid #E4E4E0;background:#F9F9F8;padding:24px;">
        <p style="font-family:monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#0F6B54;margin:0 0 12px 0;">WAKTU OPERASI &amp; LOKASI</p>
        <div style="display:flex;justify-content:space-between;border-bottom:1px solid #E4E4E0;padding:8px 0;font-size:14px;color:#051303;"><span>Isnin – Jumaat</span><strong>9:00 pagi – 6:00 petang</strong></div>
        <div style="display:flex;justify-content:space-between;border-bottom:1px solid #E4E4E0;padding:8px 0;font-size:14px;color:#051303;"><span>Sabtu</span><strong>9:00 pagi – 2:00 petang</strong></div>
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:14px;color:#3F4740;"><span>Ahad &amp; Cuti Umum</span><span>Tutup</span></div>
      </div>
    `,
  });

  bm.add("gosme-testimonial", {
    label: "Testimoni",
    category: "Bisnes Malaysia",
    media: iconSvg('<path d="M12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2z"/>'),
    content: `
      <blockquote style="max-width:460px;border:1px solid #E4E4E0;background:#FFFFFF;padding:24px;margin:0;">
        <p style="font-size:15px;line-height:1.65;color:#051303;margin:0 0 16px 0;">“Servis yang sangat pantas, kemas dan harga berpatutan. Memang saya syorkan kepada rakan-rakan.”</p>
        <footer style="font-size:13px;font-weight:600;color:#0F6B54;">— Puan Aisyah, Shah Alam</footer>
      </blockquote>
    `,
  });

  bm.add("gosme-promo-banner", {
    label: "Banner Promosi",
    category: "Bisnes Malaysia",
    media: iconSvg('<path d="M3 11v2a1 1 0 0 0 1 1h2l4 4V6L6 10H4a1 1 0 0 0-1 1Z"/><path d="M16 9a5 5 0 0 1 0 6"/>'),
    content: `
      <div style="background:#051303;color:#FFFFFF;padding:14px 20px;text-align:center;font-size:13px;">
        <span style="font-family:monospace;letter-spacing:0.08em;text-transform:uppercase;color:#8CD6BE;margin-right:10px;">PROMOSI BULAN INI</span>
        <span>Diskaun 15% untuk tempahan awal minggu ini.</span>
        <a href="#hubungi" style="color:#FFFFFF;font-weight:600;text-decoration:underline;margin-left:10px;">Tuntut Tawaran →</a>
      </div>
    `,
  });
}

const BASE_CSS_START = "/* GOSME_BASE_START */";
const BASE_CSS_END = "/* GOSME_BASE_END */";

function splitPreservedBaseCss(cssText: string): { baseCss: string; editedCss: string } {
  const startIdx = cssText.indexOf(BASE_CSS_START);
  const endIdx = cssText.indexOf(BASE_CSS_END);
  if (startIdx >= 0 && endIdx > startIdx) {
    const baseCss = cssText.slice(startIdx + BASE_CSS_START.length, endIdx).trim();
    const before = cssText.slice(0, startIdx).trim();
    const after = cssText.slice(endIdx + BASE_CSS_END.length).trim();
    return { baseCss, editedCss: [before, after].filter(Boolean).join("\n").trim() };
  }
  return { baseCss: cssText.trim(), editedCss: cssText.trim() };
}

function extractCssImports(cssText: string): string[] {
  return [...cssText.matchAll(/^@import\s+(?:url\((?:'[^']*'|"[^"]*"|[^)]*)\)|'[^']*'|"[^"]*")[^;\n]*;/gim)]
    .map((m) => m[0].trim())
    .filter(Boolean);
}

export function GrapesSpikeCanvas({
  initialHtml,
  initialCss,
  fontUrls,
  planTier = "starter",
  blocksContainer,
  layersContainer,
  selectorsContainer,
  stylesContainer,
  traitsContainer,
  onEditorReady,
  onStateChange,
  onRequestMediaTab,
  onRequestTextEdit,
}: GrapesSpikeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<ReturnType<typeof grapesjs.init> | null>(null);
  const readyRef = useRef(onEditorReady);
  const stateChangeRef = useRef(onStateChange);
  const mediaTabRef = useRef(onRequestMediaTab);
  const textEditRef = useRef(onRequestTextEdit);
  const planTierRef = useRef(planTier);
  const preservedBaseCssRef = useRef("");
  const preservedCssPreambleRef = useRef("");
  readyRef.current = onEditorReady;
  stateChangeRef.current = onStateChange;
  mediaTabRef.current = onRequestMediaTab;
  textEditRef.current = onRequestTextEdit;
  planTierRef.current = planTier;

  useEffect(() => {
    const mount = mountRef.current;
    if (
      !mount ||
      !blocksContainer ||
      !layersContainer ||
      !selectorsContainer ||
      !stylesContainer ||
      !traitsContainer ||
      editorRef.current
    ) {
      return;
    }

    // Clear external containers before init to prevent duplicate panels (e.g. duplicate Classes)
    blocksContainer.innerHTML = "";
    layersContainer.innerHTML = "";
    selectorsContainer.innerHTML = "";
    stylesContainer.innerHTML = "";
    traitsContainer.innerHTML = "";

    const editor = grapesjs.init({
      container: mount,
      height: "100%",
      width: "auto",
      storageManager: false,
      noticeOnUnload: false,
      panels: { defaults: [] },
      blockManager: { appendTo: blocksContainer },
      layerManager: { appendTo: layersContainer },
      selectorManager: { appendTo: selectorsContainer, componentFirst: true },
      traitManager: { appendTo: traitsContainer },
      styleManager: {
        appendTo: stylesContainer,
        sectors: [
          {
            name: "Tipografi",
            open: true,
            buildProps: [
              "font-family",
              "font-size",
              "font-weight",
              "letter-spacing",
              "color",
              "line-height",
              "text-align",
              "text-decoration",
            ],
            properties: [
              {
                name: "Jenis Font",
                property: "font-family",
                type: "select",
                default: "",
                options: EDITOR_FONT_OPTIONS.map((opt) => ({ id: opt.id, label: opt.label })),
              },
            ],
          },
          {
            name: "Dimensi & Ruang",
            open: false,
            buildProps: ["width", "height", "max-width", "min-height", "margin", "padding"],
          },
          {
            name: "Susun Atur",
            open: false,
            buildProps: ["display", "flex-direction", "justify-content", "align-items", "gap", "position"],
          },
          {
            name: "Dekorasi & Latar",
            open: false,
            buildProps: ["background-color", "background", "opacity", "border-radius", "border", "box-shadow"],
          },
          {
            name: "Ekstra",
            open: false,
            buildProps: ["transition", "cursor", "overflow"],
          },
        ],
      },
      deviceManager: {
        devices: [
          { name: "Desktop", width: "" },
          { name: "Tablet", width: "768px", widthMedia: "992px" },
          { name: "Mobile", width: "390px", widthMedia: "480px" },
        ],
      },
    });

    registerGosmeBlocks(editor);
    const cleanupAnimatedText = registerAnimatedTextComponent(editor);
    ensureGoogleFontsLink(document);
    dedupeSelectorManagerPanels(selectorsContainer, stylesContainer);
    window.requestAnimationFrame(() => {
      dedupeSelectorManagerPanels(selectorsContainer, stylesContainer);
    });

    editor.Commands.add("gosme-open-text-editor", {
      run: () => {
        textEditRef.current?.();
      },
    });
    editor.Commands.add("gosme-open-media", {
      run: () => {
        mediaTabRef.current?.();
      },
    });

    // Lock Starter attribution badge inside GrapesJS so Starter users cannot delete or edit it
    editor.Components.addType("gosme-badge-starter", {
      isComponent: (el) =>
        el instanceof HTMLElement && el.getAttribute("data-gosme-badge") === "starter",
      model: {
        defaults: {
          name: "Lencana GOSME (Wajib Starter)",
          removable: false,
          copyable: false,
          draggable: false,
          droppable: false,
          editable: false,
          selectable: false,
          hoverable: false,
          badgable: false,
          layerable: false,
        },
      },
    });

    editor.Commands.run("sw-visibility");

    let outlinesOn = true;
    let previewOn = false;

    const readLinkAttrs = (comp: GjsComponentLike): { href: string; target: string } => {
      const attrs = comp.getAttributes?.() ?? {};
      const el = comp.getEl?.();
      const href = String(attrs.href ?? el?.getAttribute("href") ?? "").trim();
      const target = String(attrs.target ?? el?.getAttribute("target") ?? "").trim();
      return { href, target };
    };

    const readTextSnapshot = (comp: GjsComponentLike | undefined): SelectedTextSnapshot | null => {
      if (!comp || !isTextEditableComponent(comp)) return null;
      const style = comp.getStyle?.() ?? {};
      const el = comp.getEl?.();
      const win = el?.ownerDocument?.defaultView;
      const computed = el && win ? win.getComputedStyle(el) : null;
      const rawFont = style["font-family"] || computed?.fontFamily || "";
      const rawColor = style.color || "";
      const tagName = String(comp.get("tagName") ?? "div").toLowerCase();
      const type = String(comp.get("type") ?? "").toLowerCase();
      const isDirectLink = tagName === "a" || type === "link";
      const text = extractComponentText(comp);

      let href = "";
      let target = "";
      let isLinkElement = isDirectLink;
      if (isDirectLink) {
        ({ href, target } = readLinkAttrs(comp));
      } else {
        const nestedLinks = comp.find?.("a") ?? [];
        if (nestedLinks.length === 1 && nestedLinks[0]) {
          const linkText = extractComponentText(nestedLinks[0]);
          if (linkText && linkText === text) {
            ({ href, target } = readLinkAttrs(nestedLinks[0]));
            isLinkElement = true;
          }
        }
      }

      const cleanHref = href === "#" ? "" : href;

      return {
        text,
        tagName,
        label: comp.getName?.() ?? String(comp.get("tagName") || "Teks"),
        fontFamily: normalizeFontFamilyValue(rawFont),
        fontSize: style["font-size"] || "",
        color: rawColor ? rgbToHex(rawColor) : "",
        href: cleanHref,
        openInNewTab: cleanHref ? target === "_blank" : true,
        isLinkElement,
      };
    };

    const emitState = () => {
      const um = editor.UndoManager;
      const selected = editor.getSelected() as unknown as GjsComponentLike | undefined;
      const imageTarget = findImageOrFallbackTarget(selected);
      const imageAttrs = imageTarget?.get("type") === "image" ? imageTarget.getAttributes?.() : undefined;
      const selectedImageUrl = typeof imageAttrs?.src === "string" && imageAttrs.src.trim() !== ""
        ? imageAttrs.src.trim()
        : null;
      const isText = isTextEditableComponent(selected);
      const snapshot = isText ? readTextSnapshot(selected) : null;
      stateChangeRef.current?.({
        canUndo: um.hasUndo(),
        canRedo: um.hasRedo(),
        selectedLabel: selected
          ? (selected.getName?.() ?? String(selected.get("tagName") || "Elemen"))
          : null,
        selectedIsImageSlot: Boolean(imageTarget),
        selectedImageUrl,
        selectedIsAnimatedText: selected?.get("type") === "gosme-animated-text",
        selectedIsTextEditable: isText,
        selectedTextPreview: snapshot?.text.slice(0, 60) ?? "",
        selectedFontFamily: snapshot?.fontFamily ?? "",
        selectedFontSize: snapshot?.fontSize ?? "",
        selectedColor: snapshot?.color ?? "",
        outlines: outlinesOn,
        preview: previewOn,
      });
    };

    const ensureTextToolbarButton = (comp: GjsComponentLike | undefined) => {
      if (!comp || !isTextEditableComponent(comp) || !comp.set) return;
      const current = comp.get("toolbar");
      if (!Array.isArray(current)) return;
      if (current.some((item: { id?: string }) => item?.id === "gosme-edit-text")) return;
      comp.set("toolbar", [
        {
          id: "gosme-edit-text",
          attributes: { title: "Edit Teks, URL & Font", class: "gjs-toolbar-item" },
          label:
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
          command: "gosme-open-text-editor",
        },
        ...current,
      ]);
    };

    const ensureMediaToolbarButton = (comp: GjsComponentLike | undefined) => {
      if (!comp || !comp.set) return;
      const imgTarget = findImageOrFallbackTarget(comp);
      if (!imgTarget) return;
      const current = comp.get("toolbar");
      if (!Array.isArray(current)) return;
      if (current.some((item: { id?: string }) => item?.id === "gosme-open-media")) return;
      comp.set("toolbar", [
        {
          id: "gosme-open-media",
          attributes: { title: "Koleksi Media & Video", class: "gjs-toolbar-item" },
          label:
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
          command: "gosme-open-media",
        },
        ...current,
      ]);
    };

    const bindCanvasDblClick = () => {
      const doc = editor.Canvas.getDocument();
      if (!doc) return;
      const handleDblClick = (event: MouseEvent) => {
        const el = event.target as HTMLElement | null;
        if (!el) return;
        const hit = el.closest?.("img, [class*='-fallback'], .fallback");
        if (hit) {
          mediaTabRef.current?.();
        }
      };
      let lastTapTime = 0;
      let lastTapX = 0;
      let lastTapY = 0;
      const handleTouchEnd = (event: TouchEvent) => {
        const touch = event.changedTouches?.[0];
        if (!touch) return;
        const now = Date.now();
        const delta = now - lastTapTime;
        const dist = Math.hypot(touch.clientX - lastTapX, touch.clientY - lastTapY);
        lastTapTime = now;
        lastTapX = touch.clientX;
        lastTapY = touch.clientY;
        if (delta > 0 && delta < 360 && dist < 28) {
          const el = event.target as HTMLElement | null;
          const hitImage = el?.closest?.("img, [class*='-fallback'], .fallback");
          if (hitImage) {
            mediaTabRef.current?.();
            return;
          }
          const selected = editor.getSelected() as unknown as GjsComponentLike | undefined;
          if (isTextEditableComponent(selected)) {
            textEditRef.current?.();
          }
        }
      };
      doc.addEventListener("dblclick", handleDblClick);
      doc.addEventListener("touchend", handleTouchEnd, { passive: true });
    };

    editor.on("canvas:frame:load", bindCanvasDblClick);
    editor.on("component:selected", (comp: unknown) => {
      ensureTextToolbarButton(comp as GjsComponentLike);
      ensureMediaToolbarButton(comp as GjsComponentLike);
      dedupeSelectorManagerPanels(selectorsContainer, stylesContainer);
    });
    editor.on("component:selected component:deselected change:changesCount update", emitState);
    emitState();

    const syncBaseStyleAndAnimatedText = (baseCss: string) => {
      const frameDoc = editor.Canvas.getDocument();
      if (!frameDoc?.head) return;
      ensureGoogleFontsLink(frameDoc);
      const existingBase = frameDoc.head.querySelector("#gosme-site-css-base");
      if (baseCss) {
        const baseStyle = existingBase ?? frameDoc.createElement("style");
        baseStyle.id = "gosme-site-css-base";
        baseStyle.textContent = baseCss;
        if (!existingBase) {
          frameDoc.head.insertBefore(baseStyle, frameDoc.head.firstChild);
        }
      } else if (existingBase) {
        existingBase.remove();
      }
      const existingAtStyle = frameDoc.head.querySelector("#gosme-animated-text-style");
      if (!existingAtStyle) {
        const atStyle = frameDoc.createElement("style");
        atStyle.id = "gosme-animated-text-style";
        atStyle.textContent = ANIMATED_TEXT_STANDALONE_CSS;
        frameDoc.head.appendChild(atStyle);
      }
      syncAnimatedTextInDocument(frameDoc);
    };

    editorRef.current = editor;
    readyRef.current?.({
      getHtml: () => {
        const raw = editor.getHtml() ?? "";
        return planTierRef.current === "starter" ? ensureBadgeHtml(raw, "starter", false) : raw;
      },
      getCss: () => {
        const currentCss = editor.getCss() ?? "";
        const baseCss = preservedBaseCssRef.current.trim();
        if (!baseCss) return currentCss;
        const { editedCss } = splitPreservedBaseCss(currentCss);
        // Strip any @import from editedCss if already present inside baseCss so imports stay valid at top of stylesheet.
        const baseImports = extractCssImports(baseCss);
        let cleanEdited = editedCss;
        for (const imp of baseImports) {
          cleanEdited = cleanEdited.replace(imp, "");
        }
        return `${BASE_CSS_START}\n${baseCss}\n${BASE_CSS_END}\n${cleanEdited.trim()}`;
      },
      setCode: (html, css) => {
        const rawCss = typeof css === "string" ? css.trim() : "";
        const { baseCss, editedCss } = splitPreservedBaseCss(rawCss);
        if (typeof css === "string") {
          preservedBaseCssRef.current = baseCss;
          // MUST call setStyle() BEFORE setComponents() — GrapesJS 0.22 clears CssComposer inside setStyle(),
          // which otherwise wipes all inline style="..." rules extracted during setComponents(html).
          editor.setStyle(editedCss);
        }
        editor.setComponents(ensureBadgeHtml(html, planTierRef.current, false));
        syncBaseStyleAndAnimatedText(typeof css === "string" ? baseCss : preservedBaseCssRef.current);
        window.setTimeout(() => syncBaseStyleAndAnimatedText(typeof css === "string" ? baseCss : preservedBaseCssRef.current), 80);
        emitState();
      },
      clearCanvas: () => {
        editor.DomComponents.clear();
        editor.CssComposer.clear();
        if (planTierRef.current === "starter") {
          editor.setComponents(STARTER_BADGE_HTML);
        }
        emitState();
      },
      setDevice: (device) => editor.setDevice(device),
      undo: () => {
        editor.UndoManager.undo();
        emitState();
      },
      redo: () => {
        editor.UndoManager.redo();
        emitState();
      },
      toggleOutlines: () => {
        if (outlinesOn) {
          editor.Commands.stop("sw-visibility");
          outlinesOn = false;
        } else {
          editor.Commands.run("sw-visibility");
          outlinesOn = true;
        }
        emitState();
      },
      togglePreview: () => {
        if (previewOn) {
          editor.Commands.stop("preview");
          previewOn = false;
        } else {
          editor.Commands.run("preview");
          previewOn = true;
        }
        emitState();
      },
      insertImageUrl: (url, alt = "Gambar perniagaan") => {
        const selected = editor.getSelected() as unknown as GjsComponentLike | undefined;
        const target = findImageOrFallbackTarget(selected);
        if (target && target.get("type") === "image") {
          target.setAttributes?.({ src: url, alt });
          editor.select(target as unknown as Parameters<typeof editor.select>[0]);
          emitState();
          return;
        }
        if (target && isFallbackPlaceholder(target) && typeof target.replaceWith === "function") {
          const keptClasses = (target.getClasses?.() ?? [])
            .filter((cls) => cls !== "fallback" && !cls.endsWith("-fallback"))
            .join(" ");
          const replaced = target.replaceWith({
            type: "image",
            attributes: {
              src: url,
              alt,
              ...(keptClasses ? { class: keptClasses } : {}),
            },
            style: keptClasses
              ? {}
              : {
                  width: "100%",
                  height: "100%",
                  "object-fit": "cover",
                  display: "block",
                },
          });
          const nextComp = Array.isArray(replaced) ? replaced[0] : replaced;
          if (nextComp) {
            editor.select(nextComp as unknown as Parameters<typeof editor.select>[0]);
          }
          emitState();
          return;
        }
        const wrapper = editor.getWrapper();
        wrapper?.append(`<img src="${url}" alt="${alt}" style="max-width:100%;height:auto;display:block;margin:16px auto;" />`);
        emitState();
      },
      insertVideoHtml: (html: string) => {
        const selected = editor.getSelected() as unknown as GjsComponentLike | undefined;
        const target = findImageOrFallbackTarget(selected) ?? selected;
        if (target && typeof target.replaceWith === "function") {
          const isImg = target.get("type") === "image";
          const isFallback = isFallbackPlaceholder(target);
          const isVideoEmbed = (target.getClasses?.() ?? []).includes("gosme-video-embed");
          if (isImg || isFallback || isVideoEmbed) {
            const replaced = target.replaceWith(html);
            const nextComp = Array.isArray(replaced) ? replaced[0] : replaced;
            if (nextComp) {
              editor.select(nextComp as unknown as Parameters<typeof editor.select>[0]);
            }
            emitState();
            return;
          }
        }
        const wrapper = editor.getWrapper();
        wrapper?.append(html);
        emitState();
      },
      getSelectedTextSnapshot: () => {
        const selected = editor.getSelected() as unknown as GjsComponentLike | undefined;
        return readTextSnapshot(selected);
      },
      updateSelectedText: (patch) => {
        const selected = editor.getSelected() as unknown as GjsComponentLike | undefined;
        if (!selected || !isTextEditableComponent(selected)) return false;

        const tagName = String(selected.get("tagName") ?? "").toLowerCase();
        const type = String(selected.get("type") ?? "").toLowerCase();
        const isDirectLink = tagName === "a" || type === "link";

        const applyAnchorAttrs = (anchorComp: GjsComponentLike, hrefValue: string, wantNewTab: boolean) => {
          const nextAttrs: Record<string, string> = { ...(anchorComp.getAttributes?.() ?? {}) };
          const cleanHref = hrefValue || "#";
          nextAttrs.href = cleanHref;
          const useNewTab = Boolean(
            wantNewTab &&
              hrefValue &&
              !hrefValue.startsWith("#") &&
              !/^(?:mailto:|tel:)/i.test(hrefValue),
          );
          if (useNewTab) {
            nextAttrs.target = "_blank";
            nextAttrs.rel = "noopener noreferrer";
          } else {
            delete nextAttrs.target;
            delete nextAttrs.rel;
            anchorComp.removeAttributes?.(["target", "rel"]);
          }
          anchorComp.setAttributes?.(nextAttrs);
        };

        if (patch.href !== undefined) {
          const sanitized = sanitizeEditorHref(patch.href);
          if (!sanitized.valid) return false;
          const wantNewTab = Boolean(patch.openInNewTab);
          const nextText = typeof patch.text === "string" ? patch.text : extractComponentText(selected);

          if (isDirectLink) {
            if (typeof patch.text === "string") {
              applyComponentText(selected, patch.text);
            }
            applyAnchorAttrs(selected, sanitized.href, wantNewTab);
          } else {
            const nestedLinks = selected.find?.("a") ?? [];
            const singleMatchingLink =
              nestedLinks.length === 1 && nestedLinks[0] ? nestedLinks[0] : null;
            if (sanitized.href) {
              if (singleMatchingLink) {
                applyComponentText(singleMatchingLink, nextText);
                applyAnchorAttrs(singleMatchingLink, sanitized.href, wantNewTab);
              } else {
                const useNewTab = Boolean(
                  wantNewTab &&
                    !sanitized.href.startsWith("#") &&
                    !/^(?:mailto:|tel:)/i.test(sanitized.href),
                );
                const escapedHref = sanitized.href
                  .replace(/&/g, "&amp;")
                  .replace(/"/g, "&quot;")
                  .replace(/</g, "&lt;")
                  .replace(/>/g, "&gt;");
                const targetAttr = useNewTab ? ' target="_blank" rel="noopener noreferrer"' : "";
                selected.components?.(
                  `<a href="${escapedHref}"${targetAttr} style="color:inherit;text-decoration:underline;">${escapeTextToHtml(nextText)}</a>`,
                );
              }
            } else {
              applyComponentText(selected, nextText);
            }
          }
        } else if (typeof patch.text === "string") {
          applyComponentText(selected, patch.text);
        }

        const styleUpdates: Record<string, string> = {};
        if (patch.fontFamily !== undefined) {
          if (patch.fontFamily === "") {
            selected.removeStyle?.("font-family");
          } else {
            styleUpdates["font-family"] = patch.fontFamily;
          }
        }
        if (patch.fontSize !== undefined) {
          if (patch.fontSize === "") {
            selected.removeStyle?.("font-size");
          } else {
            styleUpdates["font-size"] = patch.fontSize;
          }
        }
        if (patch.color !== undefined) {
          if (patch.color === "") {
            selected.removeStyle?.("color");
          } else {
            styleUpdates.color = patch.color;
          }
        }
        if (Object.keys(styleUpdates).length > 0) {
          selected.addStyle?.(styleUpdates);
        }
        editor.trigger("update");
        emitState();
        return true;
      },
      deleteSelected: () => {
        const selected = editor.getSelected() as unknown as GjsComponentLike | undefined;
        if (!selected || selected.get("type") === "gosme-badge-starter") return;
        selected.remove?.();
        emitState();
      },
    });

    return () => {
      cleanupAnimatedText();
      editor.destroy();
      editorRef.current = null;
    };
  }, [blocksContainer, layersContainer, selectorsContainer, stylesContainer, traitsContainer]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (initialHtml?.trim()) {
      const rawCss = initialCss?.trim() ?? "";
      const { baseCss, editedCss } = splitPreservedBaseCss(rawCss);
      preservedBaseCssRef.current = baseCss;

      // MUST call setStyle() BEFORE setComponents() so GrapesJS preserves inline styles extracted into CssComposer.
      editor.setStyle(editedCss);
      editor.setComponents(ensureBadgeHtml(initialHtml, planTier, true));

      // Preserve @import lines (quote-aware so Google Fonts `;` inside `wght@0,500;0,600`
      // is never truncated) and CSS custom property rules (:root / [data-gosme-body-wrap] --*).
      const importLines = extractCssImports(baseCss);
      const customPropRules = [...baseCss.matchAll(/([^{};]*?(?::root|\[data-gosme-body-wrap\])[^{}]*\{[^}]*--[^}]*\})/gi)]
        .map((m) => m[1]?.trim() ?? "")
        .filter(Boolean);
      preservedCssPreambleRef.current = [...importLines, ...customPropRules].join("\n");

      // Inject intact baseCss as the first <style> in iframe <head> so declarations
      // GrapesJS CssComposer strips (e.g. `background: var(--ss-forest)` and linear-gradient
      // scrims using `var(...)`) always render faithfully while Style Manager overrides
      // emitted later in the cascade take precedence.
      const injectHeadAssets = () => {
        const frameDoc = editor.Canvas.getDocument();
        if (!frameDoc?.head) return;
        ensureGoogleFontsLink(frameDoc);
        const existingBase = frameDoc.head.querySelector("#gosme-site-css-base");
        if (baseCss) {
          const baseStyle = existingBase ?? frameDoc.createElement("style");
          baseStyle.id = "gosme-site-css-base";
          baseStyle.textContent = baseCss;
          if (!existingBase) {
            frameDoc.head.insertBefore(baseStyle, frameDoc.head.firstChild);
          }
        } else if (existingBase) {
          existingBase.remove();
        }
        const existingVars = frameDoc.head.querySelector("#gosme-site-css-vars");
        if (customPropRules.length > 0) {
          const styleEl = existingVars ?? frameDoc.createElement("style");
          styleEl.id = "gosme-site-css-vars";
          styleEl.textContent = customPropRules.join("\n");
          if (!existingVars) frameDoc.head.appendChild(styleEl);
        } else if (existingVars) {
          existingVars.remove();
        }
        const existingAtStyle = frameDoc.head.querySelector("#gosme-animated-text-style");
        if (!existingAtStyle) {
          const atStyle = frameDoc.createElement("style");
          atStyle.id = "gosme-animated-text-style";
          atStyle.textContent = ANIMATED_TEXT_STANDALONE_CSS;
          frameDoc.head.appendChild(atStyle);
        }
        if (Array.isArray(fontUrls) && fontUrls.length > 0) {
          for (const url of fontUrls) {
            if (!frameDoc.head.querySelector(`link[href="${url}"]`)) {
              const link = frameDoc.createElement("link");
              link.rel = "stylesheet";
              link.href = url;
              frameDoc.head.appendChild(link);
            }
          }
        }
        syncAnimatedTextInDocument(frameDoc);
      };

      injectHeadAssets();
      const timer = window.setTimeout(injectHeadAssets, 120);
      editor.on("canvas:frame:load", injectHeadAssets);
      return () => {
        window.clearTimeout(timer);
        editor.off("canvas:frame:load", injectHeadAssets);
      };
    }

    const fallbackHtml = `
      <section style="padding:72px 24px;background:#F9F9F8;text-align:center;font-family:system-ui,sans-serif;">
        <p style="font-family:monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#0F6B54;">GOSME VISUAL STUDIO</p>
        <h1 style="font-size:2.5rem;color:#051303;letter-spacing:-0.03em;margin:12px 0;">Mula menyunting laman anda</h1>
        <p style="color:#3F4740;max-width:520px;margin:0 auto 24px;">Seret mana-mana daripada 28 blok di panel kiri atau klik terus pada teks di sini untuk menyunting.</p>
      </section>
    `;
    editor.setComponents(ensureBadgeHtml(fallbackHtml, planTier, true));
  }, [initialHtml, initialCss, fontUrls, planTier]);

  return (
    <div className="gosme-gjs-root h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full" aria-label="Kanvas GOSME Visual Studio" />
    </div>
  );
}
