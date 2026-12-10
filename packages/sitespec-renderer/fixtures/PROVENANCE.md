# Golden fixture provenance

## `sitespec/stg-e2e-1-sanitized.json`

| Field | Value |
|-------|--------|
| Source generation ID | `f922e38f-4502-4ed2-80c3-6a0bb9e89161` |
| Original schema | `1.1` |
| Sanitisation | Replaced staging marker business name `STG E2E Identity Shop` → `Kedai Runcit Contoh` (all occurrences). No phone numbers or credentials were present in SiteSpec JSON. Testimonial names retained as fictional Malay personas. |
| Structural validation | PASS (`SiteSpecStructuralValidator`, Laravel) |
| Semantic validation | PASS (`page_count=1`, `ActiveTemplateCatalogue` templates, `media_allowlist=[]`) |
| Template | `modern-commerce` |

## `sitespec/golden-minimal-clean.json`

| Field | Value |
|-------|--------|
| Source | Author-approved synthetic fixture for renderer regression (not AI-generated). |
| Language | `ms` |
| Template | `minimal-clean` |
| Contact exercise | `primary_email` with complete profile |

## `sitespec/golden-food-restaurant-two-page.json`

| Field | Value |
|-------|--------|
| Source | Author-approved synthetic fixture (two-page plan: `home`, `contact`). |
| Language | `ms` |
| Template | `food-restaurant` |
| Contact exercise | `primary_whatsapp` with **partial** profile (missing WhatsApp) |