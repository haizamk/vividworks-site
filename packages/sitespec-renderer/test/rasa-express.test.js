import test from "node:test";
import assert from "node:assert/strict";
import {
  RASA_EXPRESS_FONTS_URL,
  RASA_EXPRESS_KEYWORD_MAP,
  buildRasaExpressCss,
  buildRasaExpressRobotsTxt,
  buildRasaExpressSitemapXml,
  renderRasaExpressPageHtml,
} from "../dist/index.js";

const SAMPLE_SPEC = {
  schema_version: "1.1",
  site: { name: "Rasa Express", language: "ms", category: "food_beverage" },
  design: {
    recommended_template_id: "rasa-express",
    selected_template_id: "rasa-express",
    selection_source: "customer",
    theme_source: "customer",
    theme: { primary_color: "#9A3B1E", font_token: "serif-elegant" },
  },
  pages: [
    {
      title: "Utama",
      slug: "home",
      sections: [
        {
          id: "hero",
          type: "hero",
          heading: "Hidangan Enak, Pesan Terus di WhatsApp",
          description: "Menu kegemaran anda, disediakan segar setiap hari.",
          image_ref: "hero-nasi-lemak",
        },
        {
          id: "menu",
          type: "products",
          heading: "Menu Pilihan Kami",
          description: "Hidangan popular yang ramai suka, sedia untuk dipesan sekarang.",
        },
      ],
    },
  ],
};

const SAMPLE_MEDIA = {
  "hero-nasi-lemak": "https://cdn.example.my/rasa-express/hero-nasi-lemak.jpg",
  "menu-nasi-lemak": "https://cdn.example.my/rasa-express/menu-nasi-lemak.jpg",
  "menu-nasi-kerabu": "https://cdn.example.my/rasa-express/menu-nasi-kerabu.jpg",
  "menu-mee-kari": "https://cdn.example.my/rasa-express/menu-mee-kari.jpg",
  "menu-set-nasi-ayam": "https://cdn.example.my/rasa-express/menu-set-nasi-ayam.jpg",
  "menu-teh-ais": "https://cdn.example.my/rasa-express/menu-teh-ais.jpg",
  "menu-kuih-seri-muka": "https://cdn.example.my/rasa-express/menu-kuih-seri-muka.jpg",
  "about-dish": "https://cdn.example.my/rasa-express/about-dish.jpg",
  "promo-ayam-bakar": "https://cdn.example.my/rasa-express/promo-ayam-bakar.jpg",
};

function extractJsonLd(html) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, "Expected JSON-LD script block");
  return JSON.parse(match[1]);
}

