import { saasBridgeFromEnv } from "../lib/saasBridge.ts";
import { gosmeMarketingBaseUrl, resolveAppSurface } from "../lib/surfaceMode.ts";

const activeSurface = resolveAppSurface();
const defaultSiteUrl =
  activeSurface === "gosme_studio"
    ? "https://app.gosme.my"
    : activeSurface === "corporate"
      ? "https://vividworks.my"
      : "https://gosme.my";

const siteUrl = (import.meta.env.VITE_SITE_URL?.trim() || defaultSiteUrl).replace(/\/$/, "");
const marketingUrl = gosmeMarketingBaseUrl();

const saasEnv = import.meta.env;
const defaultSaasAppBase =
  activeSurface === "gosme_marketing" || activeSurface === "gosme_studio"
    ? "https://app.gosme.my"
    : siteUrl;

const saasBaseOverride =
  typeof saasEnv.VITE_SAAS_APP_BASE_URL === "string" && saasEnv.VITE_SAAS_APP_BASE_URL.trim() !== ""
    ? saasEnv
    : { ...saasEnv, VITE_SAAS_APP_BASE_URL: defaultSaasAppBase };
const saasAppBase = (saasBaseOverride.VITE_SAAS_APP_BASE_URL?.trim() || defaultSaasAppBase).replace(/\/$/, "");
const saasBridge = saasBridgeFromEnv(saasBaseOverride);

export const site = {
  name: activeSurface === "gosme_studio" ? "GOSME Studio" : "gosme.my",
  url: siteUrl,
  marketingUrl,
  studioBillingUrl: `${saasAppBase}/studio/langganan`,
  locale: "ms-MY",
  ogLocale: "ms_MY",
  year: 2026,
  description:
    "Bina website profesional dengan AI untuk perniagaan Malaysia — tanpa kod. Daftar, pilih templat dan terbitkan laman web perniagaan anda di gosme.my.",
  footerDescription:
    "Platform AI Website Builder untuk individu dan perniagaan kecil di Malaysia. Bina, sunting dan terbitkan laman web profesional di gosme.my.",
  marketingNotice: saasBridge.live
    ? "Daftar akaun Starter RM0 di GOSME untuk mula membina laman web perniagaan anda bersama AI."
    : "Pembina website AI, editor visual dan penerbitan sedang disiapkan. Butang daftar atau bina website membawa ke halaman Akan Datang sehingga dibuka.",
  contact: {
    email: import.meta.env.VITE_CONTACT_EMAIL?.trim() || "",
    phone: "",
    address: "",
  },
  future: {
    loginUrl: saasBridge.loginUrl,
    registerUrl: saasBridge.registerUrl,
    editorUrl: saasBridge.editorUrl,
  },
  saasBridgeLive: saasBridge.live,
} as const;

export function isSaasBridgeLive(): boolean {
  return site.saasBridgeLive;
}

export const navigation = [
  { label: "Utama", href: "/" },
  { label: "Pakej", href: "/pricing" },
  { label: "Template", href: "/templates" },
  { label: "Cara Kerja", href: "/how-it-works" },
  { label: "Soalan Lazim", href: "/faq" },
  { label: "Hubungi Kami", href: "/contact" },
] as const;

export const legalLinks = [
  { label: "Dasar Privasi", href: "/privacy" },
  { label: "Terma Perkhidmatan", href: "/terms" },
] as const;

export function absoluteUrl(path = "/"): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
}
