import { lazy, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { RequireAuth } from "../components/auth/RequireAuth.tsx";
import { RootLayout } from "../components/layout/RootLayout.tsx";
import { HomePage } from "../pages/HomePage.tsx";

const PricingPage = lazy(() => import("../pages/PricingPage.tsx"));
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
const AnalyticsPage = lazy(() =>
  import("../stitch/studio/AnalyticsPage.tsx").then((module) => ({ default: module.AnalyticsPage })),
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
const GenerationPreviewPage = lazy(() => import("../pages/GenerationPreviewPage.tsx"));

function withAuth(element: ReactNode) {
  return <RequireAuth>{element}</RequireAuth>;
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/wizard" element={withAuth(<WizardPage />)} />
        <Route path="/studio" element={withAuth(<DashboardPage />)} />
        <Route path="/studio/laman" element={withAuth(<SitesPage />)} />
        <Route path="/studio/editor" element={withAuth(<EditorPage />)} />
        <Route path="/studio/preview" element={withAuth(<GenerationPreviewPage />)} />
        <Route path="/studio/ai" element={withAuth(<AiPage />)} />
        <Route path="/studio/analitik" element={withAuth(<AnalyticsPage />)} />
        <Route path="/studio/whatsapp" element={withAuth(<WhatsAppPage />)} />
        <Route path="/studio/langganan" element={withAuth(<BillingPage />)} />
        <Route path="/studio/tetapan" element={withAuth(<SettingsPage />)} />

        <Route element={<RootLayout />}>
          <Route index element={<HomePage />} />
          <Route path="pricing" element={<PricingPage />} />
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