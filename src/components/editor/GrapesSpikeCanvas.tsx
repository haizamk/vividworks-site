import { useEffect, useRef } from "react";
import grapesjs from "grapesjs";
import "grapesjs/dist/css/grapes.min.css";

export type GrapesEditorExport = {
  getHtml: () => string;
  getCss: () => string;
};

type GrapesSpikeCanvasProps = {
  initialHtml?: string;
  initialCss?: string;
  onEditorReady?: (editor: GrapesEditorExport) => void;
};

export function GrapesSpikeCanvas({ initialHtml, initialCss, onEditorReady }: GrapesSpikeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<ReturnType<typeof grapesjs.init> | null>(null);
  const readyRef = useRef(onEditorReady);
  readyRef.current = onEditorReady;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || editorRef.current) return;

    const editor = grapesjs.init({
      container: mount,
      height: "640px",
      width: "auto",
      storageManager: false,
      noticeOnUnload: false,
      deviceManager: {
        devices: [
          { name: "Desktop", width: "" },
          { name: "Tablet", width: "768px", widthMedia: "992px" },
          { name: "Mobile", width: "375px", widthMedia: "480px" },
        ],
      },
    });
    editorRef.current = editor;
    readyRef.current?.({
      getHtml: () => editor.getHtml() ?? "",
      getCss: () => editor.getCss() ?? "",
    });

    return () => {
      editor.destroy();
      editorRef.current = null;
    };
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (initialHtml?.trim()) {
      editor.setComponents(initialHtml);
      editor.setStyle(initialCss?.trim() ?? "");
      return;
    }

    editor.setComponents(`
        <section style="padding: 2rem; font-family: system-ui, sans-serif;">
          <h1 style="font-size: 2rem; margin-bottom: 0.5rem;">Spike GrapesJS</h1>
          <p>Kanvas spike GOSME — tiada simpanan ke API. Lihat GOSME-GRAPESJS-SPIKE-INSTALL-GUIDE.</p>
        </section>
      `);
  }, [initialHtml, initialCss]);

  return (
    <div className="overflow-hidden rounded-2xl border border-fp-line bg-white">
      <div ref={mountRef} aria-label="Kanvas spike GrapesJS" />
    </div>
  );
}