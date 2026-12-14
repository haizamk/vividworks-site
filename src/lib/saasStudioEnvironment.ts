import { laravelIdentityApiBase } from "./identityApi.ts";

function laravelApiHostname(): string {
  const raw = import.meta.env?.VITE_LARAVEL_API_URL;
  if (typeof raw !== "string" || raw.trim() === "") return "";
  try {
    return new URL(raw.trim()).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isStagingLaravelApi(): boolean {
  return laravelApiHostname().includes("api-staging");
}

export function isProductionLaravelApi(): boolean {
  return laravelApiHostname() === "api.vividworks.my";
}

/** Set at build time when production API has W1 forwarding ON (Mode A). */
export function isProductionW1Enabled(): boolean {
  const flag = import.meta.env?.VITE_PROD_W1_ENABLED;
  return flag === true || flag === "true" || flag === "1";
}

/** Human label for studio chrome when Sanctum + API base are active. */
export function studioApiEnvironmentLabel(): string {
  if (isProductionLaravelApi()) return "Studio production";
  if (isStagingLaravelApi()) return "Studio staging";
  if (laravelIdentityApiBase().length > 0) return "Studio API";
  return "Studio demo";
}

export function studioSeoDescriptionWhenAuthenticated(): string {
  if (isProductionLaravelApi() && isProductionW1Enabled()) {
    return "Studio GOSME production: projek, penjanaan AI (W1), terbitan dan tetapan akaun daripada API production.";
  }
  if (isProductionLaravelApi()) {
    return "Studio GOSME production: projek, terbitan dan tetapan akaun daripada API production. Penjanaan AI design (W1) belum dihidupkan pada production — gunakan staging untuk SiteSpec AI atau terbitkan kandungan sedia ada.";
  }
  if (isStagingLaravelApi()) {
    return "Studio SaaS staging: status projek dan penjanaan datang daripada API staging (W1). Kanvas editor dan sesetengah menu masih pratonton tempatan.";
  }
  return "Studio SaaS: status projek dan penjanaan datang daripada API. Kanvas editor dan sesetengah menu masih pratonton tempatan.";
}

export function projectsListIntro(): string {
  if (isProductionLaravelApi()) {
    return "Projek daripada API production — pilih untuk editor dan terbitan URL.";
  }
  if (isStagingLaravelApi()) {
    return "Projek daripada API staging — pilih untuk terus ke editor.";
  }
  return "Projek daripada API — pilih untuk terus ke editor.";
}

export function generationInvokingLabel(): string {
  if (isProductionLaravelApi() && !isProductionW1Enabled()) {
    return "Penjanaan AI pada production belum tersedia (launch Mode B). SiteSpec AI: gunakan API staging; terbitan URL production kekal untuk kandungan sedia ada.";
  }
  if (isProductionLaravelApi()) {
    return "Penjanaan sedang diproses oleh API production (W1).";
  }
  return "Penjanaan sedang diproses oleh API staging (W1).";
}

export function wizardSeoDescription(apiConfigured: boolean): string {
  if (!apiConfigured) {
    return "Empat langkah untuk templat, palet, seksyen dan WhatsApp. Konfigurasi API diperlukan untuk penjanaan pada pelayan.";
  }
  if (isProductionLaravelApi() && isProductionW1Enabled()) {
    return "Wizard empat langkah: templat, palet, seksyen dan WhatsApp. Langkah terakhir mencipta projek dan memulakan penjanaan AI melalui API production (W1).";
  }
  if (isProductionLaravelApi()) {
    return "Wizard empat langkah: templat, palet, seksyen dan WhatsApp. Langkah terakhir mencipta projek pada production; penjanaan AI design tidak dihantar ke W1 pada production (Mode B).";
  }
  return "Wizard empat langkah: templat, palet, seksyen dan WhatsApp. Langkah terakhir mencipta projek dan memulakan penjanaan melalui API staging.";
}