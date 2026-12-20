import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sans = "Plus Jakarta Sans, Inter, ui-sans-serif, system-ui, -apple-system, sans-serif";
const serif = "Georgia, 'Times New Roman', serif";
const mono = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function esc(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function wrapSvg(width, height, bg, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <rect width="${width}" height="${height}" fill="${bg}"/>
  ${body}
</svg>
`;
}

/**
 * 5 bespoke agency-grade layout archetypes (no uniform 3-card-with-circle-icon clichés,
 * no purple/neon gradients, no heavy shadows — crisp 1px borders, tight tracking,
 * uppercase monospace metadata, generous whitespace).
 */

function renderEditorialSplitDesktop(t) {
  const rows = t.items
    .slice(0, 3)
    .map((item, i) => {
      const y = 434 + i * 44;
      return `
  <line x1="56" y1="${y}" x2="540" y2="${y}" stroke="${t.line}" stroke-width="1"/>
  <text x="56" y="${y + 28}" fill="${t.muted}" font-family="${mono}" font-size="11" letter-spacing="1.4">0${i + 1}</text>
  <text x="96" y="${y + 28}" fill="${t.ink}" font-family="${sans}" font-size="14" font-weight="600">${esc(item.title)}</text>
  <text x="540" y="${y + 28}" fill="${t.muted}" font-family="${mono}" font-size="11" text-anchor="end">${esc(item.meta)}</text>`;
    })
    .join("");

  return wrapSvg(
    960,
    600,
    t.bg,
    `
  <line x1="0" y1="68" x2="960" y2="68" stroke="${t.line}" stroke-width="1"/>
  <text x="56" y="42" fill="${t.ink}" font-family="${sans}" font-size="15" font-weight="700" letter-spacing="-0.3">${esc(t.sampleName)}</text>
  <text x="640" y="42" fill="${t.muted}" font-family="${mono}" font-size="11" letter-spacing="1.2">PERKHIDMATAN</text>
  <text x="768" y="42" fill="${t.muted}" font-family="${mono}" font-size="11" letter-spacing="1.2">PROFAIL</text>
  <rect x="836" y="20" width="84" height="28" rx="14" fill="${t.accent}"/>
  <text x="878" y="38" fill="#FFFFFF" font-family="${sans}" font-size="11" font-weight="600" text-anchor="middle">Hubungi</text>

  <text x="56" y="132" fill="${t.accent}" font-family="${mono}" font-size="11" font-weight="600" letter-spacing="2.2">${esc(t.tag)}</text>
  <text x="56" y="186" fill="${t.ink}" font-family="${sans}" font-size="42" font-weight="700" letter-spacing="-1.6">${esc(t.headline1)}</text>
  <text x="56" y="234" fill="${t.ink}" font-family="${sans}" font-size="42" font-weight="700" letter-spacing="-1.6">${esc(t.headline2)}</text>
  <text x="56" y="276" fill="${t.muted}" font-family="${sans}" font-size="15" font-weight="400">${esc(t.subline)}</text>

  <rect x="56" y="308" width="168" height="42" rx="21" fill="${t.ink}"/>
  <text x="140" y="334" fill="#FFFFFF" font-family="${sans}" font-size="13" font-weight="600" text-anchor="middle">${esc(t.cta)}</text>
  <rect x="236" y="308" width="136" height="42" rx="21" fill="none" stroke="${t.line}" stroke-width="1"/>
  <text x="304" y="334" fill="${t.ink}" font-family="${sans}" font-size="13" font-weight="500" text-anchor="middle">WhatsApp</text>

  <text x="56" y="414" fill="${t.muted}" font-family="${mono}" font-size="10" letter-spacing="1.8">TERAS PERKHIDMATAN</text>
  ${rows}

  <rect x="592" y="106" width="328" height="446" fill="${t.panel}" stroke="${t.line}" stroke-width="1"/>
  <line x1="592" y1="158" x2="920" y2="158" stroke="${t.line}" stroke-width="1"/>
  <text x="616" y="137" fill="${t.muted}" font-family="${mono}" font-size="10" letter-spacing="1.6">${esc(t.visualTag)}</text>
  <rect x="616" y="182" width="280" height="248" fill="${t.surface}" stroke="${t.line}" stroke-width="1"/>
  <line x1="616" y1="306" x2="896" y2="306" stroke="${t.line}" stroke-width="1" stroke-dasharray="3 4"/>
  <line x1="756" y1="182" x2="756" y2="430" stroke="${t.line}" stroke-width="1" stroke-dasharray="3 4"/>
  <rect x="692" y="254" width="128" height="104" fill="${t.accent}" opacity="0.14"/>
  <rect x="720" y="282" width="72" height="48" fill="${t.accent}"/>
  <text x="616" y="470" fill="${t.ink}" font-family="${sans}" font-size="15" font-weight="600">${esc(t.visualLabel)}</text>
  <text x="616" y="494" fill="${t.muted}" font-family="${sans}" font-size="12">${esc(t.metricNote)}</text>
  <text x="616" y="530" fill="${t.accent}" font-family="${mono}" font-size="11" font-weight="600">${esc(t.domain)}</text>
`,
  );
}

function renderDarkMatteBentoDesktop(t) {
  return wrapSvg(
    960,
    600,
    "#111111",
    `
  <line x1="0" y1="64" x2="960" y2="64" stroke="#262626" stroke-width="1"/>
  <rect x="48" y="22" width="20" height="20" fill="${t.accent}"/>
  <text x="80" y="38" fill="#EDEDED" font-family="${sans}" font-size="15" font-weight="700" letter-spacing="-0.3">${esc(t.sampleName)}</text>
  <text x="650" y="37" fill="#A1A1AA" font-family="${mono}" font-size="11" letter-spacing="1.2">PAKEJ</text>
  <text x="728" y="37" fill="#A1A1AA" font-family="${mono}" font-size="11" letter-spacing="1.2">HASIL</text>
  <rect x="816" y="18" width="96" height="28" rx="14" fill="#EDEDED"/>
  <text x="864" y="36" fill="#111111" font-family="${sans}" font-size="11" font-weight="700" text-anchor="middle">${esc(t.cta)}</text>

  <!-- Asymmetric Bento Grid -->
  <rect x="48" y="92" width="540" height="278" fill="#171717" stroke="#27272A" stroke-width="1"/>
  <text x="76" y="132" fill="${t.accent}" font-family="${mono}" font-size="11" font-weight="600" letter-spacing="2.2">${esc(t.tag)}</text>
  <text x="76" y="184" fill="#EDEDED" font-family="${sans}" font-size="38" font-weight="700" letter-spacing="-1.4">${esc(t.headline1)}</text>
  <text x="76" y="228" fill="#A1A1AA" font-family="${sans}" font-size="38" font-weight="700" letter-spacing="-1.4">${esc(t.headline2)}</text>
  <text x="76" y="272" fill="#A1A1AA" font-family="${sans}" font-size="14">${esc(t.subline)}</text>
  <rect x="76" y="302" width="154" height="40" rx="20" fill="${t.accent}"/>
  <text x="153" y="327" fill="#FFFFFF" font-family="${sans}" font-size="13" font-weight="600" text-anchor="middle">${esc(t.cta)}</text>

  <!-- Right tall Bento tile -->
  <rect x="604" y="92" width="308" height="278" fill="#171717" stroke="#27272A" stroke-width="1"/>
  <text x="628" y="128" fill="#A1A1AA" font-family="${mono}" font-size="10" letter-spacing="1.8">${esc(t.visualTag)}</text>
  <text x="628" y="176" fill="#EDEDED" font-family="${sans}" font-size="34" font-weight="700" letter-spacing="-1">${esc(t.kpiValue)}</text>
  <text x="628" y="200" fill="${t.accent}" font-family="${mono}" font-size="11">${esc(t.metricNote)}</text>
  <line x1="628" y1="224" x2="888" y2="224" stroke="#27272A" stroke-width="1"/>
  <rect x="628" y="246" width="260" height="100" fill="#1E1E1E" stroke="#2E2E32" stroke-width="1"/>
  <polyline points="644,324 692,302 740,310 790,276 836,286 872,262" fill="none" stroke="${t.accent}" stroke-width="2"/>
  <circle cx="872" cy="262" r="3.5" fill="#EDEDED"/>

  <!-- Bottom asymmetric 2-tile row (1 wide + 1 compact) -->
  <rect x="48" y="386" width="360" height="168" fill="#171717" stroke="#27272A" stroke-width="1"/>
  <text x="72" y="420" fill="#A1A1AA" font-family="${mono}" font-size="10" letter-spacing="1.6">01 · ${esc(t.items[0].meta)}</text>
  <text x="72" y="458" fill="#EDEDED" font-family="${sans}" font-size="20" font-weight="700" letter-spacing="-0.4">${esc(t.items[0].title)}</text>
  <text x="72" y="488" fill="#A1A1AA" font-family="${sans}" font-size="13">${esc(t.items[1].title)} · ${esc(t.items[2].title)}</text>
  <text x="72" y="530" fill="${t.accent}" font-family="${mono}" font-size="11">${esc(t.domain)}</text>

  <rect x="424" y="386" width="488" height="168" fill="#171717" stroke="#27272A" stroke-width="1"/>
  <text x="452" y="420" fill="#A1A1AA" font-family="${mono}" font-size="10" letter-spacing="1.6">SENARAI PAKEJ UTAMA</text>
  <line x1="452" y1="436" x2="884" y2="436" stroke="#27272A" stroke-width="1"/>
  <text x="452" y="468" fill="#EDEDED" font-family="${sans}" font-size="14" font-weight="600">${esc(t.items[1].title)}</text>
  <text x="884" y="468" fill="#A1A1AA" font-family="${mono}" font-size="11" text-anchor="end">${esc(t.items[1].meta)}</text>
  <line x1="452" y1="486" x2="884" y2="486" stroke="#27272A" stroke-width="1"/>
  <text x="452" y="518" fill="#EDEDED" font-family="${sans}" font-size="14" font-weight="600">${esc(t.items[2].title)}</text>
  <text x="884" y="518" fill="${t.accent}" font-family="${mono}" font-size="11" text-anchor="end">${esc(t.items[2].meta)}</text>
`,
  );
}

function renderSerifLookbookDesktop(t) {
  return wrapSvg(
    960,
    600,
    t.bg,
    `
  <text x="56" y="42" fill="${t.muted}" font-family="${mono}" font-size="10" letter-spacing="2">${esc(t.tag)}</text>
  <text x="480" y="44" fill="${t.ink}" font-family="${serif}" font-size="20" font-weight="400" text-anchor="middle" letter-spacing="2.4">${esc(t.sampleName.toUpperCase())}</text>
  <text x="904" y="42" fill="${t.ink}" font-family="${mono}" font-size="10" letter-spacing="1.6" text-anchor="end">TEMPAH →</text>
  <line x1="56" y1="64" x2="904" y2="64" stroke="${t.line}" stroke-width="1"/>

  <text x="480" y="138" fill="${t.ink}" font-family="${serif}" font-size="44" font-weight="400" text-anchor="middle" letter-spacing="-0.8">${esc(t.headline1)}</text>
  <text x="480" y="186" fill="${t.accent}" font-family="${serif}" font-size="44" font-weight="400" font-style="italic" text-anchor="middle" letter-spacing="-0.6">${esc(t.headline2)}</text>
  <text x="480" y="224" fill="${t.muted}" font-family="${sans}" font-size="14" text-anchor="middle">${esc(t.subline)}</text>

  <!-- Asymmetric editorial lookbook frames (wide left + stacked right) -->
  <rect x="56" y="258" width="516" height="290" fill="${t.panel}" stroke="${t.line}" stroke-width="1"/>
  <rect x="80" y="282" width="468" height="196" fill="${t.surface}"/>
  <line x1="80" y1="478" x2="548" y2="478" stroke="${t.line}" stroke-width="1"/>
  <text x="80" y="514" fill="${t.ink}" font-family="${serif}" font-size="18">${esc(t.visualLabel)}</text>
  <text x="548" y="514" fill="${t.accent}" font-family="${mono}" font-size="11" text-anchor="end">${esc(t.visualTag)}</text>
  <text x="80" y="534" fill="${t.muted}" font-family="${sans}" font-size="12">${esc(t.metricNote)}</text>

  <rect x="592" y="258" width="312" height="290" fill="#FFFFFF" stroke="${t.line}" stroke-width="1"/>
  <text x="618" y="294" fill="${t.muted}" font-family="${mono}" font-size="10" letter-spacing="1.8">KOLEKSI &amp; PAKEJ</text>
  <line x1="618" y1="312" x2="878" y2="312" stroke="${t.line}" stroke-width="1"/>
  <text x="618" y="346" fill="${t.ink}" font-family="${serif}" font-size="17">${esc(t.items[0].title)}</text>
  <text x="878" y="346" fill="${t.muted}" font-family="${mono}" font-size="11" text-anchor="end">${esc(t.items[0].meta)}</text>
  <line x1="618" y1="366" x2="878" y2="366" stroke="${t.line}" stroke-width="1"/>
  <text x="618" y="400" fill="${t.ink}" font-family="${serif}" font-size="17">${esc(t.items[1].title)}</text>
  <text x="878" y="400" fill="${t.muted}" font-family="${mono}" font-size="11" text-anchor="end">${esc(t.items[1].meta)}</text>
  <line x1="618" y1="420" x2="878" y2="420" stroke="${t.line}" stroke-width="1"/>
  <text x="618" y="454" fill="${t.ink}" font-family="${serif}" font-size="17">${esc(t.items[2].title)}</text>
  <text x="878" y="454" fill="${t.muted}" font-family="${mono}" font-size="11" text-anchor="end">${esc(t.items[2].meta)}</text>
  <rect x="618" y="486" width="260" height="38" rx="19" fill="${t.ink}"/>
  <text x="748" y="510" fill="#FFFFFF" font-family="${sans}" font-size="12" font-weight="600" text-anchor="middle">${esc(t.cta)}</text>
`,
  );
}

function renderStripeLedgerDesktop(t) {
  const rows = t.items
    .map((item, i) => {
      const y = 216 + i * 102;
      return `
  <rect x="520" y="${y}" width="384" height="86" fill="#FFFFFF" stroke="${t.line}" stroke-width="1"/>
  <text x="544" y="${y + 30}" fill="${t.accent}" font-family="${mono}" font-size="11" font-weight="600" letter-spacing="1.4">0${i + 1} · ${esc(item.meta)}</text>
  <text x="544" y="${y + 60}" fill="${t.ink}" font-family="${sans}" font-size="17" font-weight="700" letter-spacing="-0.3">${esc(item.title)}</text>
  <text x="880" y="${y + 52}" fill="${t.muted}" font-family="${mono}" font-size="14" text-anchor="end">→</text>`;
    })
    .join("");

  return wrapSvg(
    960,
    600,
    t.bg,
    `
  <rect x="0" y="0" width="960" height="68" fill="#FFFFFF"/>
  <line x1="0" y1="68" x2="960" y2="68" stroke="${t.line}" stroke-width="1"/>
  <text x="56" y="42" fill="${t.ink}" font-family="${sans}" font-size="16" font-weight="700" letter-spacing="-0.4">${esc(t.sampleName)}</text>
  <text x="690" y="41" fill="${t.muted}" font-family="${sans}" font-size="13">Perkhidmatan</text>
  <text x="796" y="41" fill="${t.muted}" font-family="${sans}" font-size="13">Kadar</text>
  <rect x="850" y="20" width="54" height="28" rx="14" fill="${t.accent}"/>
  <text x="877" y="38" fill="#FFFFFF" font-family="${sans}" font-size="11" font-weight="600" text-anchor="middle">Mula</text>

  <!-- Left editorial column -->
  <text x="56" y="144" fill="${t.accent}" font-family="${mono}" font-size="11" font-weight="600" letter-spacing="2.2">${esc(t.tag)}</text>
  <text x="56" y="200" fill="${t.ink}" font-family="${sans}" font-size="40" font-weight="700" letter-spacing="-1.6">${esc(t.headline1)}</text>
  <text x="56" y="248" fill="${t.ink}" font-family="${sans}" font-size="40" font-weight="700" letter-spacing="-1.6">${esc(t.headline2)}</text>
  <text x="56" y="294" fill="${t.muted}" font-family="${sans}" font-size="15">${esc(t.subline)}</text>

  <rect x="56" y="334" width="176" height="44" rx="22" fill="${t.accent}"/>
  <text x="144" y="361" fill="#FFFFFF" font-family="${sans}" font-size="13" font-weight="600" text-anchor="middle">${esc(t.cta)}</text>

  <line x1="56" y1="436" x2="468" y2="436" stroke="${t.line}" stroke-width="1"/>
  <text x="56" y="476" fill="${t.ink}" font-family="${sans}" font-size="28" font-weight="700" letter-spacing="-1">${esc(t.kpiValue)}</text>
  <text x="56" y="502" fill="${t.muted}" font-family="${sans}" font-size="13">${esc(t.metricNote)}</text>
  <text x="56" y="534" fill="${t.accent}" font-family="${mono}" font-size="11">${esc(t.domain)}</text>

  <!-- Right structured ledger stack -->
  <text x="520" y="196" fill="${t.muted}" font-family="${mono}" font-size="10" letter-spacing="1.8">${esc(t.visualTag)}</text>
  ${rows}
`,
  );
}

function renderHospitalityBentoDesktop(t) {
  const menuRows = t.items
    .map((item, i) => {
      const y = 374 + i * 52;
      return `
  <line x1="56" y1="${y}" x2="492" y2="${y}" stroke="${t.line}" stroke-width="1"/>
  <text x="56" y="${y + 32}" fill="${t.ink}" font-family="${sans}" font-size="15" font-weight="600">${esc(item.title)}</text>
  <text x="492" y="${y + 32}" fill="${t.accent}" font-family="${mono}" font-size="12" font-weight="600" text-anchor="end">${esc(item.meta)}</text>`;
    })
    .join("");

  return wrapSvg(
    960,
    600,
    t.bg,
    `
  <line x1="0" y1="68" x2="960" y2="68" stroke="${t.line}" stroke-width="1"/>
  <text x="56" y="42" fill="${t.ink}" font-family="${sans}" font-size="16" font-weight="700" letter-spacing="-0.3">${esc(t.sampleName)}</text>
  <text x="688" y="41" fill="${t.muted}" font-family="${mono}" font-size="11" letter-spacing="1.2">PILIHAN</text>
  <text x="772" y="41" fill="${t.muted}" font-family="${mono}" font-size="11" letter-spacing="1.2">LOKASI</text>
  <rect x="836" y="20" width="68" height="28" rx="14" fill="${t.ink}"/>
  <text x="870" y="38" fill="#FFFFFF" font-family="${sans}" font-size="11" font-weight="600" text-anchor="middle">Tempah</text>

  <text x="56" y="128" fill="${t.accent}" font-family="${mono}" font-size="11" font-weight="600" letter-spacing="2.2">${esc(t.tag)}</text>
  <text x="56" y="180" fill="${t.ink}" font-family="${sans}" font-size="40" font-weight="700" letter-spacing="-1.6">${esc(t.headline1)}</text>
  <text x="56" y="226" fill="${t.ink}" font-family="${sans}" font-size="40" font-weight="700" letter-spacing="-1.6">${esc(t.headline2)}</text>
  <text x="56" y="264" fill="${t.muted}" font-family="${sans}" font-size="14">${esc(t.subline)}</text>

  <rect x="56" y="292" width="160" height="40" rx="20" fill="${t.accent}"/>
  <text x="136" y="317" fill="#FFFFFF" font-family="${sans}" font-size="13" font-weight="600" text-anchor="middle">${esc(t.cta)}</text>

  ${menuRows}

  <!-- Right Bento visual panel -->
  <rect x="536" y="106" width="368" height="320" fill="${t.panel}" stroke="${t.line}" stroke-width="1"/>
  <rect x="560" y="130" width="320" height="216" fill="${t.surface}"/>
  <rect x="588" y="160" width="120" height="156" fill="${t.accent}" opacity="0.22"/>
  <rect x="724" y="160" width="128" height="72" fill="${t.accent}"/>
  <rect x="724" y="244" width="128" height="72" fill="${t.ink}" opacity="0.1"/>
  <text x="560" y="378" fill="${t.ink}" font-family="${sans}" font-size="15" font-weight="700">${esc(t.visualLabel)}</text>
  <text x="560" y="400" fill="${t.muted}" font-family="${mono}" font-size="11">${esc(t.visualTag)}</text>

  <rect x="536" y="442" width="368" height="104" fill="#FFFFFF" stroke="${t.line}" stroke-width="1"/>
  <text x="560" y="478" fill="${t.muted}" font-family="${mono}" font-size="10" letter-spacing="1.6">STATUS &amp; TEMPAHAN</text>
  <text x="560" y="510" fill="${t.ink}" font-family="${sans}" font-size="16" font-weight="700">${esc(t.metricNote)}</text>
  <text x="880" y="510" fill="${t.accent}" font-family="${mono}" font-size="12" font-weight="600" text-anchor="end">${esc(t.kpiValue)}</text>
`,
  );
}

function renderMobile(t) {
  const dark = t.archetype === "dark-matte-bento";
  const bg = dark ? "#111111" : t.bg;
  const ink = dark ? "#EDEDED" : t.ink;
  const muted = dark ? "#A1A1AA" : t.muted;
  const line = dark ? "#27272A" : t.line;
  const card = dark ? "#171717" : "#FFFFFF";
  const headingFont = t.archetype === "serif-lookbook" ? serif : sans;

  const list = t.items
    .map((item, i) => {
      const y = 520 + i * 92;
      return `
  <rect x="24" y="${y}" width="342" height="76" fill="${card}" stroke="${line}" stroke-width="1"/>
  <text x="42" y="${y + 28}" fill="${t.accent}" font-family="${mono}" font-size="10" font-weight="600" letter-spacing="1.4">0${i + 1} · ${esc(item.meta)}</text>
  <text x="42" y="${y + 54}" fill="${ink}" font-family="${sans}" font-size="15" font-weight="600">${esc(item.title)}</text>`;
    })
    .join("");

  return wrapSvg(
    390,
    844,
    bg,
    `
  <line x1="0" y1="68" x2="390" y2="68" stroke="${line}" stroke-width="1"/>
  <text x="24" y="42" fill="${ink}" font-family="${headingFont}" font-size="16" font-weight="700">${esc(t.sampleName)}</text>
  <text x="366" y="42" fill="${muted}" font-family="${mono}" font-size="11" text-anchor="end">MENU</text>

  <text x="24" y="116" fill="${t.accent}" font-family="${mono}" font-size="10" font-weight="600" letter-spacing="2">${esc(t.tag)}</text>
  <text x="24" y="160" fill="${ink}" font-family="${headingFont}" font-size="30" font-weight="700" letter-spacing="-0.8">${esc(t.headline1)}</text>
  <text x="24" y="196" fill="${t.archetype === "serif-lookbook" ? t.accent : ink}" font-family="${headingFont}" font-size="30" font-weight="700" letter-spacing="-0.8">${esc(t.headline2)}</text>
  <text x="24" y="232" fill="${muted}" font-family="${sans}" font-size="13">${esc(t.subline.slice(0, 48))}</text>

  <rect x="24" y="262" width="168" height="42" rx="21" fill="${t.accent}"/>
  <text x="108" y="288" fill="#FFFFFF" font-family="${sans}" font-size="13" font-weight="600" text-anchor="middle">${esc(t.cta)}</text>

  <rect x="24" y="330" width="342" height="164" fill="${dark ? "#171717" : t.panel}" stroke="${line}" stroke-width="1"/>
  <text x="42" y="366" fill="${muted}" font-family="${mono}" font-size="10" letter-spacing="1.6">${esc(t.visualTag)}</text>
  <text x="42" y="416" fill="${ink}" font-family="${sans}" font-size="24" font-weight="700">${esc(t.kpiValue)}</text>
  <text x="42" y="446" fill="${muted}" font-family="${sans}" font-size="13">${esc(t.visualLabel)}</text>
  <text x="42" y="474" fill="${t.accent}" font-family="${mono}" font-size="11">${esc(t.domain)}</text>

  ${list}
`,
  );
}

const allTemplates = [
  {
    id: "minimal-clean",
    archetype: "editorial-split",
    sampleName: "Studio Senja",
    domain: "studiosenja.gosme.my",
    tag: "SERVIS PROFESIONAL",
    headline1: "Ruang kerja tenang",
    headline2: "untuk jenama anda.",
    subline: "Susun atur editorial lapang dengan tipografi jelas dan kontras matang.",
    cta: "Lihat Projek",
    visualTag: "STUDIO · KUALA LUMPUR",
    visualLabel: "Identiti & Strategi Jenama",
    kpiValue: "48+ Projek",
    metricNote: "Konsultasi terus bersama pengarah kreatif",
    items: [
      { title: "Identiti Visual & Garis Panduan", meta: "STRATEGI" },
      { title: "Reka Bentuk Laman Korporat", meta: "DIGITAL" },
      { title: "Sistem Kandungan & Editorial", meta: "KREATIF" },
    ],
    bg: "#F9F9F8",
    panel: "#FFFFFF",
    surface: "#F2F2EF",
    ink: "#18181B",
    muted: "#52525B",
    line: "#E4E4E0",
    accent: "#1D4ED8",
  },
  {
    id: "premium-luxury",
    archetype: "serif-lookbook",
    sampleName: "Maison Ara",
    domain: "maisonara.gosme.my",
    tag: "BUTIK & EKSKLUSIF",
    headline1: "Keanggunan yang",
    headline2: "kekal abadi.",
    subline: "Rekaan editorial berkelas dengan ruang nafas luas untuk jenama butik.",
    cta: "Terokai Koleksi",
    visualTag: "EDISI 2026",
    visualLabel: "Koleksi Atelier Musim Ini",
    kpiValue: "Edisi Terhad",
    metricNote: "Jahitan tangan & fabrik pilihan di Kuala Lumpur",
    items: [
      { title: "Busana Atelier Eksklusif", meta: "01" },
      { title: "Aksesori Kulit & Sutera", meta: "02" },
      { title: "Temujanji Butik Peribadi", meta: "03" },
    ],
    bg: "#F9F7F4",
    panel: "#F3EFE8",
    surface: "#E8E1D5",
    ink: "#18181B",
    muted: "#57534E",
    line: "#E4DDD3",
    accent: "#8C7044",
  },
  {
    id: "modern-commerce",
    archetype: "hospitality-bento",
    sampleName: "Kedai Raya",
    domain: "kedairaya.gosme.my",
    tag: "KEDAI & RUNCIT",
    headline1: "Barangan rumah",
    headline2: "pilihan setiap hari.",
    subline: "Katalog tersusun dengan spesifikasi jelas dan tempahan terus pantas.",
    cta: "Lihat Katalog",
    visualTag: "STOK TERKINI",
    visualLabel: "Pilihan Ruang Tamu & Dapur",
    kpiValue: "48 Jam",
    metricNote: "Penghantaran seluruh Semenanjung Malaysia",
    items: [
      { title: "Set Seramik Dapur Minimalis", meta: "RM129" },
      { title: "Lampu Meja Kayu Jati", meta: "RM185" },
      { title: "Tekstil Linen Organik", meta: "RM95" },
    ],
    bg: "#F9F9F8",
    panel: "#FFFFFF",
    surface: "#EFEFEB",
    ink: "#18181B",
    muted: "#52525B",
    line: "#E4E4E0",
    accent: "#1D4ED8",
  },
  {
    id: "corporate-pro",
    archetype: "stripe-ledger",
    sampleName: "Firma Atlas",
    domain: "firmaatlas.gosme.my",
    tag: "KORPORAT & PENASIHAT",
    headline1: "Struktur rasmi",
    headline2: "diyakini klien.",
    subline: "Profil korporat berwibawa untuk firma perunding dan syarikat tempatan.",
    cta: "Hubungi Firma",
    visualTag: "BIDANG KEPAKARAN",
    visualLabel: "Laporan & Rekod Pencapaian",
    kpiValue: "14 Tahun",
    metricNote: "Pengalaman khidmat nasihat korporat di Malaysia",
    items: [
      { title: "Penasihat Strategi & Operasi", meta: "KORPORAT" },
      { title: "Pematuhan & Tadbir Urus", meta: "AUDIT" },
      { title: "Pengurusan Risiko Perniagaan", meta: "PENASIHAT" },
    ],
    bg: "#F9F9F8",
    panel: "#FFFFFF",
    surface: "#F2F2EF",
    ink: "#18181B",
    muted: "#52525B",
    line: "#E2E2DE",
    accent: "#065F46",
  },
  {
    id: "food-restaurant",
    archetype: "hospitality-bento",
    sampleName: "Dapur Suria",
    domain: "dapursuria.gosme.my",
    tag: "MAKANAN & KAFE",
    headline1: "Rasa tempatan",
    headline2: "dimasak segar.",
    subline: "Paparan menu tandatangan, waktu operasi dan tempahan meja WhatsApp.",
    cta: "Lihat Menu",
    visualTag: "BUKA 8 PAGI – 10 MALAM",
    visualLabel: "Ruang Makan & Kopi Artisan",
    kpiValue: "4.9 ★",
    metricNote: "Tempahan meja & katering pejabat tersedia",
    items: [
      { title: "Nasi Lemak Ayam Berempah", meta: "RM18" },
      { title: "Laksa Johor Warisan", meta: "RM22" },
      { title: "Kopi Gula Melaka Ais", meta: "RM12" },
    ],
    bg: "#F9F8F6",
    panel: "#FFFFFF",
    surface: "#F2ECE6",
    ink: "#18181B",
    muted: "#57534E",
    line: "#E6DFD7",
    accent: "#C2410C",
  },
  {
    id: "creative-tech",
    archetype: "dark-matte-bento",
    sampleName: "Nadi Digital",
    domain: "nadidigital.gosme.my",
    tag: "AGENSI & TEKNOLOGI",
    headline1: "Produk digital,",
    headline2: "kejuruteraan tepat.",
    subline: "Bento moden untuk studio produk, pembangun sistem dan agensi digital.",
    cta: "Bincang Projek",
    visualTag: "PRESTASI SISTEM",
    visualLabel: "Arkitektur Web & Aplikasi",
    kpiValue: "99.98%",
    metricNote: "Masa aktif infrastruktur klien 2026",
    items: [
      { title: "Reka Bentuk Produk & UI", meta: "REKAAN" },
      { title: "Pembangunan Aplikasi Web", meta: "KOD" },
      { title: "Automasi & Integrasi API", meta: "SISTEM" },
    ],
    bg: "#111111",
    panel: "#171717",
    surface: "#1E1E1E",
    ink: "#EDEDED",
    muted: "#A1A1AA",
    line: "#27272A",
    accent: "#065F46",
  },
  {
    id: "klinik-kesihatan",
    archetype: "editorial-split",
    sampleName: "Klinik Mesra Damai",
    domain: "klinikmesra.gosme.my",
    tag: "KESIHATAN KELUARGA",
    headline1: "Penjagaan klinikal",
    headline2: "yang tenang & telus.",
    subline: "Maklumat rawatan, panel insurans dan temujanji WhatsApp dalam satu laman.",
    cta: "Buat Temujanji",
    visualTag: "BUKA SETIAP HARI",
    visualLabel: "Doktor Bertauliah & Panel Rasmi",
    kpiValue: "15+ Panel",
    metricNote: "Rawatan umum, ibu & anak serta saringan kesihatan",
    items: [
      { title: "Konsultasi Doktor & Rawatan Umum", meta: "WALK-IN" },
      { title: "Saringan Kesihatan & Vaksinasi", meta: "TEMUJANJI" },
      { title: "Senarai Panel Insurans & Korporat", meta: "AKTIF" },
    ],
    bg: "#F9F9F8",
    panel: "#FFFFFF",
    surface: "#EEF5F2",
    ink: "#18181B",
    muted: "#52525B",
    line: "#E1E7E4",
    accent: "#065F46",
  },
  {
    id: "salon-kecantikan",
    archetype: "serif-lookbook",
    sampleName: "D'Ayu Beauty Spa",
    domain: "dayuspa.gosme.my",
    tag: "SPA MUSLIMAH",
    headline1: "Rawatan tenang,",
    headline2: "seri wajah semula jadi.",
    subline: "Senarai pakej facial, aromaterapi dan solekan pengantin Muslimah.",
    cta: "Tempah Slot Spa",
    visualTag: "PRIVASI PENUH",
    visualLabel: "Bilik Rawatan Eksklusif Wanita",
    kpiValue: "100% Wanita",
    metricNote: "Terapis berpengalaman & produk organik terpilih",
    items: [
      { title: "Facial Hydra & Seri Wajah", meta: "RM140" },
      { title: "Urutan Aromaterapi Penuh", meta: "RM165" },
      { title: "Pakej Seri Pengantin", meta: "RM480" },
    ],
    bg: "#FAF8F7",
    panel: "#F5F0EE",
    surface: "#EBE2DF",
    ink: "#18181B",
    muted: "#57534E",
    line: "#E6DDD9",
    accent: "#9D4B5A",
  },
  {
    id: "bengkel-automotif",
    archetype: "dark-matte-bento",
    sampleName: "Bengkel Maju Jaya",
    domain: "bengkelmaju.gosme.my",
    tag: "AUTOMOTIF & SERVIS",
    headline1: "Servis kereta telus,",
    headline2: "tanpa caj tersembunyi.",
    subline: "Diagnostik komputer, servis berkala, aircond dan tayar untuk semua model.",
    cta: "Semak Pakej",
    visualTag: "WARANTI KERJA",
    visualLabel: "Pemeriksaan 24 Titik Percuma",
    kpiValue: "6 Bulan",
    metricNote: "Jaminan alat ganti & mutu kerja bengkel",
    items: [
      { title: "Servis Minyak Hitam & Penapis", meta: "RM168" },
      { title: "Diagnostik Enjin & Aircond", meta: "RM80" },
      { title: "Brek, Suspensi & Alignment", meta: "SEBUT HARGA" },
    ],
    bg: "#111111",
    panel: "#171717",
    surface: "#1E1E1E",
    ink: "#EDEDED",
    muted: "#A1A1AA",
    line: "#27272A",
    accent: "#C2410C",
  },
  {
    id: "hartanah-ejen",
    archetype: "stripe-ledger",
    sampleName: "Aset Prima Realty",
    domain: "asetprima.gosme.my",
    tag: "HARTANAH & PERUNDING",
    headline1: "Kediaman strategik",
    headline2: "mengikut bajet anda.",
    subline: "Senarai projek baharu, subsale terpilih dan semakan kelayakan pinjaman.",
    cta: "Lihat Unit",
    visualTag: "SENARAI PILIHAN 2026",
    visualLabel: "Projek Perumahan & Subsale",
    kpiValue: "120+ Unit",
    metricNote: "Perunding hartanah berdaftar REN di Lembah Klang",
    items: [
      { title: "Teres 2 Tingkat · Shah Alam", meta: "RM580K" },
      { title: "Kondominium Transit · Cheras", meta: "RM420K" },
      { title: "Semakan Kelayakan LPPSA & Bank", meta: "PERCUMA" },
    ],
    bg: "#F9F9F8",
    panel: "#FFFFFF",
    surface: "#F2F3F5",
    ink: "#18181B",
    muted: "#52525B",
    line: "#E2E4E8",
    accent: "#1D4ED8",
  },
  {
    id: "homestay-penginapan",
    archetype: "hospitality-bento",
    sampleName: "Villa Bayu Langkawi",
    domain: "villabayu.gosme.my",
    tag: "HOMESTAY & VILLA",
    headline1: "Percutian tenang",
    headline2: "berhampiran pantai.",
    subline: "Villa peribadi lengkap kolam renang, ruang BBQ dan semakan tarikh terus.",
    cta: "Semak Tarikh",
    visualTag: "4 BILIK · KOLAM PERIBADI",
    visualLabel: "Pemandangan Taman & Kolam",
    kpiValue: "RM450/mlm",
    metricNote: "Daftar masuk fleksibel · 5 minit ke Pantai Cenang",
    items: [
      { title: "Hari Biasa (Isnin – Khamis)", meta: "RM450" },
      { title: "Hujung Minggu & Cuti Sekolah", meta: "RM580" },
      { title: "Pakej 3 Hari 2 Malam Keluarga", meta: "RM1,050" },
    ],
    bg: "#F9F9F7",
    panel: "#FFFFFF",
    surface: "#ECF2EE",
    ink: "#18181B",
    muted: "#52525B",
    line: "#DFE5E0",
    accent: "#065F46",
  },
  {
    id: "tuisyen-pendidikan",
    archetype: "stripe-ledger",
    sampleName: "Akademi Cerdas",
    domain: "akademicerdas.gosme.my",
    tag: "PENDIDIKAN & TUISYEN",
    headline1: "Bimbingan fokus",
    headline2: "untuk prestasi pelajar.",
    subline: "Kelas saiz kecil, tutor berpengalaman dan jadual fleksibel SPM & UPKK.",
    cta: "Daftar Kelas",
    visualTag: "PROGRAM AKADEMIK",
    visualLabel: "Jadual & Modul Pengajian",
    kpiValue: "Maks 12",
    metricNote: "Pelajar setiap kelas untuk perhatian peribadi",
    items: [
      { title: "Teras Sekolah Rendah (Tahun 4–6)", meta: "RM140/BLN" },
      { title: "Intensif Menengah & SPM", meta: "RM180/BLN" },
      { title: "Kelas Mengaji & Fardu Ain", meta: "RM90/BLN" },
    ],
    bg: "#F9F9F8",
    panel: "#FFFFFF",
    surface: "#EFF3FA",
    ink: "#18181B",
    muted: "#52525B",
    line: "#E2E5EC",
    accent: "#1D4ED8",
  },
  {
    id: "katering-kenduri",
    archetype: "hospitality-bento",
    sampleName: "Selera Warisan",
    domain: "selerawarisan.gosme.my",
    tag: "KATERING & MAJLIS",
    headline1: "Sajian kenduri",
    headline2: "lengkap & tersusun.",
    subline: "Pakej perkahwinan, aqiqah dan katering korporat dengan sebut harga pantas.",
    cta: "Minta Sebut Harga",
    visualTag: "100 – 1,500 PAX",
    visualLabel: "Bufet Tradisi & Dekorasi Dewan",
    kpiValue: "Dari RM16",
    metricNote: "Termasuk pramusaji, peralatan & kanopi pilihan",
    items: [
      { title: "Pakej Walimatulurus Lengkap", meta: "RM18/PAX" },
      { title: "Katering Mesyuarat Korporat", meta: "RM22/PAX" },
      { title: "Pakej Aqiqah & Doa Selamat", meta: "RM16/PAX" },
    ],
    bg: "#FAF8F5",
    panel: "#FFFFFF",
    surface: "#F2EAE2",
    ink: "#18181B",
    muted: "#57534E",
    line: "#E6DDD4",
    accent: "#C2410C",
  },
  {
    id: "fesyen-muslimah",
    archetype: "serif-lookbook",
    sampleName: "Butik Seroja KL",
    domain: "butikseroja.gosme.my",
    tag: "FESYEN MUSLIMAH",
    headline1: "Potongan sopan,",
    headline2: "gaya moden harian.",
    subline: "Koleksi baju kurung, tudung eksklusif dan busana perayaan tempatan.",
    cta: "Lihat Lookbook",
    visualTag: "KOLEKSI RAYA 2026",
    visualLabel: "Siri Kurung & Shawl Sutera",
    kpiValue: "XS – 3XL",
    metricNote: "Fabrik selesa cuaca Malaysia · Pos setiap hari",
    items: [
      { title: "Kurung Moden Seroja", meta: "RM219" },
      { title: "Shawl Chiffon Pleated", meta: "RM59" },
      { title: "Set Keluarga Sedondon", meta: "RM490" },
    ],
    bg: "#FAF8F7",
    panel: "#F5EFF1",
    surface: "#EADEE3",
    ink: "#18181B",
    muted: "#57534E",
    line: "#E7DCE0",
    accent: "#7E2252",
  },
  {
    id: "gim-kecergasan",
    archetype: "dark-matte-bento",
    sampleName: "Pulse Fitness",
    domain: "pulsefitness.gosme.my",
    tag: "KECERGASAN & STUDIO",
    headline1: "Latihan tersusun,",
    headline2: "hasil konsisten.",
    subline: "Studio kecergasan moden, jurulatih bertauliah dan jadual kelas harian.",
    cta: "Pas Percubaan",
    visualTag: "JADUAL MINGGUAN",
    visualLabel: "Zon Beban & Studio Kelas",
    kpiValue: "24 Sesi",
    metricNote: "Kelas berkumpulan HIIT, kekuatan & mobiliti setiap minggu",
    items: [
      { title: "Keahlian Akses Penuh", meta: "RM139/BLN" },
      { title: "Sesi Jurulatih Peribadi", meta: "1-ON-1" },
      { title: "Kelas Berkumpulan Harian", meta: "TERMASUK" },
    ],
    bg: "#111111",
    panel: "#171717",
    surface: "#1E1E1E",
    ink: "#EDEDED",
    muted: "#A1A1AA",
    line: "#27272A",
    accent: "#065F46",
  },
  {
    id: "servis-aircond",
    archetype: "stripe-ledger",
    sampleName: "SejukPro Servis",
    domain: "sejukpro.gosme.my",
    tag: "SERVIS RUMAH",
    headline1: "Servis aircond &",
    headline2: "elektrik hari sama.",
    subline: "Kadar harga tetap sebelum kerja dimulakan di seluruh Lembah Klang.",
    cta: "Tempah Juruteknik",
    visualTag: "KADAR TELUS",
    visualLabel: "Liputan KL, Selangor & Putrajaya",
    kpiValue: "30 Hari",
    metricNote: "Waranti kebocoran & mutu kerja servis",
    items: [
      { title: "Cuci Chemical Overhaul (1.0–1.5HP)", meta: "RM130" },
      { title: "Pemasangan Unit Baharu", meta: "RM250" },
      { title: "Pemeriksaan & Tambah Gas", meta: "RM90" },
    ],
    bg: "#F9F9F8",
    panel: "#FFFFFF",
    surface: "#EEF4F8",
    ink: "#18181B",
    muted: "#52525B",
    line: "#DFE6EC",
    accent: "#0369A1",
  },
  {
    id: "guaman-akaun",
    archetype: "editorial-split",
    sampleName: "Tetuan Azman & Rakan",
    domain: "azmanrakan.gosme.my",
    tag: "GUAMAN & PERAKAUNAN",
    headline1: "Nasihat perundangan",
    headline2: "yang teliti & sulit.",
    subline: "Firma guaman korporat, kontrak komersial, cukai syarikat dan audit.",
    cta: "Jadual Konsultasi",
    visualTag: "BERDAFTAR · MALAYSIA",
    visualLabel: "Profil Rakan Kongsi & Amalan",
    kpiValue: "18 Tahun",
    metricNote: "Mengendalikan kes komersial, hartanah & pematuhan",
    items: [
      { title: "Perjanjian Komersial & Korporat", meta: "GUAMAN" },
      { title: "Perakaunan & Pemfailan Cukai", meta: "CUKAI" },
      { title: "Urusan Hartanah & Pusaka", meta: "SIVIL" },
    ],
    bg: "#F9F8F6",
    panel: "#FFFFFF",
    surface: "#F2EFE9",
    ink: "#18181B",
    muted: "#57534E",
    line: "#E4DFD6",
    accent: "#8C6239",
  },
  {
    id: "pelancongan-umrah",
    archetype: "editorial-split",
    sampleName: "Safa Travel",
    domain: "safatravel.gosme.my",
    tag: "UMRAH & PELANCONGAN",
    headline1: "Perjalanan ibadah",
    headline2: "dengan bimbingan penuh.",
    subline: "Jadual pelepasan rasmi, hotel berhampiran dan mutawwif berpengalaman.",
    cta: "Lihat Jadual",
    visualTag: "LESEN KPK/LN",
    visualLabel: "Itinerari & Penginapan Rasmi",
    kpiValue: "12H 10M",
    metricNote: "Penerbangan terus & bimbingan ibadah sebelum berangkat",
    items: [
      { title: "Pakej Umrah Ekonomi & Selesa", meta: "RM7,990" },
      { title: "Umrah Ziarah Turki & Taif", meta: "RM9,490" },
      { title: "Lawatan Keluarga Mesra Muslim", meta: "BERKUMPULAN" },
    ],
    bg: "#F9F9F8",
    panel: "#FFFFFF",
    surface: "#EDF5F1",
    ink: "#18181B",
    muted: "#52525B",
    line: "#DFE7E3",
    accent: "#065F46",
  },
  {
    id: "kedai-bunga",
    archetype: "serif-lookbook",
    sampleName: "Mekar Flora",
    domain: "mekarflora.gosme.my",
    tag: "FLORIS & HADIAH",
    headline1: "Gubahan segar",
    headline2: "untuk setiap ucapan.",
    subline: "Jambangan bunga harian, hamper konvokesyen dan penghantaran hari sama.",
    cta: "Pesan Gubahan",
    visualTag: "HANTAR HARI SAMA",
    visualLabel: "Studio Gubahan Bunga Segar",
    kpiValue: "3 Jam",
    metricNote: "Penghantaran sekitar Lembah Klang dengan kad ucapan",
    items: [
      { title: "Jambangan Mawar & Eukaliptus", meta: "RM120" },
      { title: "Kotak Hadiah Konvokesyen", meta: "RM145" },
      { title: "Hiasan Meja & Majlis Kecil", meta: "CUSTOM" },
    ],
    bg: "#FAF8F6",
    panel: "#F5F0EB",
    surface: "#EBE2D9",
    ink: "#18181B",
    muted: "#57534E",
    line: "#E6DDD5",
    accent: "#B45309",
  },
  {
    id: "fotografi-kreatif",
    archetype: "dark-matte-bento",
    sampleName: "Lensa Momen",
    domain: "lensamomen.gosme.my",
    tag: "FOTOGRAFI & MEDIA",
    headline1: "Rakaman jujur,",
    headline2: "bingkai kekal abadi.",
    subline: "Portfolio fotografi perkahwinan, potret korporat dan visual produk.",
    cta: "Semak Tarikh",
    visualTag: "PORTFOLIO 2026",
    visualLabel: "Arkib Editorial & Perkahwinan",
    kpiValue: "14 Hari",
    metricNote: "Penghantaran galeri digital resolusi penuh",
    items: [
      { title: "Liputan Majlis Perkahwinan", meta: "RM2,400" },
      { title: "Fotografi Produk & Katalog", meta: "RM850" },
      { title: "Potret Korporat & Acara", meta: "RM1,200" },
    ],
    bg: "#111111",
    panel: "#171717",
    surface: "#1E1E1E",
    ink: "#EDEDED",
    muted: "#A1A1AA",
    line: "#27272A",
    accent: "#C2410C",
  },
];

function renderDesktop(t) {
  switch (t.archetype) {
    case "dark-matte-bento":
      return renderDarkMatteBentoDesktop(t);
    case "serif-lookbook":
      return renderSerifLookbookDesktop(t);
    case "stripe-ledger":
      return renderStripeLedgerDesktop(t);
    case "hospitality-bento":
      return renderHospitalityBentoDesktop(t);
    default:
      return renderEditorialSplitDesktop(t);
  }
}

const outputDir = fileURLToPath(new URL("../public/templates/", import.meta.url));
fs.mkdirSync(outputDir, { recursive: true });

let count = 0;
for (const tpl of allTemplates) {
  fs.writeFileSync(path.join(outputDir, `${tpl.id}-desktop.svg`), renderDesktop(tpl));
  fs.writeFileSync(path.join(outputDir, `${tpl.id}-mobile.svg`), renderMobile(tpl));
  count += 2;
}

console.log(`Wrote ${count} editorial template previews (${allTemplates.length} templates).`);
