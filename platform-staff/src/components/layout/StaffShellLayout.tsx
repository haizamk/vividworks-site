// pragma: allowlist secret
import {
  Activity,
  BarChart3,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Receipt,
  ShieldCheck,
  Store,
  Tag,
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
  "/promotions": Tag,
  "/accounting": BarChart3,
  "/tickets": MessageSquareText,
  "/billing": CreditCard,
  "/payments": Receipt,
  "/audit": Activity,
  "/inquiries": MessageSquareText,
};

function GosmeAdminMark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-full bg-[#0F6B54] text-sm font-bold text-white">
        G
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold tracking-tight text-[#051303]">GOSME</span>
        <span className="block font-mono text-[9px] tracking-[0.12em] text-[#52525B] uppercase">
          Admin Center
        </span>
      </span>
    </span>
  );
}

export function StaffShellLayout() {
  const { me, logout } = usePlatformStaffAuth();
  const [open, setOpen] = useState(false);
  const baseNav = visibleNav(me);

  // Add new Promotions & Accounting modules cleanly into the editorial sidebar
  const nav = [
    ...baseNav,
    { to: "/promotions", label: "Promosi" },
    { to: "/accounting", label: "Akaunting" },
    { to: "/tickets", label: "Tiket" },
  ];

  return (
    <div className="flex min-h-screen bg-[#F9F9F8] text-[#18181B]">
      {/* Slim editorial white sidebar (Concept A) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-[#E8EAE8] bg-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E8EAE8] px-4">
          <GosmeAdminMark />
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full border border-[#E8EAE8] text-[#051303] hover:bg-[#F3F4F3] lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Tutup menu"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="px-4 pt-4 pb-1">
          <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">
            GOSME ADMIN · LIVE
          </p>
        </div>

        <nav aria-label="Control Center Navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {nav.map((item) => {
            const Icon = NAV_ICONS[item.to] ?? LayoutDashboard;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-10 items-center gap-2.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors duration-150 ${
                    isActive
                      ? "bg-[#051303] text-white"
                      : "text-[#3F4740] hover:bg-[#F3F4F3] hover:text-[#051303]"
                  }`
                }
              >
                <Icon size={16} aria-hidden="true" className="shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#E8EAE8] p-3">
          <button
            type="button"
            onClick={() => void logout()}
            className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-full px-3.5 py-2 text-left text-xs font-medium text-[#52525B] transition-colors hover:bg-[#F3F4F3] hover:text-[#051303]"
          >
            <LogOut size={14} aria-hidden="true" />
            <span>Log Keluar</span>
          </button>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-[#051303]/45 backdrop-blur-[1px] lg:hidden"
          aria-label="Tutup menu"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#E8EAE8] bg-white/95 px-4 backdrop-blur-sm md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="grid size-9 place-items-center rounded-full border border-[#E8EAE8] text-[#051303] hover:bg-[#F3F4F3] lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Buka menu"
            >
              {open ? <X size={16} /> : <Menu size={16} />}
            </button>
            <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
              GOSME ADMIN <span className="text-[#D4D4CE]">/</span>{" "}
              <span className="text-[#051303]">Control Center</span>
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="hidden text-right md:block">
              <div className="font-semibold text-[#051303]">{me?.user.email}</div>
              <div className="font-mono text-[10px] tracking-wider text-[#0F6B54] uppercase">
                {me?.staff.platform_role}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
