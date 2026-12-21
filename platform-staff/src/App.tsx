// pragma: allowlist secret
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { PlatformStaffAuthProvider } from "@/app/auth/PlatformStaffAuthProvider";
import { RequireNavPermission, RequirePlatformStaff } from "@/app/auth/RequirePlatformStaff";
import { StaffShellLayout } from "@/components/layout/StaffShellLayout";
import { AccountingPage } from "@/routes/AccountingPage";
import { AuditPage } from "@/routes/AuditPage";
import { BillingPage } from "@/routes/BillingPage";
import { LoginPage } from "@/routes/LoginPage";
import { OverviewPage } from "@/routes/OverviewPage";
import { PaymentsPage } from "@/routes/PaymentsPage";
import { ProjectsPage } from "@/routes/ProjectsPage";
import { PromotionsPage } from "@/routes/PromotionsPage";
import { StaffPage } from "@/routes/StaffPage";
import { TicketsPage } from "@/routes/TicketsPage";
import { TenantDetailPage, TenantsPage } from "@/routes/TenantsPage";
import { InquiryDetailPage, InquiriesPage } from "@/routes/InquiriesPage";
import { UserDetailPage, UsersPage } from "@/routes/UsersPage";

export function App() {
  return (
    <PlatformStaffAuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequirePlatformStaff />}>
            <Route element={<StaffShellLayout />}>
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
              </Route>
              <Route element={<RequireNavPermission navPath="/billing" />}>
                <Route path="billing" element={<BillingPage />} />
              </Route>
              <Route element={<RequireNavPermission navPath="/payments" />}>
                <Route path="payments" element={<PaymentsPage />} />
              </Route>
              <Route path="promotions" element={<PromotionsPage />} />
              <Route path="accounting" element={<AccountingPage />} />
              <Route path="tickets" element={<TicketsPage />} />
              <Route element={<RequireNavPermission navPath="/audit" />}>
                <Route path="audit" element={<AuditPage />} />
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
  );
}