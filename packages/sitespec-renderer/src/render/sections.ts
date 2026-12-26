import { escapeHref, escapeHtml } from "../escape.js";
import { resolveContactRef } from "../contact/resolver.js";
import type { TemplateConfig } from "../templates/config.js";
import type { RenderContext, SiteSpecPage, SiteSpecSection } from "../types.js";

export function renderSectionHtml(
  section: SiteSpecSection,
  page: SiteSpecPage,
  ctx: RenderContext,
  template?: TemplateConfig,
): string {
  const isArchetypeLayout = template !== undefined && template.archetype !== "legacy";
  const id = escapeHtml(section.id);
  const heading = escapeHtml(section.heading);
  const description = section.description
    ? `<p>${escapeHtml(section.description)}</p>`
    : "";
  const items = renderItems(section, ctx, isArchetypeLayout);
  const image = renderImage(section, ctx, isArchetypeLayout);
  const cta = renderCta(section);
  const contact = renderContact(section, ctx);

  if (isArchetypeLayout) {
    switch (section.type) {
      case "hero":
        return `<section class="section hero" id="${id}"><div class="arch-hero-inner"><div class="arch-hero-copy"><h1>${heading}</h1>${description}${cta}</div>${image ? `<div class="arch-hero-media">${image}</div>` : ""}</div></section>`;
      case "about":
        return `<section class="section section-about" id="${id}"><div class="arch-section-header"><h2>${heading}</h2>${description}</div>${image}${cta}</section>`;
      case "gallery":
        return `<section class="section section-gallery" id="${id}"><div class="arch-section-header"><h2>${heading}</h2>${description}</div>${image}${items}</section>`;
      case "contact":
        return `<section class="section section-contact" id="${id}"><div class="arch-section-header"><h2>${heading}</h2>${description}</div>${contact}${cta}</section>`;
      default:
        return `<section class="section section-${escapeHtml(section.type)}" id="${id}"><div class="arch-section-header"><h2>${heading}</h2>${description}</div>${image}${items}${cta}</section>`;
    }
  }

  // Exact legacy DOM preserved for all 20 existing templates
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

function renderItems(section: SiteSpecSection, ctx: RenderContext, isArchetypeLayout: boolean): string {
  if (!section.items?.length) {
    return "";
  }
  const cards = section.items
    .map((item) => {
      const src = item.image_ref ? ctx.media[item.image_ref] : undefined;
      const img = src
        ? `<img class="section-img" src="${escapeHtml(src)}" alt="${escapeHtml(item.heading)}" loading="lazy" />`
        : item.image_ref
          ? isArchetypeLayout
            ? `<div class="arch-img-fallback" role="img" aria-label="${escapeHtml(item.heading)}">Ruang imej: ${escapeHtml(item.heading)}</div>`
            : `<p class="contact-missing" role="status">Imej "${escapeHtml(item.image_ref)}" tidak tersedia.</p>`
          : "";
      const desc = item.description ? `<p>${escapeHtml(item.description)}</p>` : "";
      if (isArchetypeLayout) {
        return `<article class="card arch-card">${img ? `<div class="arch-card-media">${img}</div>` : ""}<div class="arch-card-body"><h3>${escapeHtml(item.heading)}</h3>${desc}</div></article>`;
      }
      return `<article class="card"><h3>${escapeHtml(item.heading)}</h3>${desc}${img}</article>`;
    })
    .join("");
  return `<div class="grid">${cards}</div>`;
}

function renderImage(section: SiteSpecSection, ctx: RenderContext, isArchetypeLayout: boolean): string {
  if (!section.image_ref) {
    return "";
  }
  const src = ctx.media[section.image_ref];
  if (!src) {
    return isArchetypeLayout
      ? `<div class="arch-img-fallback" role="img" aria-label="${escapeHtml(section.heading)}">Ruang imej: ${escapeHtml(section.heading)}</div>`
      : `<p class="contact-missing" role="status">Imej "${escapeHtml(section.image_ref)}" tidak tersedia.</p>`;
  }
  return `<img class="section-img" src="${escapeHtml(src)}" alt="${escapeHtml(section.heading)}" loading="lazy" />`;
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