import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { assertSiteSpecV11, renderSiteToDirectory } from "../dist/index.js";

const TARGET_TEMPLATES = [
  "apex-consulting",
  "belle-studio",
  "clarity-partners",
  "modest-muse",
  "urban-mart",
  "urban-bistro",
  "rasa-artisan",
  "daily-essentials",
];

function makeSpec(templateId) {
  return assertSiteSpecV11({
    schema_version: "1.1",
    site: { name: "Kedai Ujian", language: "ms", category: "services" },
    design: {
      selected_template_id: templateId,
      theme: { primary_color: "#0F6B54", font_token: "sans" },
    },
    pages: [
      {
        slug: "home",
        title: "Utama",
        sections: [
          {
            id: "sec_hero",
            type: "hero",
            heading: "Tajuk Utama",
            description: "Penerangan ringkas perniagaan.",
            cta: { label: "Tempah via WhatsApp", href: "#sec_contact" },
          },
          {
            id: "sec_contact",
            type: "contact",
            heading: "Hubungi Kami",
            description: "Sila hubungi kami untuk pertanyaan lanjut.",
          },
        ],
      },
    ],
  });
}

function renderIndex(templateId, projectOverrides = {}) {
  const outDir = mkdtempSync(join(tmpdir(), "gosme-cta-test-"));
  try {
    renderSiteToDirectory(
      makeSpec(templateId),
      {
        project: {
          project_id: "proj_cta_test",
          business_name: "Kedai Ujian",
          ...projectOverrides,
        },
        media: {},
      },
      outDir,
    );
    return readFileSync(join(outDir, "pages", "index.html"), "utf8");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

test("all 8 CTA-audited templates preserve #contact instead of downgrading to # when no WhatsApp is set", () => {
  for (const templateId of TARGET_TEMPLATES) {
    const html = renderIndex(templateId, {});
    assert.doesNotMatch(
      html,
      /href="#"/,
      `${templateId} must not downgrade CTA href to "#".`,
    );
  }
});

test("all 8 CTA-audited templates render wa.me with target=_blank rel=noopener noreferrer when WhatsApp is set", () => {
  for (const templateId of TARGET_TEMPLATES) {
    const html = renderIndex(templateId, { primary_whatsapp: "+60123456789" });
    assert.match(
      html,
      /href="https:\/\/wa\.me\/60123456789[^"]*"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
      `${templateId} must render external WhatsApp link with target=_blank and rel=noopener noreferrer.`,
    );
  }
});
