import { escapeHref, escapeHtml } from "../escape.js";
import { resolveContactRef } from "../contact/resolver.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection } from "../types.js";

export function renderSectionHtml(
  section: SiteSpecSection,
  page: SiteSpecPage,
  ctx: RenderContext,
): string {
  const id = escapeHtml(section.id);
  const heading = escapeHtml(section.heading);
  const description = section.description
    ? `<p>${escapeHtml(section.description)}</p>`
    : "";
  const items = renderItems(section, ctx);
  const image = renderImage(section, ctx);
  const cta = renderCta(section);
  const contact = renderContact(section, ctx);

  switch (section.type) {
    case "hero":
      return `<section class="section hero" id="${id}"><h1>${heading}</h1>${description}${image}${cta}</section>`;
    case "about":
      return `<section class="section section-about" id="${id}"><h2>${heading}</h2>${description}${image}</section>`;
    case "gallery":
      return `<section class="section section-gallery" id="${id}"><h2>${heading}</h2>${description}${image}${items}</section>`;
    case "contact":
      return `<section class="section section-contact" id="${id}"><h2>${heading}</h2>${description}${contact}${cta}</section>`;
    default:
      return `<section class="section section-${escapeHtml(section.type)}" id="${id}"><h2>${heading}</h2>${description}${image}${items}${cta}</section>`;
  }
}

function renderItems(section: SiteSpecSection, ctx: RenderContext): string {
  if (!section.items?.length) {
    return "";
  }
  const cards = section.items
    .map((item) => {
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      const img = src
        ? `<img class="section-img" src="${escapeHtml(src)}" alt="" loading="lazy" />`
        : item.image_ref
          ? `<p class="contact-missing" role="status">Imej "${escapeHtml(item.image_ref)}" tidak tersedia.</p>`
          : "";
      const desc = item.description ? `<p>${escapeHtml(item.description)}</p>` : "";
      return `<article class="card"><h3>${escapeHtml(item.heading)}</h3>${desc}${img}</article>`;
    })
    .join("");
  return `<div class="grid">${cards}</div>`;
}

function renderImage(section: SiteSpecSection, ctx: RenderContext): string {
  if (!section.image_ref) {
    return "";
  }
  const src = ctx.media[section.image_ref];
  if (!src) {
    return `<p class="contact-missing" role="status">Imej "${escapeHtml(section.image_ref)}" tidak tersedia.</p>`;
  }
  return `<img class="section-img" src="${escapeHtml(src)}" alt="" loading="lazy" />`;
}

function renderCta(section: SiteSpecSection): string {
  if (!section.cta) {
    return "";
  }
  const href = escapeHref(section.cta.href);
  const label = escapeHtml(section.cta.label);
  return `<div class="cta-row"><a class="btn" href="${href}">${label}</a></div>`;
}

function renderContact(section: SiteSpecSection, ctx: RenderContext): string {
  if (!section.contact_ref) {
    return "";
  }
  const resolved = resolveContactRef(section.contact_ref, ctx.project);
  if (resolved.status === "ok") {
    const href = escapeHtml(resolved.href);
    return `<p><a class="contact-link" href="${href}" rel="noopener noreferrer">${escapeHtml(resolved.label)}</a></p>`;
  }
  return `<p class="contact-missing" role="status">${escapeHtml(resolved.message)}</p>`;
}