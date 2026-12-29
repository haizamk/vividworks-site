export type EditorFontOption = {
  id: string;
  label: string;
  googleFamily?: string;
};

export const EDITOR_FONT_OPTIONS: readonly EditorFontOption[] = [
  { id: "", label: "Lalai Templat" },
  {
    id: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
    label: "Plus Jakarta Sans (Moden)",
    googleFamily: "Plus Jakarta Sans",
  },
  {
    id: "'Inter', ui-sans-serif, system-ui, sans-serif",
    label: "Inter (Bersih)",
    googleFamily: "Inter",
  },
  {
    id: "'Poppins', ui-sans-serif, system-ui, sans-serif",
    label: "Poppins (Mesra)",
    googleFamily: "Poppins",
  },
  {
    id: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
    label: "DM Sans (Korporat)",
    googleFamily: "DM Sans",
  },
  {
    id: "'Montserrat', ui-sans-serif, system-ui, sans-serif",
    label: "Montserrat (Tegas)",
    googleFamily: "Montserrat",
  },
  {
    id: "'Nunito', ui-sans-serif, system-ui, sans-serif",
    label: "Nunito (Bulat)",
    googleFamily: "Nunito",
  },
  {
    id: "'Open Sans', ui-sans-serif, system-ui, sans-serif",
    label: "Open Sans (Ringkas)",
    googleFamily: "Open Sans",
  },
  {
    id: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif",
    label: "Space Grotesk (Tekno)",
    googleFamily: "Space Grotesk",
  },
  {
    id: "'Playfair Display', Georgia, serif",
    label: "Playfair Display (Elegan)",
    googleFamily: "Playfair Display",
  },
  {
    id: "'Lora', Georgia, serif",
    label: "Lora (Editorial)",
    googleFamily: "Lora",
  },
  {
    id: "'Merriweather', Georgia, serif",
    label: "Merriweather (Klasik)",
    googleFamily: "Merriweather",
  },
  {
    id: "'Cormorant Garamond', Georgia, serif",
    label: "Cormorant Garamond (Mewah)",
    googleFamily: "Cormorant Garamond",
  },
  {
    id: "ui-monospace, SFMono-Regular, Menlo, monospace",
    label: "Monospace (Kod)",
  },
] as const;

export const EDITOR_GOOGLE_FONT_FAMILIES: readonly string[] = EDITOR_FONT_OPTIONS.filter(
  (opt): opt is EditorFontOption & { googleFamily: string } => Boolean(opt.googleFamily),
).map((opt) => opt.googleFamily);

function encodeGoogleFontQuery(family: string): string {
  const encoded = encodeURIComponent(family).replace(/%20/g, "+");
  if (family === "Cormorant Garamond") {
    return `family=${encoded}:wght@400;500;600;700`;
  }
  return `family=${encoded}:wght@400;500;600;700`;
}

export const EDITOR_GOOGLE_FONTS_URL =
  `https://fonts.googleapis.com/css2?${EDITOR_GOOGLE_FONT_FAMILIES.map(encodeGoogleFontQuery).join("&")}&display=swap`;

export function normalizeFontFamilyValue(raw: string | undefined | null): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";

  const exact = EDITOR_FONT_OPTIONS.find((opt) => opt.id === trimmed);
  if (exact) return exact.id;

  const lower = trimmed.toLowerCase();
  const googleMatch = EDITOR_FONT_OPTIONS.find(
    (opt) => opt.googleFamily && lower.includes(opt.googleFamily.toLowerCase()),
  );
  if (googleMatch) return googleMatch.id;

  if (lower.includes("monospace") || lower.includes("menlo") || lower.includes("courier")) {
    return "ui-monospace, SFMono-Regular, Menlo, monospace";
  }

  return "";
}

export function buildUsedGoogleFontsUrl(css: string, html = ""): string | null {
  const haystack = `${css}\n${html}`.toLowerCase();
  const matched = EDITOR_GOOGLE_FONT_FAMILIES.filter((family) =>
    haystack.includes(family.toLowerCase()),
  );
  if (matched.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${matched.map(encodeGoogleFontQuery).join("&")}&display=swap`;
}
