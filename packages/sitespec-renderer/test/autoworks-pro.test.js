import test from "node:test";
import assert from "node:assert/strict";
import {
  AUTOWORKS_PRO_FONTS_URL,
  AUTOWORKS_PRO_KEYWORD_MAP,
  buildAutoWorksProCss,
  buildAutoWorksProRobotsTxt,
  buildAutoWorksProSitemapXml,
  renderAutoWorksProPageHtml,
} from "../dist/index.js";

const SAMPLE_SPEC = {
  schema_version: "1.1",
  site: { name: "AutoWorks Pro", language: "ms", category: "automotive_workshop" },
  design: {
    recommended_template_id: "autoworks-pro",
    selected_template_id: "autoworks-pro",
    selection_source: "customer",
    theme_source: "customer",
    theme: { primary_color: "#EA580C", font_token: "sans-modern" },
  },
  pages: [
    {
      title: "Utama",
      slug: "home",
      sections: [
        {
          id: "hero",
          type: "hero",
          heading: "Penjagaan Kereta, Dengan Ketelitian Yang Anda Percayai.",
          description:
            "Pemeriksaan teliti, penerangan jelas dan sebut harga telus sebelum kerja bermula — memastikan kereta anda selamat, selesa dan sentiasa dalam keadaan terbaik.",
          image_ref: "hero-mechanic",
        },
        {
          id: "servis",
          type: "services",
          heading: "Servis Untuk Setiap Perjalanan",
          description:
            "Servis dan pembaikan kereta harian yang jelas skopnya untuk membantu anda memandu dengan tenang.",
        },
      ],
    },
  ],
};

const SAMPLE_MEDIA = {
  "hero-mechanic": "https://cdn.example.my/media/hero-mechanic.jpg",
  "service-periodic": "https://cdn.example.my/media/service-periodic.jpg",
  "service-diagnostic": "https://cdn.example.my/media/service-diagnostic.jpg",
  "service-brake": "https://cdn.example.my/media/service-brake.jpg",
  "service-aircond": "https://cdn.example.my/media/service-aircond.jpg",
  "about-diagnostic": "https://cdn.example.my/media/about-diagnostic.jpg",
  "gallery-bay": "https://cdn.example.my/media/gallery-bay.jpg",
};

function extractJsonLd(html) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, "Expected JSON-LD script block");
  return JSON.parse(match[1]);
}

test("AutoWorks Pro renders all 8 sections, 7 Malaysian FAQs, dynamic copyright, SEO, and AutoRepair JSON-LD", () => {
  const year = new Date().getFullYear();
  const html = renderAutoWorksProPageHtml(
    SAMPLE_SPEC,
    SAMPLE_SPEC.pages[0],
    {
      project: {
        project_id: "awp-test",
        display_name: "AutoWorks Pro",
        business_name: "AutoWorks Pro",
        business_address: "Shah Alam, Selangor",
        operating_hours: "Isnin–Sabtu | 9:00 pagi – 6:00 petang",
        primary_whatsapp: "+60123456789",
        primary_phone: "03-5555 1234",
        primary_email: "hello@autoworks.example",
        public_url: "https://autoworks.example.my",
        price_range: "RM80 - RM850",
        geo_lat: 3.0738,
        geo_lng: 101.5183,
      },
      media: SAMPLE_MEDIA,
    },
    {},
    "./site.css",
  );

  // All 8 sections present
  for (const id of ["hero", "servis", "proses", "tentang", "galeri", "faq", "hubungi"]) {
    assert.match(html, new RegExp(`id="${id}"`), `Missing section #${id}`);
  }
  assert.match(html, /class="awp-footer"/);
  assert.match(html, /class="awp-mobile-bar"/);

  // At least 6-8 Malaysian FAQs (7 default)
  const faqMatches = html.match(/class="awp-faq-item"/g) ?? [];
  assert.equal(faqMatches.length, 7, "Expected 7 default Malaysian FAQs");

  // Dynamic copyright year & fixed mockup typos
  assert.match(html, new RegExp(`&copy; ${year} AutoWorks Pro`));
  assert.ok(!html.includes("Cara Temaph"), "Should fix mockup typo 'Cara Temaph'");
  assert.ok(!html.includes("diagnoit"), "Should fix mockup typo 'diagnoit'");

  // Fonts & full SEO metadata (zero duplicates)
  assert.ok(html.includes(AUTOWORKS_PRO_FONTS_URL.replace(/&/g, "&amp;")));
  assert.equal((html.match(/<meta name="description"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta name="robots"/g) ?? []).length, 1);
  assert.equal((html.match(/<link rel="canonical"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta property="og:title"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta property="og:description"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta property="og:url"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta property="og:image"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta name="twitter:card"/g) ?? []).length, 1);
  assert.match(html, /rel="canonical" href="https:\/\/autoworks\.example\.my\/"/);

  // Complete real AutoRepair JSON-LD
  const ld = extractJsonLd(html);
  assert.equal(ld["@context"], "https://schema.org");
  assert.equal(ld["@type"], "AutoRepair");
  assert.equal(ld.name, "AutoWorks Pro");
  assert.equal(ld.url, "https://autoworks.example.my/");
  assert.equal(ld.telephone, "03-5555 1234");
  assert.equal(ld.email, "hello@autoworks.example");
  assert.equal(ld.priceRange, "RM80 - RM850");
  assert.equal(ld.openingHours, "Isnin–Sabtu | 9:00 pagi – 6:00 petang");
  assert.equal(ld.image, "https://cdn.example.my/media/hero-mechanic.jpg");
  assert.deepEqual(ld.address, {
    "@type": "PostalAddress",
    streetAddress: "Shah Alam, Selangor",
    addressCountry: "MY",
  });
  assert.deepEqual(ld.geo, {
    "@type": "GeoCoordinates",
    latitude: 3.0738,
    longitude: 101.5183,
  });

  // Image SEO: explicit width/height, alt, eager hero, lazy below fold
  const imgs = html.match(/<img\b[^>]*>/g) ?? [];
  assert.equal(imgs.length, 10);
  for (const tag of imgs) {
    assert.match(tag, /\balt="[^"]+"/);
    assert.match(tag, /\bwidth="\d+"/);
    assert.match(tag, /\bheight="\d+"/);
  }
  assert.match(imgs[0], /fetchpriority="high"/);
  assert.ok(!imgs[0].includes('loading="lazy"'));
  for (const tag of imgs.slice(1)) {
    assert.match(tag, /loading="lazy"/);
  }
});

