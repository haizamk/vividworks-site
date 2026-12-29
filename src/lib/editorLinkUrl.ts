export type SanitizedEditorHref = {
  valid: boolean;
  href: string;
  isExternal: boolean;
  error?: string;
};

const DANGEROUS_SCHEME_RE = /^(?:javascript|data|vbscript|file):/i;
const EXTERNAL_SCHEME_RE = /^https?:\/\//i;
const CONTACT_SCHEME_RE = /^(?:mailto:|tel:)/i;
const RELATIVE_OR_ANCHOR_RE = /^(?:#|\/|[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$)/i;
const BARE_DOMAIN_RE = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#].*)?$/i;

export function sanitizeEditorHref(raw: string): SanitizedEditorHref {
  const trimmed = raw.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!trimmed) {
    return { valid: true, href: "", isExternal: false };
  }

  if (DANGEROUS_SCHEME_RE.test(trimmed)) {
    return {
      valid: false,
      href: "",
      isExternal: false,
      error: "URL tidak sah. Gunakan https://, mailto:, tel:, atau #bahagian.",
    };
  }

  if (EXTERNAL_SCHEME_RE.test(trimmed)) {
    return { valid: true, href: trimmed, isExternal: true };
  }

  if (CONTACT_SCHEME_RE.test(trimmed)) {
    return { valid: true, href: trimmed, isExternal: false };
  }

  if (RELATIVE_OR_ANCHOR_RE.test(trimmed)) {
    return { valid: true, href: trimmed, isExternal: false };
  }

  if (BARE_DOMAIN_RE.test(trimmed) && !/\.html(?:#|$)/i.test(trimmed)) {
    return { valid: true, href: `https://${trimmed}`, isExternal: true };
  }

  return {
    valid: false,
    href: "",
    isExternal: false,
    error:
      "Format URL tidak sah. Contoh: https://wa.me/60123456789, https://laman.com, tel:+60123456789 atau #contact.",
  };
}
