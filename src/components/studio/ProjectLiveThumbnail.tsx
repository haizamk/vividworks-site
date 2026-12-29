import { useEffect, useMemo, useRef, useState } from "react";
import { resolveTemplateById } from "../../data/templates.ts";
import {
  fetchSelfContainedPreviewHtml,
  type ProjectListItem,
} from "../../lib/projectApi.ts";

const PREVIEW_HTML_CACHE = new Map<string, string>();
const DESKTOP_WIDTH = 1280;
const DESKTOP_HEIGHT = 800;

export function ProjectLiveThumbnail({
  project,
  aspectClass = "aspect-[16/10]",
  className = "",
}: {
  project: ProjectListItem;
  aspectClass?: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.28);

  const fallbackSrc = useMemo(() => {
    const resolved = resolveTemplateById(project.selected_template_id);
    return resolved?.image || "/templates/minimal-clean-desktop.svg";
  }, [project.selected_template_id]);

  const generation = project.latest_generation;
  const generationId =
    generation?.has_sitespec === true && generation.generation_id
      ? generation.generation_id
      : null;
  const cacheKey = generationId
    ? `${generationId}:${generation?.has_grapes_draft ? "1" : "0"}`
    : null;

  const [previewHtml, setPreviewHtml] = useState<string | null>(() =>
    cacheKey ? (PREVIEW_HTML_CACHE.get(cacheKey) ?? null) : null,
  );
  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    if (!cacheKey || !generationId) {
      setPreviewHtml(null);
      setIframeLoaded(false);
      return;
    }

    const cached = PREVIEW_HTML_CACHE.get(cacheKey);
    if (cached) {
      setPreviewHtml(cached);
      return;
    }

    let cancelled = false;
    setIframeLoaded(false);
    void fetchSelfContainedPreviewHtml(generationId)
      .then((html) => {
        if (cancelled) return;
        PREVIEW_HTML_CACHE.set(cacheKey, html);
        setPreviewHtml(html);
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewHtml(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, generationId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / DESKTOP_WIDTH);
      }
    };

    updateScale();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const ro = new ResizeObserver(() => updateScale());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#F9F8F5] ${aspectClass} ${className}`}
    >
      <img
        src={fallbackSrc}
        alt={`Pratonton laman ${project.display_name}`}
        className={`h-full w-full object-cover object-top transition-opacity duration-200 ${
          previewHtml && iframeLoaded ? "opacity-0" : "opacity-100"
        }`}
      />
      {previewHtml ? (
        <iframe
          title={`Pratonton langsung ${project.display_name}`}
          sandbox=""
          srcDoc={previewHtml}
          tabIndex={-1}
          aria-hidden="true"
          onLoad={() => setIframeLoaded(true)}
          style={{
            width: `${DESKTOP_WIDTH}px`,
            height: `${DESKTOP_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          className={`pointer-events-none absolute top-0 left-0 border-0 bg-white transition-opacity duration-200 ${
            iframeLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : null}
    </div>
  );
}