test("AutoWorks Pro omits fake phone/address/geo/canonical/priceRange when profile fields are blank", () => {
  const html = renderAutoWorksProPageHtml(
    SAMPLE_SPEC,
    SAMPLE_SPEC.pages[0],
    {
      project: {
        project_id: "awp-sparse",
        display_name: "AutoWorks Pro",
        business_name: "AutoWorks Pro",
      },
      media: SAMPLE_MEDIA,
    },
    {},
    "./site.css",
  );

  assert.match(html, /Kawasan anda \(boleh disunting\)/);
  assert.match(html, /03-XXXX XXXX \(boleh disunting\)/);
  assert.ok(!html.includes("wa.me/"), "Must not synthesize a fake WhatsApp URL");
  assert.ok(!html.includes('rel="canonical"'), "Must not emit fake canonical URL when blank");
  assert.ok(!html.includes('property="og:url"'), "Must not emit fake og:url when blank");

  const ld = extractJsonLd(html);
  assert.equal(ld["@type"], "AutoRepair");
  assert.equal(ld.telephone, undefined);
  assert.equal(ld.email, undefined);
  assert.equal(ld.address, undefined);
  assert.equal(ld.geo, undefined);
  assert.equal(ld.url, undefined);
  assert.equal(ld.priceRange, undefined);
  assert.equal(ld.aggregateRating, undefined);
  assert.equal(ld.review, undefined);
});

test("AutoWorks Pro honors editable SiteSpec copy, CTAs, alt text, FAQ, and SEO overrides", () => {
  const customSpec = {
    ...SAMPLE_SPEC,
    seo: {
      title: "Bengkel Kereta Kustom | Ujian SEO",
      description: "Penerangan SEO khusus untuk ujian editabiliti pemilik.",
      canonical_url: "https://bengkel-kustom.my/utama",
      og_title: "OG Bengkel Kustom",
      og_description: "OG Penerangan Kustom",
      og_image: "https://cdn.example.my/custom-og.jpg",
      robots: "index, follow",
    },
    pages: [
      {
        title: "Utama",
        slug: "home",
        sections: [
          {
            id: "hero",
            type: "hero",
            heading: "Tajuk Hero Kustom",
            description: "Subtajuk Hero Kustom.",
            image_ref: "hero-mechanic",
            image_alt: "Alt Hero Kustom",
            cta: { label: "Tempah Sekarang", href: "#hubungi" },
            secondary_cta: { label: "Semak Pakej", href: "#servis" },
          },
          {
            id: "servis",
            type: "services",
            heading: "Pakej Servis Kustom",
            description: "Huraian servis kustom.",
            items: [
              {
                heading: "Tukar Minyak Enjin",
                description: "Pakej minyak enjin kustom.",
                image_ref: "service-periodic",
                alt: "Alt Servis Minyak Kustom",
                cta_label: "Semak Slot",
                cta_href: "https://example.my/tempah",
              },
            ],
          },
          {
            id: "proses",
            type: "about",
            heading: "Proses Kustom Kami",
            items: [
              { heading: "Langkah Satu", description: "Huraian satu." },
              { heading: "Langkah Dua", description: "Huraian dua." },
              { heading: "Langkah Tiga", description: "Huraian tiga." },
            ],
          },
          {
            id: "tentang",
            type: "about",
            heading: "Tentang Bengkel Kustom",
            description: "Cerita bengkel kustom.",
            image_ref: "about-diagnostic",
            image_alt: "Alt Tentang Kustom",
            items: [
              { heading: "Pilar Satu", description: "Isi satu." },
              { heading: "Pilar Dua", description: "Isi dua." },
              { heading: "Pilar Tiga", description: "Isi tiga." },
            ],
          },
          {
            id: "faq",
            type: "services",
            heading: "Soalan Lazim Kustom",
            description: "Subtajuk FAQ kustom.",
            items: [{ heading: "Soalan Kustom 1?", description: "Jawapan kustom 1." }],
          },
          {
            id: "hubungi",
            type: "contact",
            heading: "Hubungi Bengkel Kustom",
            description: "Ayat penutup kustom.",
            cta: { label: "Mesej Kami", href: "https://example.my/wa" },
          },
        ],
      },
    ],
  };

  const html = renderAutoWorksProPageHtml(
    customSpec,
    customSpec.pages[0],
    { project: { project_id: "awp-custom", display_name: "Bengkel Kustom" }, media: SAMPLE_MEDIA },
    {},
    "./site.css",
  );

  assert.match(html, /<title>Bengkel Kereta Kustom \| Ujian SEO<\/title>/);
  assert.match(html, /content="Penerangan SEO khusus untuk ujian editabiliti pemilik\."/);
  assert.match(html, /href="https:\/\/bengkel-kustom\.my\/utama"/);
  assert.match(html, /content="OG Bengkel Kustom"/);
  assert.match(html, /content="https:\/\/cdn\.example\.my\/custom-og\.jpg"/);
  assert.match(html, /Tajuk Hero Kustom/);
  assert.match(html, /Alt Hero Kustom/);
  assert.match(html, /Tempah Sekarang/);
  assert.match(html, /Semak Pakej/);
  assert.match(html, /Alt Servis Minyak Kustom/);
  assert.match(html, /Semak Slot/);
  assert.match(html, /Langkah Satu/);
  assert.match(html, /Soalan Kustom 1\?/);
  assert.match(html, /Ayat penutup kustom\./);
  assert.match(html, /Mesej Kami/);
});

