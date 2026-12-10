import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixtures = join(packageDir, "fixtures");

export function loadFixture(rel) {
  return JSON.parse(readFileSync(join(fixtures, rel), "utf8"));
}

export function minimalSiteSpec(templateId) {
  return {
    schema_version: "1.1",
    site: { name: "Contoh", language: "ms", category: "demo" },
    design: {
      recommended_template_id: templateId,
      selected_template_id: templateId,
      selection_source: "ai",
      theme_source: "ai",
      theme: { primary_color: "#334155", font_token: "sans-modern" },
    },
    pages: [
      {
        title: "Utama",
        slug: "home",
        sections: [{ id: "hero-1", type: "hero", heading: "Helo" }],
      },
    ],
  };
}

export const defaultProject = {
  project_id: "vw_test",
  display_name: "Contoh",
  primary_email: "a@contoh.demo.invalid",
};