test("Rasa Express renders all 9 sections, isolated re-* namespace, no table reservation, cart controls, SEO & FoodEstablishment JSON-LD", () => {
  const year = new Date().getFullYear();
  const html = renderRasaExpressPageHtml(
    SAMPLE_SPEC,
    SAMPLE_SPEC.pages[0],
    {
      project: {
        project_id: "re-test",
        display_name: "Rasa Express",
        business_name: "Rasa Express",
        business_address: "Taman Seri Maju, 43000 Kajang, Selangor",
        operating_hours: "Isnin – Ahad | 10.00 pagi – 9.00 malam",
        primary_whatsapp: "+60123456789",
        public_url: "https://rasaexpress.example.my",
        google_maps_url: "https://maps.google.com/?q=Kajang",
        price_range: "RM3.50 - RM14.90",
        geo_lat: 2.9927,
        geo_lng: 101.7909,
        pickup_enabled: true,
        delivery_enabled: true,
        minimum_order: 15,
        delivery_charge: 5,
      },
      media: SAMPLE_MEDIA,
    },
    {},
    "./site.css",
  );

  // Required sections present
  for (const sec of ["header", "hero", "trust", "menu", "cara-pesan", "tentang", "promo", "hubungi", "footer"]) {
    assert.match(html, new RegExp(`data-section="${sec}"`), `Missing section ${sec}`);
  }
  assert.match(html, /id="re-cart-drawer"/);
  assert.match(html, /id="re-sticky-bar"/);
  assert.match(html, /class="re-float-wa"/);

  // Strict isolation from Sajian Signature (ss-*) and Rasa & Table (rt-*)
  assert.ok(!/class="[^"]*\bss-/.test(html), "Must not leak ss-* classes");
  assert.ok(!/class="[^"]*\brt-/.test(html), "Must not leak rt-* classes");

  // ZERO table reservation elements
  assert.ok(!/tempah meja|bilangan tetamu|reserve-form/i.test(html), "Must not include table reservation");

  // 5 category filter buttons & 6 demo food cards with prices + qty selectors
  const markupOnly = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  assert.equal((markupOnly.match(/class="re-filter-btn/g) ?? []).length, 5);
  assert.equal((markupOnly.match(/class="re-menu-card"/g) ?? []).length, 6);
  assert.equal((markupOnly.match(/data-qty-minus/g) ?? []).length, 6);
  assert.equal((markupOnly.match(/data-qty-plus/g) ?? []).length, 6);
  assert.equal((markupOnly.match(/data-add-to-cart/g) ?? []).length, 6);
  for (const price of ["RM12.90", "RM14.90", "RM11.90", "RM10.90", "RM3.50", "RM4.50"]) {
    assert.ok(html.includes(price), `Missing price ${price}`);
  }

  // Ordering config attributes & WhatsApp link
  assert.match(html, /data-whatsapp="60123456789"/);
  assert.match(html, /data-min-order="15"/);
  assert.match(html, /data-delivery-charge="5"/);
  assert.match(html, /wa\.me\/60123456789\?text=/);
  assert.match(html, /Lihat di Google Maps/);
  assert.match(html, new RegExp(`&copy; ${year} Rasa Express`));

  // Fonts & non-duplicated SEO tags
  assert.ok(html.includes(RASA_EXPRESS_FONTS_URL.replace(/&/g, "&amp;")));
  assert.equal((html.match(/<meta name="description"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta name="robots"/g) ?? []).length, 1);
  assert.equal((html.match(/<link rel="canonical"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta property="og:title"/g) ?? []).length, 1);
  assert.equal((html.match(/<meta name="twitter:card"/g) ?? []).length, 1);

  // FoodEstablishment JSON-LD
  const ld = extractJsonLd(html);
  assert.equal(ld["@context"], "https://schema.org");
  assert.equal(ld["@type"], "FoodEstablishment");
  assert.equal(ld.servesCuisine, "Malaysian");
  assert.equal(ld.telephone, "+60123456789");
  assert.equal(ld.priceRange, "RM3.50 - RM14.90");
  assert.equal(ld.hasMap, "https://maps.google.com/?q=Kajang");
  assert.deepEqual(ld.geo, { "@type": "GeoCoordinates", latitude: 2.9927, longitude: 101.7909 });

  // Image SEO: 9 images, alt + width + height, eager hero, lazy below fold
  const imgs = html.match(/<img\b[^>]*>/g) ?? [];
  assert.equal(imgs.length, 9);
  for (const tag of imgs) {
    assert.match(tag, /\balt="[^"]+"/);
    assert.match(tag, /\bwidth="\d+"/);
    assert.match(tag, /\bheight="\d+"/);
  }
  assert.match(imgs[0], /fetchpriority="high"/);
  for (const tag of imgs.slice(1)) {
    assert.match(tag, /loading="lazy"/);
  }
});

test("Rasa Express sparse profile shows honest placeholders and omits fake WhatsApp/canonical/geo/ratings", () => {
  const html = renderRasaExpressPageHtml(
    SAMPLE_SPEC,
    SAMPLE_SPEC.pages[0],
    {
      project: { project_id: "re-sparse", display_name: "Rasa Express" },
      media: SAMPLE_MEDIA,
    },
    {},
    "./site.css",
  );

  assert.match(html, /\[Masukkan nombor WhatsApp\]/);
  assert.match(html, /\[Masukkan waktu operasi\]/);
  assert.match(html, /\[Masukkan alamat perniagaan\]/);
  assert.ok(!/href="https?:\/\/wa\.me\//i.test(html), "Must not emit fake wa.me links");
  assert.ok(!html.includes('rel="canonical"'));
  assert.ok(!html.includes("Lihat di Google Maps"));

  const ld = extractJsonLd(html);
  assert.equal(ld["@type"], "FoodEstablishment");
  assert.equal(ld.telephone, undefined);
  assert.equal(ld.address, undefined);
  assert.equal(ld.geo, undefined);
  assert.equal(ld.openingHours, undefined);
  assert.equal(ld.aggregateRating, undefined);
  assert.equal(ld.review, undefined);
});

test("Rasa Express SEO helpers, CSS tokens, SiteSpec overrides & GrapesJS head preservation", () => {
  assert.ok(RASA_EXPRESS_KEYWORD_MAP.primary.includes("pesan makanan whatsapp"));
  assert.ok(RASA_EXPRESS_KEYWORD_MAP.local.some((k) => k.includes("[lokasi]")));
  assert.equal(buildRasaExpressRobotsTxt(null), "User-agent: *\nAllow: /\n");
  assert.equal(buildRasaExpressSitemapXml(SAMPLE_SPEC, null), null);
  const sitemap = buildRasaExpressSitemapXml(SAMPLE_SPEC, "https://rasaexpress.example.my", "2027-01-02");
  assert.ok(sitemap && sitemap.includes("https://rasaexpress.example.my/"));

  const css = buildRasaExpressCss({}, "#9A3B1E");
  assert.match(css, /--re-olive:\s*#2B3E23/i);
  assert.match(css, /--re-terra:\s*#9A3B1E/i);
  assert.match(css, /--re-cream:\s*#FAF6F0/i);
  assert.match(css, /Playfair Display/);
  assert.match(css, /Plus Jakarta Sans/);
  assert.match(css, /prefers-reduced-motion/);
  assert.ok(!/\.ss-|\.rt-/.test(css), "Must not define ss-* or rt-* selectors");

  // Custom SiteSpec override + GrapesJS SEO head preservation regex parity
  const customSpec = {
    ...SAMPLE_SPEC,
    seo: { title: "Dapur Kak Ani — Menu WhatsApp", canonical_url: "https://dapurkakani.my/" },
    pages: [
      {
        title: "Utama",
        slug: "home",
        sections: [
          { id: "hero", type: "hero", heading: "Lauk Kampung Segar", description: "Siap setiap tengah hari." },
          {
            id: "menu",
            type: "products",
            heading: "Menu Harian",
            items: [
              {
                heading: "Asam Pedas Ikan Pari",
                description: "Kuah pekat pedas menyengat.",
                category: "Hidangan Utama",
                badge: "Popular",
                price: "RM16.50",
                image_ref: "menu-nasi-lemak",
              },
            ],
          },
        ],
      },
    ],
  };
  const customHtml = renderRasaExpressPageHtml(
    customSpec,
    customSpec.pages[0],
    { project: { project_id: "re-custom", display_name: "Dapur Kak Ani" }, media: SAMPLE_MEDIA },
    {},
    "./site.css",
  );
  assert.match(customHtml, /<title>Dapur Kak Ani — Menu WhatsApp<\/title>/);
  assert.match(customHtml, /Asam Pedas Ikan Pari/);
  assert.match(customHtml, /RM16\.50/);

  // Verify head matches GrapesDraftDocument::extractPreservedSeoHead patterns
  const head = customHtml.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
  assert.match(head, /<meta\b[^>]*\bname\s*=\s*["']description["'][^>]*>/i);
  assert.match(head, /<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/i);
  assert.match(head, /<meta\b[^>]*\bproperty\s*=\s*["']og:title["'][^>]*>/i);
  assert.match(head, /<meta\b[^>]*\bname\s*=\s*["']twitter:card["'][^>]*>/i);
  assert.match(head, /<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/i);
  assert.match(head, /<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i);
});
