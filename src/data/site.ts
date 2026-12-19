import { saasBridgeFromEnv } from "../lib/saasBridge.ts";

const siteUrl = (import.meta.env.VITE_SITE_URL?.trim() || "https://gosme.my").replace(
  /\/$/,
  "",
);

const saasEnv = import.meta.env;
const saasBaseOverride =
  typeof saasEnv.VITE_SAAS_APP_BASE_URL === "string" && saasEnv.VITE_SAAS_APP_BASE_URL.trim() !== ""
    ? saasEnv
    : { ...saasEnv, VITE_SAAS_APP_BASE_URL: siteUrl };
const saasBridge = saasBridgeFromEnv(saasBaseOverride);

export const site = {
  name: "gosme.my",
  url: siteUrl,
  locale: "ms-MY",
  ogLocale: "ms_MY",
  year: 2026,
  description:
    "Bina website profesional dengan AI untuk perniagaan Malaysia — tanpa kod. Daftar, pilih templat dan terbitkan laman web perniagaan anda di gosme.my.",
  footerDescription:
    "Platform AI Website Builder untuk individu dan perniagaan kecil di Malaysia. Bina, sunting dan terbitkan laman web profesional di gosme.my.",
  marketingNotice: saasBridge.live
    ? "Daftar akaun Starter RM0 di gosme.my untuk mula membina laman web perniagaan anda bersama AI."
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
