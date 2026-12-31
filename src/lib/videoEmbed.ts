export type VideoProvider = "r2" | "youtube" | "tiktok" | "facebook" | "vimeo";

export type VideoAspectRatio = "16:9" | "9:16" | "1:1" | "4:3";

export type VideoPlayerOptions = {
  loop: boolean;
  autoplay: boolean;
  muted: boolean;
  controls: boolean;
  aspectRatio: VideoAspectRatio;
};

export type ParsedVideoSource = {
  provider: VideoProvider;
  providerLabel: string;
  publicUrl: string;
  embedUrl: string;
  videoId?: string;
  isDirectFile: boolean;
  suggestedAspectRatio: VideoAspectRatio;
};

const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "tiktok.com",
  "www.tiktok.com",
  "m.tiktok.com",
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "fb.watch",
  "vimeo.com",
  "player.vimeo.com",
  "assets.gosme.my",
]);

function extractUrlFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.toLowerCase().includes("<iframe")) {
    const match = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
    if (match?.[1]) {
      return match[1].replace(/&amp;/g, "&").trim();
    }
    return "";
  }
  return trimmed;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function parseVideoSource(rawInput: string): ParsedVideoSource | null {
  const candidate = extractUrlFromInput(rawInput);
  if (!candidate) return null;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(candidate);
  } catch {
    return null;
  }

  const scheme = parsedUrl.protocol.toLowerCase();
  const host = parsedUrl.hostname.toLowerCase();
  if (scheme !== "https:" || !ALLOWED_HOSTS.has(host)) {
    return null;
  }

  const pathname = parsedUrl.pathname;

  // YouTube (watch, youtu.be, shorts, embed, live)
  if (host.includes("youtube") || host === "youtu.be") {
    let videoId = "";
    const isShort = pathname.includes("/shorts/");
    if (host === "youtu.be") {
      videoId = pathname.replace(/^\/+/, "").split("/")[0] ?? "";
    } else if (parsedUrl.searchParams.get("v")) {
      videoId = parsedUrl.searchParams.get("v") ?? "";
    } else {
      const m = pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{6,20})/);
      videoId = m?.[1] ?? "";
    }
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) return null;

    return {
      provider: "youtube",
      providerLabel: "YouTube",
      publicUrl: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      videoId,
      isDirectFile: false,
      suggestedAspectRatio: isShort ? "9:16" : "16:9",
    };
  }

  // TikTok
  if (host.includes("tiktok.com")) {
    const m = pathname.match(/\/(?:video|embed(?:\/v2)?)\/(\d{8,25})/);
    const videoId = m?.[1];
    if (!videoId) return null;

    return {
      provider: "tiktok",
      providerLabel: "TikTok",
      publicUrl: candidate,
      embedUrl: `https://www.tiktok.com/embed/v2/${videoId}`,
      videoId,
      isDirectFile: false,
      suggestedAspectRatio: "9:16",
    };
  }

  // Facebook Video / Reel
  if (host.includes("facebook.com") || host === "fb.watch") {
    const isReel = pathname.includes("/reel/");
    if (host === "www.facebook.com" && pathname.startsWith("/plugins/video.php")) {
      const innerHref = parsedUrl.searchParams.get("href");
      if (innerHref) {
        return {
          provider: "facebook",
          providerLabel: "Facebook",
          publicUrl: innerHref,
          embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(innerHref)}&show_text=0`,
          isDirectFile: false,
          suggestedAspectRatio: innerHref.includes("/reel/") ? "9:16" : "16:9",
        };
      }
    }
    return {
      provider: "facebook",
      providerLabel: "Facebook",
      publicUrl: candidate,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(candidate)}&show_text=0`,
      isDirectFile: false,
      suggestedAspectRatio: isReel ? "9:16" : "16:9",
    };
  }

  // Vimeo
  if (host.includes("vimeo.com")) {
    const m = pathname.match(/\/(?:video\/)?(\d{5,15})/);
    const videoId = m?.[1];
    if (!videoId) return null;

    return {
      provider: "vimeo",
      providerLabel: "Vimeo",
      publicUrl: `https://vimeo.com/${videoId}`,
      embedUrl: `https://player.vimeo.com/video/${videoId}`,
      videoId,
      isDirectFile: false,
      suggestedAspectRatio: "16:9",
    };
  }

  // Cloudflare R2 direct MP4/WebM
  if (host === "assets.gosme.my" && /\.(mp4|webm)$/i.test(pathname)) {
    return {
      provider: "r2",
      providerLabel: "R2 Video",
      publicUrl: candidate,
      embedUrl: candidate,
      isDirectFile: true,
      suggestedAspectRatio: "16:9",
    };
  }

  return null;
}

