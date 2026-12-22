import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Footer as FrontFooter } from "../../frontpage/Footer.tsx";
import { Navbar } from "../../frontpage/Navbar.tsx";
import { useRouteScroll } from "../../hooks/useRouteScroll.ts";
import { PromoAnnouncementBar } from "../marketing/PromoAnnouncementBar.tsx";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";
import { RouteFallback } from "./RouteFallback.tsx";

const MARKETING_PATHS = new Set([
  "/", "/pricing", "/templates", "/how-it-works", "/faq", "/contact",
  "/privacy", "/terms", "/akan-datang",
]);

export function RootLayout() {
  useRouteScroll();
  const { pathname } = useLocation();
  const marketingPage = MARKETING_PATHS.has(pathname) || (!pathname.startsWith("/studio") && !["/login", "/register", "/verify-email", "/forgot-password", "/reset-password"].includes(pathname));

  return (
    <div className={marketingPage ? "gosme-marketing-shell flex min-h-screen flex-col bg-[#f3f7ff]" : "flex min-h-screen flex-col bg-white"}>
      <a className="skip-link" href="#kandungan">Langkau ke kandungan</a>
      <PromoAnnouncementBar />
      {marketingPage ? <Navbar /> : <Header />}
      <main id="kandungan" tabIndex={-1} className="flex-1">
        <Suspense fallback={<RouteFallback />}><Outlet /></Suspense>
      </main>
      {marketingPage ? <FrontFooter /> : <Footer />}
    </div>
  );
}
