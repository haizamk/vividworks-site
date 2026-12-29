// pragma: allowlist secret
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { PlatformStaffAuthProvider } from "@/app/auth/PlatformStaffAuthProvider";
import { RequireNavPermission, RequirePlatformStaff } from "@/app/auth/RequirePlatformStaff";
import { AdminShellLayout } from "@/components/layout/AdminShellLayout";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { AccountingPage } from "@/routes/AccountingPage";
import { ActivityPage } from "@/routes/ActivityPage";
import { AiRoutingPage } from "@/routes/AiRoutingPage";
import { AuditPage } from "@/routes/AuditPage";
import { BillingPage } from "@/routes/BillingPage";
import { DatabaseHostingPage } from "@/routes/DatabaseHostingPage";
import { InquiryDetailPage, InquiriesPage } from "@/routes/InquiriesPage";
import { LoginPage } from "@/routes/LoginPage";
import { OverviewPage } from "@/routes/OverviewPage";
import { PaymentsPage } from "@/routes/PaymentsPage";
import { ProjectDetailPage, ProjectsPage } from "@/routes/ProjectsPage";
import { PromotionsPage } from "@/routes/PromotionsPage";
import { StaffPage } from "@/routes/StaffPage";
import { TenantDetailPage, TenantsPage } from "@/routes/TenantsPage";
import { TicketDetailPage, TicketsPage } from "@/routes/TicketsPage";
import { UserDetailPage, UsersPage } from "@/routes/UsersPage";

export function App() {
  return (
    <ToastProvider>
      <PlatformStaffAuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequirePlatformStaff />}>
              <Route element={<AdminShellLayout />}>
                <Route index element={<OverviewPage />} />
                <Route element={<RequireNavPermission navPath="/staff" />}>
                  <Route path="staff" element={<StaffPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/users" />}>
                  <Route path="users" element={<UsersPage />} />
                  <Route path="users/:userId" element={<UserDetailPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/tenants" />}>
                  <Route path="tenants" element={<TenantsPage />} />
                  <Route path="tenants/:tenantId" element={<TenantDetailPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/projects" />}>
                  <Route path="projects" element={<ProjectsPage />} />
                  <Route path="projects/:projectId" element={<ProjectDetailPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/promotions" />}>
                  <Route path="promotions" element={<PromotionsPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/billing" />}>
                  <Route path="billing" element={<BillingPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/payments" />}>
                  <Route path="payments" element={<PaymentsPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/accounting" />}>
                  <Route path="accounting" element={<AccountingPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/tickets" />}>
                  <Route path="tickets" element={<TicketsPage />} />
                  <Route path="tickets/:ticketId" element={<TicketDetailPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/audit" />}>
                  <Route path="audit" element={<AuditPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/activity" />}>
                  <Route path="activity" element={<ActivityPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/ai-routing" />}>
                  <Route path="ai-routing" element={<AiRoutingPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/databases" />}>
                  <Route path="databases" element={<DatabaseHostingPage />} />
                </Route>
                <Route element={<RequireNavPermission navPath="/inquiries" />}>
                  <Route path="inquiries" element={<InquiriesPage />} />
                  <Route path="inquiries/:inquiryId" element={<InquiryDetailPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </PlatformStaffAuthProvider>
    </ToastProvider>
  );
}