export function buildVideoEmbedUrl(
  parsed: ParsedVideoSource,
  options: VideoPlayerOptions,
): string {
  if (parsed.isDirectFile) return parsed.publicUrl;

  if (parsed.provider === "youtube") {
    const url = new URL(parsed.embedUrl);
    url.searchParams.set("rel", "0");
    url.searchParams.set("controls", options.controls ? "1" : "0");
    if (options.autoplay) {
      url.searchParams.set("autoplay", "1");
      url.searchParams.set("mute", "1");
      url.searchParams.set("playsinline", "1");
    } else if (options.muted) {
      url.searchParams.set("mute", "1");
    }
    if (options.loop && parsed.videoId) {
      url.searchParams.set("loop", "1");
      url.searchParams.set("playlist", parsed.videoId);
    }
    return url.toString();
  }

  if (parsed.provider === "vimeo") {
    const url = new URL(parsed.embedUrl);
    url.searchParams.set("controls", options.controls ? "1" : "0");
    if (options.autoplay) {
      url.searchParams.set("autoplay", "1");
      url.searchParams.set("muted", "1");
      url.searchParams.set("playsinline", "1");
    } else if (options.muted) {
      url.searchParams.set("muted", "1");
    }
    if (options.loop) {
      url.searchParams.set("loop", "1");
    }
    return url.toString();
  }

  if (parsed.provider === "tiktok") {
    const url = new URL(parsed.embedUrl);
    url.searchParams.set("controls", options.controls ? "1" : "0");
    url.searchParams.set("loop", options.loop ? "1" : "0");
    if (options.autoplay) {
      url.searchParams.set("autoplay", "1");
    }
    return url.toString();
  }

  if (parsed.provider === "facebook") {
    const url = new URL(parsed.embedUrl);
    if (options.autoplay) {
      url.searchParams.set("autoplay", "true");
    }
    url.searchParams.set("show_text", "0");
    return url.toString();
  }

  return parsed.embedUrl;
}

function aspectRatioCssValue(ratio: VideoAspectRatio): string {
  switch (ratio) {
    case "9:16":
      return "9 / 16";
    case "1:1":
      return "1 / 1";
    case "4:3":
      return "4 / 3";
    default:
      return "16 / 9";
  }
}

export function buildResponsiveVideoHtml(
  parsed: ParsedVideoSource,
  options: VideoPlayerOptions,
  title = "Video GOSME",
): string {
  const aspectCss = aspectRatioCssValue(options.aspectRatio);
  const maxWidth = options.aspectRatio === "9:16" ? "max-width:420px;margin-left:auto;margin-right:auto;" : "";
  const safeTitle = escapeAttr(title.trim() || "Video GOSME");
  const containerStyle = `position:relative;width:100%;aspect-ratio:${aspectCss};overflow:hidden;border-radius:14px;background:#0f172a;${maxWidth}`;

  if (parsed.isDirectFile) {
    const attrs = [
      `src="${escapeAttr(parsed.publicUrl)}"`,
      `playsinline`,
      options.controls ? "controls" : "",
      options.loop ? "loop" : "",
      options.autoplay ? "autoplay" : "",
      options.muted || options.autoplay ? "muted" : "",
      `preload="metadata"`,
      `style="width:100%;height:100%;object-fit:cover;display:block;"`,
    ]
      .filter(Boolean)
      .join(" ");

    return `<div class="gosme-video-embed" data-gosme-video="true" data-provider="r2" style="${containerStyle}"><video ${attrs}></video></div>`;
  }

  const finalSrc = escapeAttr(buildVideoEmbedUrl(parsed, options));
  return `<div class="gosme-video-embed" data-gosme-video="true" data-provider="${escapeAttr(parsed.provider)}" style="${containerStyle}"><iframe src="${finalSrc}" title="${safeTitle}" style="position:absolute;inset:0;width:100%;height:100%;border:0;" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
}

export function formatMediaBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  return unitIdx === 0 ? `${Math.round(value)} ${units[unitIdx]}` : `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unitIdx]}`;
}
