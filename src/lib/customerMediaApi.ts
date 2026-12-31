import { authRequestHeaders, clearAuthSession, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export type MediaTypeKind = "image" | "video" | "video_link";
export type MediaSourceKind = "upload" | "ai_generated" | "external_link";

export type CustomerUploadedMedia = {
  id: string;
  origin?: "upload" | "ai_generated";
  media_type?: MediaTypeKind;
  source?: MediaSourceKind;
  folder?: string;
  video_provider?: "r2" | "youtube" | "tiktok" | "facebook" | "vimeo" | null;
  embed_url?: string | null;
  project_id?: string | null;
  r2_key: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  label: string;
  created_at: string | null;
};

export type MediaCollectionSummary = {
  total_count: number;
  image_count: number;
  video_count: number;
  ai_count: number;
  link_count: number;
  used_bytes: number;
  quota_bytes: number | null;
  plan_code: string;
  video_upload_allowed: boolean;
  max_image_bytes: number;
  max_video_bytes: number;
};

export type MediaCollectionResponse = {
  data: CustomerUploadedMedia[];
  folders: string[];
  summary: MediaCollectionSummary;
};

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);
const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_BYTES = 25 * 1024 * 1024;
const DIRECT_UPLOAD_THRESHOLD_BYTES = 750 * 1024;
const TARGET_COMPRESSED_BYTES = 850 * 1024;
const MAX_DIMENSION_PX = 1600;

function requireBase(): string {
  const base = laravelIdentityApiBase().replace(/\/$/, "");
  if (!base) {
    throw new IdentityApiError("API pelayan belum dikonfigurasi.", {}, 0);
  }
  return base;
}

function requireToken(): void {
  if (!getBearerToken()) {
    throw new IdentityApiError("Sesi log masuk telah tamat.", {}, 401);
  }
}

async function parseJsonOrThrow(response: Response): Promise<Record<string, unknown>> {
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (response.status === 401) {
    clearAuthSession();
    throw new IdentityApiError(
      String(body.message ?? "Sesi log masuk tidak sah. Sila log masuk semula."),
      {},
      401,
    );
  }
  if (!response.ok) {
    const errors = (body.errors ?? {}) as Record<string, string[]>;
    const firstFieldMsg = Object.values(errors).flat()[0];
    throw new IdentityApiError(
      String(firstFieldMsg ?? body.message ?? `Permintaan gagal (${response.status}).`),
      {},
      response.status,
    );
  }
  return body;
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Fail gambar tidak dapat diproses."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

/**
 * Resizes and compresses customer photos in the browser so uploads stay fast and comfortably
 * under proxy body limits (target <= 850 KB, max 1600px on the longest edge).
 */
export async function compressImageForUpload(file: File): Promise<File> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Hanya fail gambar JPG, PNG, atau WebP dibenarkan.");
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error("Saiz fail gambar melebihi had 15 MB.");
  }
  if (typeof document === "undefined" || file.size <= DIRECT_UPLOAD_THRESHOLD_BYTES) {
    return file;
  }

  const img = await loadHtmlImage(file);
  const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const targetWidth = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
  const targetHeight = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return file;
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const baseName = file.name.replace(/\.[^.]+$/, "") || "gambar";
  const formats: Array<{ mime: string; ext: string }> = [
    { mime: "image/webp", ext: "webp" },
    { mime: "image/jpeg", ext: "jpg" },
  ];
  const qualities = [0.85, 0.72, 0.6];

  let bestBlob: Blob | null = null;
  let bestExt = "webp";
  let bestMime = "image/webp";

  for (const fmt of formats) {
    for (const q of qualities) {
      const blob = await canvasToBlob(canvas, fmt.mime, q);
      if (!blob) continue;
      if (!bestBlob || blob.size < bestBlob.size) {
        bestBlob = blob;
        bestExt = fmt.ext;
        bestMime = blob.type || fmt.mime;
      }
      if (blob.size <= TARGET_COMPRESSED_BYTES) {
        return new File([blob], `${baseName}.${fmt.ext}`, { type: blob.type || fmt.mime });
      }
    }
  }

  if (bestBlob && bestBlob.size < file.size) {
    return new File([bestBlob], `${baseName}.${bestExt}`, { type: bestMime });
  }
  return file;
}

