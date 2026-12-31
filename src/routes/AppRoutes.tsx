import { lazy, useEffect, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { RequireAuth } from "../components/auth/RequireAuth.tsx";
import { RootLayout } from "../components/layout/RootLayout.tsx";
import { getAuthSession } from "../lib/authSession.ts";
import {
  buildExternalSurfaceUrl,
  gosmeMarketingBaseUrl,
  gosmeStudioBaseUrl,
  resolveAppSurface,
} from "../lib/surfaceMode.ts";
import { HomePage } from "../pages/HomePage.tsx";

const PricingPage = lazy(() => import("../pages/PricingPage.tsx"));
const ComparePlansPage = lazy(() => import("../pages/ComparePlansPage.tsx"));
const GosmeSuitePage = lazy(() => import("../pages/GosmeSuitePage.tsx"));
const TemplatesPage = lazy(() => import("../pages/TemplatesPage.tsx"));
const HowItWorksPage = lazy(() => import("../pages/HowItWorksPage.tsx"));
const FaqPage = lazy(() => import("../pages/FaqPage.tsx"));
const ContactPage = lazy(() => import("../pages/ContactPage.tsx"));
const PrivacyPage = lazy(() => import("../pages/PrivacyPage.tsx"));
const TermsPage = lazy(() => import("../pages/TermsPage.tsx"));
const ComingSoonPage = lazy(() => import("../pages/ComingSoonPage.tsx"));
const ForgotPasswordPage = lazy(() => import("../pages/ForgotPasswordPage.tsx"));
const ResetPasswordPage = lazy(() => import("../pages/ResetPasswordPage.tsx"));
const LoginPage = lazy(() => import("../pages/LoginPage.tsx"));
const RegisterPage = lazy(() => import("../pages/RegisterPage.tsx"));
const VerifyEmailPage = lazy(() => import("../pages/VerifyEmailPage.tsx"));
const WizardPage = lazy(() => import("../pages/WizardPage.tsx"));
const DemoEditorPage = lazy(() => import("../pages/DemoEditorPage.tsx"));
const KedaiDemoPage = lazy(() => import("../pages/KedaiDemoPage.tsx"));
const KedaiPublicPage = lazy(() => import("../pages/KedaiPublicPage.tsx"));
const SajianDemoPage = lazy(() => import("../pages/SajianDemoPage.tsx"));
const SajianPublicPage = lazy(() => import("../pages/SajianPublicPage.tsx"));
const StayLokaDemoPage = lazy(() => import("../pages/StayLokaDemoPage.tsx"));
const StayLokaPublicPage = lazy(() => import("../pages/StayLokaPublicPage.tsx"));
const ServisLokaDemoPage = lazy(() => import("../pages/ServisLokaDemoPage.tsx"));
const ServisLokaPublicPage = lazy(() => import("../pages/ServisLokaPublicPage.tsx"));
const AutoProDemoPage = lazy(() => import("../pages/AutoProDemoPage.tsx"));
const AutoProPublicPage = lazy(() => import("../pages/AutoProPublicPage.tsx"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage.tsx"));

const DashboardPage = lazy(() =>
  import("../stitch/studio/DashboardPage.tsx").then((module) => ({ default: module.DashboardPage })),
);
const SitesPage = lazy(() =>
  import("../stitch/studio/SitesPage.tsx").then((module) => ({ default: module.SitesPage })),
);
const EditorPage = lazy(() =>
  import("../stitch/studio/EditorPage.tsx").then((module) => ({ default: module.EditorPage })),
);
const AiPage = lazy(() =>
  import("../stitch/studio/AiPage.tsx").then((module) => ({ default: module.AiPage })),
);
const MediaPage = lazy(() =>
  import("../stitch/studio/MediaPage.tsx").then((module) => ({ default: module.MediaPage })),
);
const AnalyticsPage = lazy(() =>
  import("../stitch/studio/AnalyticsPage.tsx").then((module) => ({ default: module.AnalyticsPage })),
);
const HostingUsagePage = lazy(() =>
  import("../stitch/studio/HostingUsagePage.tsx").then((module) => ({ default: module.HostingUsagePage })),
);
const DatabasesPage = lazy(() =>
  import("../stitch/studio/DatabasesPage.tsx").then((module) => ({ default: module.DatabasesPage })),
);
const DomainsPage = lazy(() =>
  import("../stitch/studio/DomainsPage.tsx").then((module) => ({ default: module.DomainsPage })),
);
const CommercePage = lazy(() =>
  import("../stitch/studio/CommercePage.tsx").then((module) => ({ default: module.CommercePage })),
);
const StayLokaPage = lazy(() =>
  import("../stitch/studio/StayLokaPage.tsx").then((module) => ({ default: module.StayLokaPage })),
);
const ServisLokaPage = lazy(() =>
  import("../stitch/studio/ServisLokaPage.tsx").then((module) => ({ default: module.ServisLokaPage })),
);
const AutoProPage = lazy(() =>
  import("../stitch/studio/AutoProPage.tsx").then((module) => ({ default: module.AutoProPage })),
);
const WhatsAppPage = lazy(() =>
  import("../stitch/studio/WhatsAppPage.tsx").then((module) => ({ default: module.WhatsAppPage })),
);
const BillingPage = lazy(() =>
  import("../stitch/studio/BillingPage.tsx").then((module) => ({ default: module.BillingPage })),
);
const SettingsPage = lazy(() =>
  import("../stitch/studio/SettingsPage.tsx").then((module) => ({ default: module.SettingsPage })),
);
const TicketsPage = lazy(() =>
  import("../stitch/studio/TicketsPage.tsx").then((module) => ({ default: module.TicketsPage })),
);
const GenerationPreviewPage = lazy(() => import("../pages/GenerationPreviewPage.tsx"));

function withAuth(element: ReactNode) {
  return <RequireAuth>{element}</RequireAuth>;
}

/**
 * Preserves full pathname + query string (`?paypal=return`, `?token=...&email=...`, `?templat=...`)
 * and hash when redirecting across `gosme.my` <-> `app.gosme.my`.
 */
function ExternalSurfaceRedirect({ targetBase }: { targetBase: string }) {
  const location = useLocation();
  const destination = buildExternalSurfaceUrl(
    targetBase,
    location.pathname,
    location.search,
    location.hash,
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.location.replace(destination);
    }
  }, [destination]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-6 text-sm text-muted">
      <p>
        Mengalihkan ke{" "}
        <a href={destination} className="font-semibold text-gosme underline">
          {destination}
        </a>
        …
      </p>
    </div>
  );
}

/**
 * On `https://app.gosme.my/`, root `/` does not duplicate marketing landing copy;
 * it routes authenticated users into Studio and guests to `/login`.
 */
function StudioRootEntry() {
  const session = getAuthSession();
  if (!session?.token) {
    return <Navigate to="/login" replace />;
  }
  if (!session.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }
  return <Navigate to="/studio" replace />;
}

export function AppRoutes() {
  const surface = resolveAppSurface();
  const studioBase = gosmeStudioBaseUrl();
  const marketingBase = gosmeMarketingBaseUrl();

  // Surface 0: GOSME Demo Editor (`https://demo.gosme.my`) — client-side only, zero auth, zero save/AI/download
  if (surface === "gosme_demo") {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DemoEditorPage />} />
          <Route path="*" element={<DemoEditorPage />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Surface 1: GOSME Marketing (`https://gosme.my`) — Pilihan 2A redirects Auth, Wizard & Studio to `https://app.gosme.my`
  if (surface === "gosme_marketing") {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/wizard" element={<ExternalSurfaceRedirect targetBase={studioBase} />} />
          <Route path="/studio/*" element={<ExternalSurfaceRedirect targetBase={studioBase} />} />
          <Route path="/studio" element={<ExternalSurfaceRedirect targetBase={studioBase} />} />
          <Route path="/login" element={<ExternalSurfaceRedirect targetBase={studioBase} />} />
          <Route path="/register" element={<ExternalSurfaceRedirect targetBase={studioBase} />} />
          <Route path="/verify-email" element={<ExternalSurfaceRedirect targetBase={studioBase} />} />
          <Route path="/forgot-password" element={<ExternalSurfaceRedirect targetBase={studioBase} />} />
          <Route path="/reset-password" element={<ExternalSurfaceRedirect targetBase={studioBase} />} />
          <Route path="/kedai-demo" element={<KedaiDemoPage />} />
          <Route path="/kedai/:slug" element={<KedaiPublicPage />} />
          <Route path="/sajian-demo" element={<SajianDemoPage />} />
          <Route path="/sajian/:slug" element={<SajianPublicPage />} />
          <Route path="/stayloka-demo" element={<StayLokaDemoPage />} />
          <Route path="/stayloka/:slug" element={<StayLokaPublicPage />} />
          <Route path="/servisloka-demo" element={<ServisLokaDemoPage />} />
          <Route path="/servisloka/:slug" element={<ServisLokaPublicPage />} />
          <Route path="/servisloka/:slug/jejak/:token" element={<ServisLokaPublicPage />} />
          <Route path="/autopro-demo" element={<AutoProDemoPage />} />
          <Route path="/autopro/:slug" element={<AutoProPublicPage />} />
          <Route path="/autopro/:slug/jejak/:token" element={<AutoProPublicPage />} />

          <Route element={<RootLayout />}>
            <Route index element={<HomePage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="bandingkan-pelan" element={<ComparePlansPage />} />
            <Route path="suite" element={<GosmeSuitePage />} />
            <Route path="templates" element={<TemplatesPage />} />
            <Route path="how-it-works" element={<HowItWorksPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="akan-datang" element={<ComingSoonPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    );
  }

  // Surface 2: GOSME Studio (`https://app.gosme.my`) — Auth, Wizard & Studio live here; marketing pages redirect to `https://gosme.my`
  if (surface === "gosme_studio") {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<StudioRootEntry />} />
          <Route path="/wizard" element={withAuth(<WizardPage />)} />
          <Route path="/studio" element={withAuth(<DashboardPage />)} />
          <Route path="/studio/laman" element={withAuth(<SitesPage />)} />
          <Route path="/studio/domain" element={<Navigate to="/studio/domain/subdomain" replace />} />
          <Route path="/studio/domain/subdomain" element={withAuth(<DomainsPage />)} />
          <Route path="/studio/domain/custom" element={withAuth(<DomainsPage />)} />
          <Route path="/studio/editor" element={withAuth(<EditorPage />)} />
          <Route path="/studio/preview" element={withAuth(<GenerationPreviewPage />)} />
          <Route path="/studio/ai" element={withAuth(<AiPage />)} />
          <Route path="/studio/media" element={withAuth(<MediaPage />)} />
          <Route path="/studio/analitik" element={withAuth(<AnalyticsPage />)} />
          <Route path="/studio/penggunaan" element={withAuth(<HostingUsagePage />)} />
          <Route path="/studio/pangkalan-data" element={withAuth(<DatabasesPage />)} />
          <Route path="/studio/modul" element={withAuth(<CommercePage />)} />
          <Route path="/studio/commerce" element={<Navigate to="/studio/modul" replace />} />
          <Route path="/studio/kedai" element={withAuth(<CommercePage />)} />
          <Route path="/studio/stayloka" element={withAuth(<StayLokaPage />)} />
          <Route path="/studio/servisloka" element={withAuth(<ServisLokaPage />)} />
          <Route path="/studio/autopro" element={withAuth(<AutoProPage />)} />
          <Route path="/kedai-demo" element={<KedaiDemoPage />} />
          <Route path="/kedai/:slug" element={<KedaiPublicPage />} />
          <Route path="/sajian-demo" element={<SajianDemoPage />} />
          <Route path="/sajian/:slug" element={<SajianPublicPage />} />
          <Route path="/stayloka-demo" element={<StayLokaDemoPage />} />
          <Route path="/stayloka/:slug" element={<StayLokaPublicPage />} />
          <Route path="/servisloka-demo" element={<ServisLokaDemoPage />} />
          <Route path="/servisloka/:slug" element={<ServisLokaPublicPage />} />
          <Route path="/servisloka/:slug/jejak/:token" element={<ServisLokaPublicPage />} />
          <Route path="/autopro-demo" element={<AutoProDemoPage />} />
          <Route path="/autopro/:slug" element={<AutoProPublicPage />} />
          <Route path="/autopro/:slug/jejak/:token" element={<AutoProPublicPage />} />
          <Route path="/studio/whatsapp" element={withAuth(<WhatsAppPage />)} />
          <Route path="/studio/langganan" element={withAuth(<BillingPage />)} />
          <Route path="/studio/tiket" element={withAuth(<TicketsPage />)} />
          <Route path="/studio/tetapan" element={withAuth(<SettingsPage />)} />

          <Route path="/pricing" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />
          <Route path="/bandingkan-pelan" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />
          <Route path="/suite" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />
          <Route path="/templates" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />
          <Route path="/how-it-works" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />
          <Route path="/faq" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />
          <Route path="/contact" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />
          <Route path="/privacy" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />
          <Route path="/terms" element={<ExternalSurfaceRedirect targetBase={marketingBase} />} />

          <Route element={<RootLayout />}>
            <Route path="akan-datang" element={<ComingSoonPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="verify-email" element={<VerifyEmailPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    );
  }

  // Default `"full"` surface (local dev / staging `app-staging.vividworks.my` / `preview.vividworks.my`)
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/wizard" element={withAuth(<WizardPage />)} />
        <Route path="/demo-editor" element={<DemoEditorPage />} />
        <Route path="/kedai-demo" element={<KedaiDemoPage />} />
        <Route path="/kedai/:slug" element={<KedaiPublicPage />} />
        <Route path="/sajian-demo" element={<SajianDemoPage />} />
        <Route path="/sajian/:slug" element={<SajianPublicPage />} />
        <Route path="/stayloka-demo" element={<StayLokaDemoPage />} />
        <Route path="/stayloka/:slug" element={<StayLokaPublicPage />} />
        <Route path="/servisloka-demo" element={<ServisLokaDemoPage />} />
        <Route path="/servisloka/:slug" element={<ServisLokaPublicPage />} />
        <Route path="/servisloka/:slug/jejak/:token" element={<ServisLokaPublicPage />} />
        <Route path="/autopro-demo" element={<AutoProDemoPage />} />
        <Route path="/autopro/:slug" element={<AutoProPublicPage />} />
        <Route path="/autopro/:slug/jejak/:token" element={<AutoProPublicPage />} />
        <Route path="/studio" element={withAuth(<DashboardPage />)} />
        <Route path="/studio/laman" element={withAuth(<SitesPage />)} />
        <Route path="/studio/domain" element={<Navigate to="/studio/domain/subdomain" replace />} />
        <Route path="/studio/domain/subdomain" element={withAuth(<DomainsPage />)} />
        <Route path="/studio/domain/custom" element={withAuth(<DomainsPage />)} />
        <Route path="/studio/editor" element={withAuth(<EditorPage />)} />
        <Route path="/studio/preview" element={withAuth(<GenerationPreviewPage />)} />
        <Route path="/studio/ai" element={withAuth(<AiPage />)} />
        <Route path="/studio/media" element={withAuth(<MediaPage />)} />
        <Route path="/studio/analitik" element={withAuth(<AnalyticsPage />)} />
        <Route path="/studio/penggunaan" element={withAuth(<HostingUsagePage />)} />
        <Route path="/studio/pangkalan-data" element={withAuth(<DatabasesPage />)} />
        <Route path="/studio/modul" element={withAuth(<CommercePage />)} />
        <Route path="/studio/commerce" element={<Navigate to="/studio/modul" replace />} />
        <Route path="/studio/kedai" element={withAuth(<CommercePage />)} />
        <Route path="/studio/stayloka" element={withAuth(<StayLokaPage />)} />
        <Route path="/studio/servisloka" element={withAuth(<ServisLokaPage />)} />
        <Route path="/studio/autopro" element={withAuth(<AutoProPage />)} />
        <Route path="/studio/whatsapp" element={withAuth(<WhatsAppPage />)} />
        <Route path="/studio/langganan" element={withAuth(<BillingPage />)} />
        <Route path="/studio/tiket" element={withAuth(<TicketsPage />)} />
        <Route path="/studio/tetapan" element={withAuth(<SettingsPage />)} />

        <Route element={<RootLayout />}>
          <Route index element={<HomePage />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="bandingkan-pelan" element={<ComparePlansPage />} />
          <Route path="suite" element={<GosmeSuitePage />} />
          <Route path="templates" element={<TemplatesPage />} />
          <Route path="how-it-works" element={<HowItWorksPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="akan-datang" element={<ComingSoonPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="verify-email" element={<VerifyEmailPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
