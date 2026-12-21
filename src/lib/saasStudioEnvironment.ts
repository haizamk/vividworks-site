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
  if (isProductionLaravelApi()) return "GOSME Studio";
  if (isStagingLaravelApi()) return "GOSME Studio (Ujian)";
  if (laravelIdentityApiBase().length > 0) return "GOSME Studio";
  return "GOSME Studio · Demo";
}

export function studioSeoDescriptionWhenAuthenticated(): string {
  return "GOSME Studio: urus laman web, penjanaan reka bentuk AI, terbitan dan tetapan akaun anda.";
}

export function projectsListIntro(): string {
  return "Pilih laman web anda untuk membuka editor atau melihat pratonton.";
}

export function generationInvokingLabel(): string {
  if (isProductionLaravelApi() && !isProductionW1Enabled()) {
    return "Penjanaan AI sedang diselenggara buat sementara waktu. Anda masih boleh menyunting dan menerbitkan laman sedia ada.";
  }
  return "Reka bentuk laman web anda sedang dijana.";
}

export function wizardSeoDescription(apiConfigured: boolean): string {
  if (!apiConfigured) {
    return "Empat langkah mudah untuk memilih templat, warna, seksyen dan WhatsApp.";
  }
  return "Wizard empat langkah mudah untuk membina laman web perniagaan anda bersama GOSME.";
}

/** Subtitle under wizard H1 when API is configured. */
export function wizardIntroParagraph(apiConfigured: boolean): string {
  if (!apiConfigured) {
    return "Langkah pratonton untuk mencuba pembinaan laman web.";
  }
  return "Lengkapkan maklumat di bawah untuk menjana reka bentuk laman web perniagaan anda secara automatik.";
}

export type WizardApiBanner = {
  label: string;
  body: string;
};

/** Info banner label + body on wizard when API is configured. */
export function wizardApiInfoBanner(): WizardApiBanner {
  if (isProductionLaravelApi() && !isProductionW1Enabled()) {
    return {
      label: "Makluman",
      body: "Penjanaan AI sedang diselenggara buat sementara waktu. Draf dan tetapan laman anda tetap disimpan.",
    };
  }
  return {
    label: "",
    body: "",
  };
}

/** Malay-friendly copy for free-plan quota errors from Laravel. */
export function formatEntitlementApiMessage(message: string, fieldErrors: Record<string, string[] | string | undefined>): string {
  const rawQuota = fieldErrors["quota.generation"];
  const quota = Array.isArray(rawQuota) ? rawQuota[0] : rawQuota;
  if (typeof quota === "string" && quota.trim().length > 0) {
    if (/quota has been reached|kuota/i.test(quota)) {
      return "Kuota penjanaan reka bentuk pelan Starter telah digunakan (1 laman setiap akaun). Sila naik taraf ke Pelan Grow untuk membina laman baharu.";
    }
    return quota;
  }
  const rawPageCount = fieldErrors.page_count;
  const pageCount = Array.isArray(rawPageCount) ? rawPageCount[0] : rawPageCount;
  if (pageCount) {
    return "Bilangan halaman untuk pelan percuma mestilah antara 1 dan 3.";
  }
  return message;
}