const DEFAULT_SUMMARY: MediaCollectionSummary = {
  total_count: 0,
  image_count: 0,
  video_count: 0,
  ai_count: 0,
  link_count: 0,
  used_bytes: 0,
  quota_bytes: 500 * 1024 * 1024,
  plan_code: "free",
  video_upload_allowed: false,
  max_image_bytes: 5 * 1024 * 1024,
  max_video_bytes: MAX_VIDEO_UPLOAD_BYTES,
};

export async function fetchMediaCollection(params?: {
  type?: "all" | "image" | "video" | "ai" | "link";
  folder?: string;
  search?: string;
  limit?: number;
}): Promise<MediaCollectionResponse> {
  const base = requireBase();
  requireToken();
  const qs = new URLSearchParams();
  if (params?.type && params.type !== "all") qs.set("type", params.type);
  if (params?.folder && params.folder !== "Semua") qs.set("folder", params.folder);
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  if (params?.limit) qs.set("limit", String(params.limit));

  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const response = await fetch(`${base}/api/media/uploads${suffix}`, {
    method: "GET",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const body = await parseJsonOrThrow(response);

  return {
    data: Array.isArray(body.data) ? (body.data as CustomerUploadedMedia[]) : [],
    folders: Array.isArray(body.folders)
      ? (body.folders as string[])
      : ["Umum", "Logo", "Hero", "Produk", "Video"],
    summary: (body.summary as MediaCollectionSummary | undefined) ?? DEFAULT_SUMMARY,
  };
}

export async function fetchCustomerUploads(): Promise<CustomerUploadedMedia[]> {
  const collection = await fetchMediaCollection();
  return collection.data;
}

export async function uploadCustomerMedia(
  file: File,
  projectId?: string | null,
  altText?: string,
  folder?: string,
): Promise<CustomerUploadedMedia> {
  const base = requireBase();
  requireToken();

  let payloadFile: File;
  if (ALLOWED_VIDEO_TYPES.has(file.type)) {
    if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
      throw new Error("Saiz video tidak boleh melebihi 25 MB.");
    }
    payloadFile = file;
  } else if (ALLOWED_IMAGE_TYPES.has(file.type)) {
    payloadFile = await compressImageForUpload(file);
  } else {
    throw new Error("Hanya gambar (JPG, PNG, WebP) atau video (MP4, WebM) dibenarkan.");
  }

  const form = new FormData();
  form.append("file", payloadFile);
  if (projectId && projectId.trim()) {
    form.append("project_id", projectId.trim());
  }
  if (altText && altText.trim()) {
    form.append("alt_text", altText.trim());
  }
  if (folder && folder.trim()) {
    form.append("folder", folder.trim());
  }

  const response = await fetch(`${base}/api/media/upload`, {
    method: "POST",
    headers: authRequestHeaders({ Accept: "application/json" }),
    body: form,
  });
  const body = await parseJsonOrThrow(response);
  return body.data as CustomerUploadedMedia;
}

export async function saveMediaVideoLink(payload: {
  url: string;
  label?: string;
  folder?: string;
  project_id?: string | null;
}): Promise<CustomerUploadedMedia> {
  const base = requireBase();
  requireToken();
  const response = await fetch(`${base}/api/media/video-links`, {
    method: "POST",
    headers: authRequestHeaders({
      "Content-Type": "application/json",
      Accept: "application/json",
    }),
    body: JSON.stringify(payload),
  });
  const body = await parseJsonOrThrow(response);
  return body.data as CustomerUploadedMedia;
}

export async function updateMediaItem(
  id: string,
  patch: { label?: string; folder?: string },
): Promise<CustomerUploadedMedia> {
  const base = requireBase();
  requireToken();
  const response = await fetch(`${base}/api/media/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: authRequestHeaders({
      "Content-Type": "application/json",
      Accept: "application/json",
    }),
    body: JSON.stringify(patch),
  });
  const body = await parseJsonOrThrow(response);
  return body.data as CustomerUploadedMedia;
}

export async function deleteMediaItem(
  id: string,
  origin: "upload" | "ai_generated" = "upload",
): Promise<void> {
  const base = requireBase();
  requireToken();
  const qs = origin === "ai_generated" ? "?origin=ai_generated" : "";
  const response = await fetch(`${base}/api/media/${encodeURIComponent(id)}${qs}`, {
    method: "DELETE",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  await parseJsonOrThrow(response);
}
