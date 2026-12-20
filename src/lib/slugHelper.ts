// Helper untuk penjanaan dan pengesahan slug subdomain GOSME
export const RESERVED_SUBDOMAINS = new Set([
  "app",
  "api",
  "admin",
  "studio",
  "auth",
  "login",
  "register",
  "billing",
  "dashboard",
  "staging",
  "preview",
  "sites",
  "sites-staging",
  "mail",
  "panel",
  "cdn",
  "static",
  "health",
  "webhook",
  "webhooks",
  "callback",
  "coolify",
  "n8n",
  "gosme",
  "www",
]);

/**
 * Jana cadangan slug daripada nama perniagaan.
 * Contoh: "Restoran Selera Warisan & Katering" -> "restoran-selera-warisan-katering"
 */
export function generateSuggestedSlug(name: string): string {
  if (!name || typeof name !== "string") return "";
  let slug = name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // buang aksara khas
    .replace(/[\s_-]+/g, "-") // ganti ruang/garis bawah dengan sempang
    .replace(/^-+|-+$/g, ""); // buang sempang di awal/akhir

  if (slug.length > 40) {
    slug = slug.slice(0, 40).replace(/-+$/, "");
  }

  return slug;
}

/**
 * Semak kesahan slug mengikut piawaian DNS RFC & Laravel.
 */
export function validateSlug(slug: string): { valid: boolean; error?: string } {
  const clean = slug.trim().toLowerCase();
  if (!clean) {
    return { valid: false, error: "Subdomain tidak boleh kosong." };
  }
  if (clean.length < 3) {
    return { valid: false, error: "Subdomain sekurang-kurangnya 3 aksara." };
  }
  if (clean.length > 63) {
    return { valid: false, error: "Subdomain maksimum 63 aksara." };
  }
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(clean)) {
    return {
      valid: false,
      error: "Hanya huruf kecil (a-z), nombor (0-9) dan tanda sempang (-) dibenarkan. Tidak boleh bermula/berakhir dengan sempang.",
    };
  }
  if (RESERVED_SUBDOMAINS.has(clean)) {
    return { valid: false, error: `Subdomain '${clean}' dikhaskan untuk kegunaan sistem.` };
  }
  return { valid: true };
}
