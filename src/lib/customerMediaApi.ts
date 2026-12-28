import { authRequestHeaders, clearAuthSession, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export type CustomerUploadedMedia = {
  id: string;
  r2_key: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  label: string;
  created_at: string | null;
};

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_RAW_BYTES = 15 * 1024 * 1024;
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
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Hanya fail gambar JPG, PNG, atau WebP dibenarkan.");
  }
  if (file.size > MAX_RAW_BYTES) {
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

export async function fetchCustomerUploads(): Promise<CustomerUploadedMedia[]> {
  const base = requireBase();
  requireToken();
  const response = await fetch(`${base}/api/media/uploads`, {
    method: "GET",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const body = await parseJsonOrThrow(response);
  return Array.isArray(body.data) ? (body.data as CustomerUploadedMedia[]) : [];
}

export async function uploadCustomerMedia(
  file: File,
  projectId?: string | null,
  altText?: string,
): Promise<CustomerUploadedMedia> {
  const base = requireBase();
  requireToken();
  const optimized = await compressImageForUpload(file);

  const form = new FormData();
  form.append("file", optimized);
  if (projectId && projectId.trim()) {
    form.append("project_id", projectId.trim());
  }
  if (altText && altText.trim()) {
    form.append("alt_text", altText.trim());
  }

  const response = await fetch(`${base}/api/media/upload`, {
    method: "POST",
    headers: authRequestHeaders({ Accept: "application/json" }),
    body: form,
  });
  const body = await parseJsonOrThrow(response);
  return body.data as CustomerUploadedMedia;
}
