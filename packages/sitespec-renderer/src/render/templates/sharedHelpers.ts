/**
 * Pure utility helpers shared across GOSME catalog template renderers.
 * Contains NO layout, NO section markup, and NO CSS — each template keeps its
 * own dedicated layout architecture, DOM structure, and unique CSS prefix.
 */
import { businessDisplayName, resolveContactRef } from "../../contact/resolver.js";
import { escapeHtml } from "../../escape.js";
import type {
  RenderContext,
  SiteSpecItem,
  SiteSpecPage,
  SiteSpecV11,
} from "../../types.js";

export function escapeExternalHref(raw: string): string {
  const trimmed = raw.trim();
  return /^(https?:\/\/|mailto:|tel:)/i.test(trimmed) ? escapeHtml(trimmed) : "#";
}

export function escapeLinkHref(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("/") ||
    /^[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$/i.test(trimmed)
  ) {
    return escapeHtml(trimmed);
  }
  return escapeExternalHref(trimmed);
}

export function parsePriceMeta(item: SiteSpecItem): {
  title: string;
  subtitle: string;
  price: string | null;
} {
  const rawHeading = item.heading.trim();
  const rawDesc = (item.description ?? "").trim();
  const pipeMatch = rawHeading.match(/^(.+?)\s*\|\s*(RM\s*[\d,]+(?:\.\d{2})?)$/i);
  if (pipeMatch) {
    return {
      title: pipeMatch[1]!.trim(),
      subtitle: rawDesc,
      price: pipeMatch[2]!.replace(/\s+/g, "").toUpperCase(),
    };
  }
  const descPipe = rawDesc.match(/^(RM\s*[\d,]+(?:\.\d{2})?)\s*\|\s*(.+)$/i);
  if (descPipe) {
    return {
      title: rawHeading,
      subtitle: descPipe[2]!.trim(),
      price: descPipe[1]!.replace(/\s+/g, "").toUpperCase(),
    };
  }
  return { title: rawHeading, subtitle: rawDesc, price: null };
}

export function renderImgOrFallback(
  src: string | undefined,
  alt: string,
  className: string,
  fallbackClass: string,
): string {
  if (src) {
    return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" />`;
  }
  return `<div class="${fallbackClass} ${className}" role="img" aria-label="${escapeHtml(alt)}"><span>${escapeHtml(alt)}</span></div>`;
}

export function buildStandardNav(
  page: SiteSpecPage,
  spec: SiteSpecV11,
  labels: { home?: string; about?: string; contact?: string; items?: string; services?: string } = {},
): Array<{ label: string; href: string; current?: boolean }> {
  const items: Array<{ label: string; href: string; current?: boolean }> = [];
  const lHome = labels.home ?? "Utama";
  const lAbout = labels.about ?? "Tentang";
  const lContact = labels.contact ?? "Hubungi";
  const lItems = labels.items ?? "Pilihan";
  const lServices = labels.services ?? "Servis";

  if (spec.pages.length > 1) {
    items.push({
      label: lHome,
      href: page.slug === "home" ? "#hero" : "index.html",
      current: page.slug === "home",
    });
    if (spec.pages.some((p) => p.slug === "about")) {
      items.push({
        label: lAbout,
        href: page.slug === "about" ? "#about" : "about.html",
        current: page.slug === "about",
      });
    }
    if (spec.pages.some((p) => p.slug === "contact")) {
      items.push({
        label: lContact,
        href: page.slug === "contact" ? "#contact" : "contact.html",
        current: page.slug === "contact",
      });
    }
    return items;
  }

  const sections = page.sections;
  if (sections.some((s) => s.type === "hero")) items.push({ label: lHome, href: "#hero", current: true });
  if (sections.some((s) => s.type === "products")) items.push({ label: lItems, href: "#produk" });
  if (sections.some((s) => s.type === "services")) items.push({ label: lServices, href: "#servis" });
  if (sections.some((s) => s.type === "about")) items.push({ label: lAbout, href: "#about" });
  if (sections.some((s) => s.type === "contact")) items.push({ label: lContact, href: "#contact" });
  return items;
}

export function resolvePrimaryCta(ctx: RenderContext, fallbackLabel = "Hubungi"): {
  href: string;
  label: string;
  hasContact: boolean;
} {
  const wa = resolveContactRef("primary_whatsapp", ctx.project);
  if (wa.status === "ok") return { href: wa.href, label: "WhatsApp", hasContact: true };
  const phone = resolveContactRef("primary_phone", ctx.project);
  if (phone.status === "ok") return { href: phone.href, label: "Telefon", hasContact: true };
  const email = resolveContactRef("primary_email", ctx.project);
  if (email.status === "ok") return { href: email.href, label: "Emel", hasContact: true };
  return { href: "#contact", label: fallbackLabel, hasContact: false };
}

export function safeHex(input: string | undefined, fallback: string): string {
  return input && /^#[0-9a-f]{6}$/i.test(input) ? input : fallback;
}

export function brandName(ctx: RenderContext): string {
  return businessDisplayName(ctx.project);
}

export const ICON_MENU_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
export const ICON_ARROW_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
