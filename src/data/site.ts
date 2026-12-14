import { saasBridgeFromEnv } from "../lib/saasBridge.ts";

const siteUrl = (import.meta.env.VITE_SITE_URL?.trim() || "https://vividworks.my").replace(
  /\/$/,
  "",
);

const saasEnv = import.meta.env;
const saasBaseOverride =
  typeof saasEnv.VITE_SAAS_APP_BASE_URL === "string" && saasEnv.VITE_SAAS_APP_BASE_URL.trim() !== ""
    ? saasEnv
    : siteUrl.includes("vividworks.my")
      ? { ...saasEnv, VITE_SAAS_APP_BASE_URL: "https://gosme.my" }
      : saasEnv;
const saasBridge = saasBridgeFromEnv(saasBaseOverride);

export const site = {
  name: "vividworks.my",
  url: siteUrl,
  locale: "ms-MY",
  ogLocale: "ms_MY",
  year: 2026,
  description:
    "Bina website profesional dengan AI untuk perniagaan Malaysia — tanpa kod. Laman ini memaparkan arah produk vividworks.my; daftar dan bina laman di gosme.my apabila disambungkan.",
  footerDescription:
    "Platform AI Website Builder untuk individu dan perniagaan kecil di Malaysia. Laman ini ialah laman pemasaran VividWorks; aplikasi pelanggan GOSME di gosme.my.",
  marketingNotice: saasBridge.live
    ? "Butang daftar dan bina website membawa anda ke gosme.my (aplikasi GOSME). API identiti kekal di api.vividworks.my."
    : "Pembina website AI, editor visual dan penerbitan belum dibuka. Butang daftar atau bina website membawa ke halaman Akan Datang sehingga platform disepadukan.",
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