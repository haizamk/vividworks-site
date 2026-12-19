// pragma: allowlist secret
import {
  Activity,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Receipt,
  ShieldCheck,
  Store,
  Users,
  X,
} from "lucide-react";
import { useState, type ComponentType } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { visibleNav } from "@/lib/platformStaffPermissions";

const NAV_ICONS: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  "/": LayoutDashboard,
  "/staff": ShieldCheck,
  "/users": Users,
  "/tenants": Store,
  "/projects": FolderKanban,
  "/billing": CreditCard,
  "/payments": Receipt,
  "/audit": Activity,
  "/inquiries": MessageSquareText,
};

function VividWorksMark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="1" y="1" width="34" height="34" rx="10" fill="#1B4FD8" />
        <path
          d="M10 10.5L15.4 25.5H18.1L23.5 10.5H20.1L16.75 20.6L13.4 10.5H10Z"
          fill="#FFFFFF"
        />
        <circle cx="25.5" cy="23.5" r="2.2" fill="#8CD6BE" />
      </svg>
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-tight text-white">VividWorks</span>
        <span className="block text-[10px] font-medium tracking-wider text-slate-400 uppercase">
          Control Center
        </span>
      </span>
    </span>
  );
}

export function StaffShellLayout() {
  const { me, logout } = usePlatformStaffAuth();
  const [open, setOpen] = useState(false);
  const nav = visibleNav(me);

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-vivid-navy text-slate-100 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <VividWorksMark />
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg text-slate-300 hover:bg-white/10 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="px-3 pt-4 pb-2">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
            <span className="text-[11px] font-semibold tracking-wide text-slate-300 uppercase">Product</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gosme/25 px-2 py-0.5 text-[10px] font-semibold text-[#8CD6BE]">
              <span className="size-1.5 rounded-full bg-[#8CD6BE]" aria-hidden="true" />
              GOSME
            </span>
          </div>
        </div>

        <nav aria-label="Control Center Navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {nav.map((item) => {
            const Icon = NAV_ICONS[item.to] ?? LayoutDashboard;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-vivid-blue text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
                  }`
                }
              >
                <Icon size={17} aria-hidden="true" className="shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
          <p className="font-medium text-slate-300">admin.vividworks.my</p>
          <p className="mt-0.5">Internal staff console only</p>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-vivid-navy/50 backdrop-blur-[2px] lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-white/95 px-4 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="grid size-10 place-items-center rounded-xl border border-line text-vivid-navy hover:bg-surface lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="text-sm font-semibold text-vivid-navy">Platform operations</div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <div className="hidden text-right md:block">
              <div className="font-semibold text-vivid-navy">{me?.user.email}</div>
              <div className="text-xs font-medium text-muted">{me?.staff.platform_role}</div>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-1.5 text-sm font-semibold text-vivid-navy transition-colors hover:bg-surface"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