test("Technical SEO helpers generate clean robots.txt, sitemap.xml and keyword map", () => {
  assert.ok(AUTOWORKS_PRO_KEYWORD_MAP.primary.includes("bengkel kereta"));
  assert.ok(AUTOWORKS_PRO_KEYWORD_MAP.local.some((k) => k.includes("[lokasi]")));

  // Without HTTPS base URL: robots omits Sitemap, sitemap returns null
  const robotsNoUrl = buildAutoWorksProRobotsTxt(null);
  assert.equal(robotsNoUrl, "User-agent: *\nAllow: /\n");
  assert.equal(buildAutoWorksProSitemapXml(SAMPLE_SPEC, null), null);
  assert.equal(buildAutoWorksProSitemapXml(SAMPLE_SPEC, "http://insecure.example"), null);

  // With valid HTTPS base URL and mixed indexable / noindex pages
  const multiSpec = {
    ...SAMPLE_SPEC,
    pages: [
      { ...SAMPLE_SPEC.pages[0], slug: "home" },
      { ...SAMPLE_SPEC.pages[0], slug: "servis", title: "Servis" },
      { ...SAMPLE_SPEC.pages[0], slug: "draf", title: "Draf", seo: { robots: "noindex, nofollow" } },
    ],
  };
  const robots = buildAutoWorksProRobotsTxt("https://autoworks.example.my/");
  assert.match(robots, /Sitemap: https:\/\/autoworks\.example\.my\/sitemap\.xml/);

  const sitemap = buildAutoWorksProSitemapXml(multiSpec, "https://autoworks.example.my/", "2027-01-01");
  assert.ok(sitemap);
  assert.match(sitemap, /<loc>https:\/\/autoworks\.example\.my\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/autoworks\.example\.my\/servis\.html<\/loc>/);
  assert.match(sitemap, /<lastmod>2027-01-01<\/lastmod>/);
  assert.ok(!sitemap.includes("draf.html"), "noindex pages must be excluded from sitemap.xml");
});

test("AutoWorks Pro CSS preserves Safety Orange #EA580C brand identity and applies WCAG AA #C2410C on CTAs", () => {
  const css = buildAutoWorksProCss({}, "#EA580C");
  assert.match(css, /--awp-orange:\s*#EA580C/i);
  assert.match(css, /--awp-cta-bg:\s*#C2410C/i);
  assert.match(css, /--awp-cta-hover:\s*#9A3412/i);
  assert.match(css, /--awp-cta-active:\s*#7C2D12/i);
  assert.match(css, /\.awp-btn-primary\s*\{[^}]*background:\s*var\(--awp-cta-bg\)/);
  assert.match(css, /\.awp-btn-primary:hover\s*\{[^}]*background:\s*var\(--awp-cta-hover\)/);
  assert.match(css, /\.awp-btn-primary:active\s*\{[^}]*background:\s*var\(--awp-cta-active\)/);
  assert.match(css, /\.awp-btn-primary:focus-visible/);
  assert.match(css, /\.awp-step-num\s*\{[^}]*background:\s*var\(--awp-cta-bg\)/);
  assert.match(css, /--awp-slate:\s*#1E293B/i);
  assert.match(css, /Outfit/);
  assert.match(css, /Work Sans/);
  assert.match(css, /prefers-reduced-motion/);
});
