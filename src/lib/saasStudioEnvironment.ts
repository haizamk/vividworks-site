import { laravelIdentityApiBase } from "./identityApi.ts";

function viteEnvString(key: string): string {
  const fromVite = (import.meta.env as Record<string, unknown> | undefined)?.[key];
  if (typeof fromVite === "string" && fromVite.trim() !== "") return fromVite.trim();
  const nodeEnv = (
    globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.[key]?.trim();
  return nodeEnv ?? "";
}

function laravelApiHostname(): string {
  const raw = viteEnvString("VITE_LARAVEL_API_URL");
  if (raw === "") return "";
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
  const flag = viteEnvString("VITE_PROD_W1_ENABLED");
  return flag === "true" || flag === "1";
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

/** Subtitle under wizard H1 when API is configured. */
export function wizardIntroParagraph(apiConfigured: boolean): string {
  if (!apiConfigured) {
    return "Langkah demo. Konfigurasi API diperlukan untuk aliran sebenar.";
  }
  if (isProductionLaravelApi() && isProductionW1Enabled()) {
    return "Langkah terakhir mencipta projek melalui API production dan memulakan penjanaan reka bentuk (W1).";
  }
  if (isProductionLaravelApi()) {
    return "Langkah terakhir mencipta projek pada API production; penjanaan AI design tidak dihantar ke W1 (Mode B).";
  }
  return "Langkah terakhir mencipta projek melalui API staging dan memulakan penjanaan reka bentuk (W1).";
}

export type WizardApiBanner = {
  label: string;
  body: string;
};

/** Info banner label + body on wizard when API is configured. */
export function wizardApiInfoBanner(): WizardApiBanner {
  if (isProductionLaravelApi() && isProductionW1Enabled()) {
    return {
      label: "API production (W1).",
      body: "Langkah terakhir mencipta projek dan memulakan penjanaan reka bentuk pada pelayan production. Pratonton di sebelah kanan kekal pada pelayar anda.",
    };
  }
  if (isProductionLaravelApi()) {
    return {
      label: "API production (Mode B).",
      body: "Projek disimpan pada production; penjanaan AI tidak dihantar ke W1. Gunakan staging untuk SiteSpec AI atau terbitkan kandungan sedia ada.",
    };
  }
  if (isStagingLaravelApi()) {
    return {
      label: "API staging.",
      body: "Langkah terakhir mencipta projek dan memulakan penjanaan reka bentuk pada pelayan staging. Pratonton di sebelah kanan kekal pada pelayar anda.",
    };
  }
  return {
    label: "API.",
    body: "Langkah terakhir mencipta projek dan memulakan penjanaan. Pratonton di sebelah kanan kekal pada pelayar anda.",
  };
}

/** Malay-friendly copy for free-plan quota errors from Laravel. */
export function formatEntitlementApiMessage(message: string, fieldErrors: Record<string, string[] | undefined>): string {
  const quota = fieldErrors["quota.generation"]?.[0];
  if (quota) {
    if (/quota has been reached/i.test(quota)) {
      return "Kuota penjanaan reka bentuk pelan percuma telah digunakan (1 setiap akaun). Naik taraf pelan atau hubungi sokongan untuk bantuan.";
    }
    return quota;
  }
  const pageCount = fieldErrors.page_count?.[0];
  if (pageCount) {
    return "Bilangan halaman untuk pelan percuma mestilah antara 1 dan 3.";
  }
  return message;
}