import type { ContactRef, ProjectContactProfile } from "../types.js";

export type ResolvedContact =
  | { status: "ok"; kind: ContactRef; label: string; href: string }
  | { status: "missing"; kind: ContactRef; label: string; message: string };

const FALLBACK_MS: Record<ContactRef, string> = {
  primary_whatsapp: "WhatsApp belum dikonfigurasi untuk projek ini.",
  primary_email: "E-mel hubungan belum dikonfigurasi untuk projek ini.",
  primary_phone: "Nombor telefon belum dikonfigurasi untuk projek ini.",
};

const LABEL_MS: Record<ContactRef, string> = {
  primary_whatsapp: "WhatsApp",
  primary_email: "E-mel",
  primary_phone: "Telefon",
};

/**
 * Maps `contact_ref` → project profile fields.
 * VERIFIED GAP (main @ 713494f): `projects` table has no contact columns yet;
 * Laravel must supply this profile object when integrated.
 */
export function resolveContactRef(
  ref: ContactRef,
  project: ProjectContactProfile,
): ResolvedContact {
  switch (ref) {
    case "primary_whatsapp": {
      const raw = project.primary_whatsapp?.trim();
      if (!raw) {
        return missing(ref);
      }
      const digits = raw.replace(/\D/g, "");
      if (digits.length < 8) {
        return missing(ref);
      }
      return {
        status: "ok",
        kind: ref,
        label: LABEL_MS[ref],
        href: `https://wa.me/${digits}`,
      };
    }
    case "primary_email": {
      const email = project.primary_email?.trim();
      if (!email || !email.includes("@")) {
        return missing(ref);
      }
      return {
        status: "ok",
        kind: ref,
        label: LABEL_MS[ref],
        href: `mailto:${encodeURIComponent(email)}`,
      };
    }
    case "primary_phone": {
      const phone = project.primary_phone?.trim();
      if (!phone) {
        return missing(ref);
      }
      const tel = phone.replace(/[^\d+]/g, "");
      if (tel.length < 8) {
        return missing(ref);
      }
      return {
        status: "ok",
        kind: ref,
        label: LABEL_MS[ref],
        href: `tel:${tel}`,
      };
    }
    default: {
      const _exhaustive: never = ref;
      return _exhaustive;
    }
  }
}

function missing(kind: ContactRef): ResolvedContact {
  return {
    status: "missing",
    kind,
    label: LABEL_MS[kind],
    message: FALLBACK_MS[kind],
  };
}

export function businessDisplayName(project: ProjectContactProfile): string {
  const name = project.business_name?.trim() || project.display_name.trim();
  return name || project.project_id;
}