import { useEffect, useRef } from "react";
import grapesjs from "grapesjs";
import "grapesjs/dist/css/grapes.min.css";
import "./gosme-grapes.css";

export type GrapesDeviceName = "Desktop" | "Tablet" | "Mobile";

export type GrapesEditorState = {
  canUndo: boolean;
  canRedo: boolean;
  selectedLabel: string | null;
  outlines: boolean;
  preview: boolean;
};

export type GrapesEditorExport = {
  getHtml: () => string;
  getCss: () => string;
  setDevice: (device: GrapesDeviceName) => void;
  undo: () => void;
  redo: () => void;
  toggleOutlines: () => void;
  togglePreview: () => void;
  insertImageUrl: (url: string, alt?: string) => void;
};

type GrapesSpikeCanvasProps = {
  initialHtml?: string;
  initialCss?: string;
  blocksContainer: HTMLDivElement | null;
  layersContainer: HTMLDivElement | null;
  selectorsContainer: HTMLDivElement | null;
  stylesContainer: HTMLDivElement | null;
  traitsContainer: HTMLDivElement | null;
  onEditorReady?: (editor: GrapesEditorExport) => void;
  onStateChange?: (state: GrapesEditorState) => void;
};

function iconSvg(path: string): string {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
}

function registerGosmeBlocks(editor: ReturnType<typeof grapesjs.init>) {
  const bm = editor.BlockManager;

  // --- Kategori 1: Asas ---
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

  bm.add("gosme-divider", {
    label: "Pembahagi",
    category: "Asas",
    media: iconSvg('<line x1="3" y1="12" x2="21" y2="12"/>'),
    content: `<hr style="border:none;border-top:1px solid #E4E4E0;margin:28px 0;" />`,
  });

  // --- Kategori 2: Susun Atur ---
  bm.add("gosme-hero", {
    label: "Hero Editorial",
    category: "Susun Atur",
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

  bm.add("gosme-2col", {
    label: "2 Kolum",
    category: "Susun Atur",
    media: iconSvg('<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/>'),
    content: `
      <section style="padding:48px 24px;max-width:1100px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px;">
        <div style="border:1px solid #E4E4E0;background:#FFFFFF;padding:24px;">
          <h3 style="font-size:18px;font-weight:600;color:#051303;margin:0 0 8px 0;">Kolum Pertama</h3>
          <p style="font-size:14px;line-height:1.6;color:#3F4740;margin:0;">Masukkan penerangan servis, produk atau kelebihan utama anda di sini.</p>
        </div>
        <div style="border:1px solid #E4E4E0;background:#FFFFFF;padding:24px;">
          <h3 style="font-size:18px;font-weight:600;color:#051303;margin:0 0 8px 0;">Kolum Kedua</h3>
          <p style="font-size:14px;line-height:1.6;color:#3F4740;margin:0;">Masukkan maklumat tambahan, waktu operasi atau kelebihan kedua anda.</p>
        </div>
      </section>
    `,
  });

  bm.add("gosme-3grid", {
    label: "Grid 3 Kad",
    category: "Susun Atur",
    media: iconSvg('<rect x="2" y="5" width="5" height="14" rx="1"/><rect x="9.5" y="5" width="5" height="14" rx="1"/><rect x="17" y="5" width="5" height="14" rx="1"/>'),
    content: `
      <section style="padding:48px 24px;max-width:1100px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;">
        <div style="border:1px solid #E4E4E0;background:#FFFFFF;padding:22px;">
          <p style="font-family:monospace;font-size:11px;color:#0F6B54;margin:0 0 8px 0;">01</p>
          <h3 style="font-size:16px;font-weight:600;color:#051303;margin:0 0 6px 0;">Servis Pertama</h3>
          <p style="font-size:14px;line-height:1.55;color:#3F4740;margin:0;">Penerangan ringkas tentang tawaran atau keistimewaan pertama.</p>
        </div>
        <div style="border:1px solid #E4E4E0;background:#FFFFFF;padding:22px;">
          <p style="font-family:monospace;font-size:11px;color:#0F6B54;margin:0 0 8px 0;">02</p>
          <h3 style="font-size:16px;font-weight:600;color:#051303;margin:0 0 6px 0;">Servis Kedua</h3>
          <p style="font-size:14px;line-height:1.55;color:#3F4740;margin:0;">Penerangan ringkas tentang tawaran atau keistimewaan kedua.</p>
        </div>
        <div style="border:1px solid #E4E4E0;background:#FFFFFF;padding:22px;">
          <p style="font-family:monospace;font-size:11px;color:#0F6B54;margin:0 0 8px 0;">03</p>
          <h3 style="font-size:16px;font-weight:600;color:#051303;margin:0 0 6px 0;">Servis Ketiga</h3>
          <p style="font-size:14px;line-height:1.55;color:#3F4740;margin:0;">Penerangan ringkas tentang tawaran atau keistimewaan ketiga.</p>
        </div>
      </section>
    `,
  });

  // --- Kategori 3: Bisnes Malaysia ---
  bm.add("gosme-whatsapp", {
    label: "Butang WhatsApp",
    category: "Bisnes Malaysia",
    media: iconSvg('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>'),
    content: `<a href="https://wa.me/60123456789?text=Hai%2C%20saya%20berminat%20untuk%20bertanya%20tentang%20servis%20anda" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;padding:12px 24px;border-radius:999px;background:#0F6B54;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">Hubungi via WhatsApp →</a>`,
  });

  bm.add("gosme-pricing-card", {
    label: "Kad Harga / Pakej",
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
    media: iconSvg('<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>'),
    content: `
      <blockquote style="max-width:460px;border:1px solid #E4E4E0;background:#FFFFFF;padding:24px;margin:0;">
        <p style="font-size:15px;line-height:1.65;color:#051303;margin:0 0 16px 0;">“Servis yang sangat pantas, kemas dan harga berpatutan. Memang saya syorkan kepada rakan-rakan.”</p>
        <footer style="font-size:13px;font-weight:600;color:#0F6B54;">— Puan Aisyah, Shah Alam</footer>
      </blockquote>
    `,
  });
}

export function GrapesSpikeCanvas({
  initialHtml,
  initialCss,
  blocksContainer,
  layersContainer,
  selectorsContainer,
  stylesContainer,
  traitsContainer,
  onEditorReady,
  onStateChange,
}: GrapesSpikeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<ReturnType<typeof grapesjs.init> | null>(null);
  const readyRef = useRef(onEditorReady);
  const stateChangeRef = useRef(onStateChange);
  readyRef.current = onEditorReady;
  stateChangeRef.current = onStateChange;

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
            buildProps: ["font-family", "font-size", "font-weight", "letter-spacing", "color", "line-height", "text-align"],
          },
          {
            name: "Ruang & Dimensi",
            open: false,
            buildProps: ["width", "max-width", "min-height", "margin", "padding"],
          },
          {
            name: "Latar Belakang",
            open: false,
            buildProps: ["background-color", "background"],
          },
          {
            name: "Sempadan & Sudut",
            open: false,
            buildProps: ["border-radius", "border"],
          },
          {
            name: "Susun Atur",
            open: false,
            buildProps: ["display", "flex-direction", "justify-content", "align-items", "gap"],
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
    editor.Commands.run("sw-visibility");

    let outlinesOn = true;
    let previewOn = false;

    const emitState = () => {
      const um = editor.UndoManager;
      const selected = editor.getSelected();
      stateChangeRef.current?.({
        canUndo: um.hasUndo(),
        canRedo: um.hasRedo(),
        selectedLabel: selected ? selected.getName() || selected.get("tagName") || "Elemen" : null,
        outlines: outlinesOn,
        preview: previewOn,
      });
    };

    editor.on("component:selected component:deselected change:changesCount update", emitState);
    emitState();

    editorRef.current = editor;
    readyRef.current?.({
      getHtml: () => editor.getHtml() ?? "",
      getCss: () => editor.getCss() ?? "",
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
        const selected = editor.getSelected();
        if (selected && selected.get("type") === "image") {
          selected.setAttributes({ src: url, alt });
          return;
        }
        const wrapper = editor.getWrapper();
        wrapper?.append(`<img src="${url}" alt="${alt}" style="max-width:100%;height:auto;display:block;margin:16px auto;" />`);
      },
    });

    return () => {
      editor.destroy();
      editorRef.current = null;
    };
  }, [blocksContainer, layersContainer, selectorsContainer, stylesContainer, traitsContainer]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (initialHtml?.trim()) {
      editor.setComponents(initialHtml);
      editor.setStyle(initialCss?.trim() ?? "");
      return;
    }

    editor.setComponents(`
      <section style="padding:72px 24px;background:#F9F9F8;text-align:center;font-family:system-ui,sans-serif;">
        <p style="font-family:monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#0F6B54;">GOSME VISUAL STUDIO</p>
        <h1 style="font-size:2.5rem;color:#051303;letter-spacing:-0.03em;margin:12px 0;">Mula menyunting laman anda</h1>
        <p style="color:#3F4740;max-width:520px;margin:0 auto 24px;">Seret mana-mana blok daripada panel kiri atau klik teks di sini untuk terus menyunting.</p>
      </section>
    `);
  }, [initialHtml, initialCss]);

  return (
    <div className="gosme-gjs-root h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full" aria-label="Kanvas GOSME Visual Studio" />
    </div>
  );
}
