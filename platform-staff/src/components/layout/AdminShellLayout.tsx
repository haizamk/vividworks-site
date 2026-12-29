// pragma: allowlist secret
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  Cpu,
  CreditCard,
  Crown,
  Database,
  Globe,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  ShieldCheck,
  Tag,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { platformStaffApi } from "@/lib/platformStaffApi";
import {
  formatRoleLabel,
  NAV_GROUPS,
  NAV_ITEMS,
  roleAccessSummary,
  visibleNav,
  visibleSidebarNav,
  type NavGroup,
} from "@/lib/platformStaffPermissions";

type GlobalSearchPayload = {
  query: string;
  customers: Array<{
    id: string;
    name: string;
    email: string;
    account_status: string;
    href: string;
  }>;
  business_accounts: Array<{
    id: string;
    name: string;
    slug: string;
    status: string;
    href: string;
  }>;
  websites: Array<{
    project_id: string;
    display_name: string;
    tenant_id: string;
    tenant_name: string | null;
    publication_status: "published" | "draft";
    public_url: string | null;
    href: string;
  }>;
};

const NAV_ICONS: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  "/": LayoutDashboard,
  "/users": Users,
  "/tenants": Building2,
  "/projects": Globe,
  "/promotions": Tag,
  "/billing": CreditCard,
  "/payments": Receipt,
  "/accounting": BarChart3,
  "/tickets": LifeBuoy,
  "/inquiries": MessageSquareText,
  "/staff": ShieldCheck,
  "/audit": Activity,
  "/activity": History,
  "/ai-routing": Cpu,
  "/databases": Database,
};

function getInitials(email: string | undefined | null): string {
  if (!email) return "AD";
  const local = email.split("@")[0] ?? "AD";
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return local.slice(0, 2).toUpperCase();
}

function getBreadcrumbs(pathname: string): Array<{ label: string; to?: string }> {
  const trail: Array<{ label: string; to?: string }> = [{ label: "Admin", to: "/" }];
  if (pathname === "/") {
    trail.push({ label: "Ringkasan" });
    return trail;
  }

  const parts = pathname.split("/").filter(Boolean);
  const rootPath = `/${parts[0]}`;
  const navMatch = NAV_ITEMS.find((item) => item.to === rootPath);
  const rootLabel = navMatch?.label ?? parts[0];

  if (parts.length === 1) {
    trail.push({ label: rootLabel });
    return trail;
  }

  trail.push({ label: rootLabel, to: rootPath });
  trail.push({ label: "Butiran" });
  return trail;
}

function GosmeControlMark({ collapsed }: { collapsed: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-base font-extrabold text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.28)]">
        G
      </span>
      {!collapsed ? (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-bold tracking-tight text-slate-50">
            GOSME
          </span>
          <span className="block truncate text-[10px] font-medium text-emerald-300/90">
            Admin Control Center
          </span>
        </span>
      ) : null}
    </span>
  );
}

export function AdminShellLayout() {
  const { me, logout } = usePlatformStaffAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<GlobalSearchPayload | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const notifBoxRef = useRef<HTMLDivElement>(null);

  const sidebarItems = useMemo(() => visibleSidebarNav(me), [me]);
  const searchableModules = useMemo(() => visibleNav(me), [me]);

  const groupedNav = useMemo(() => {
    const groups: Array<{ group: NavGroup; items: typeof sidebarItems }> = [];
    for (const group of NAV_GROUPS) {
      const items = sidebarItems.filter((item) => item.group === group);
      if (items.length > 0) {
        groups.push({ group, items });
      }
    }
    return groups;
  }, [sidebarItems]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchableModules.slice(0, 6);
    return searchableModules.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.group?.toLowerCase().includes(q) ?? false) ||
        item.to.toLowerCase().includes(q),
    );
  }, [searchableModules, searchQuery]);

  const breadcrumbs = useMemo(() => getBreadcrumbs(location.pathname), [location.pathname]);
  const roleLabel = formatRoleLabel(me?.staff.platform_role);
  const accessSummary = roleAccessSummary(me?.staff.platform_role);
  const isSuperAdmin = me?.staff.platform_role === "SUPER_ADMIN";
  const initials = getInitials(me?.user.email);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!searchOpen || trimmed.length < 2) {
      setSearchLoading(false);
      setSearchError(null);
      setSearchResults(null);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    setSearchError(null);

    const timer = window.setTimeout(() => {
      void platformStaffApi
        .get<{ data: GlobalSearchPayload }>("/search", { q: trimmed })
        .then((res) => {
          if (!cancelled) {
            setSearchResults(res.data);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSearchError("Carian gagal dimuatkan.");
            setSearchResults(null);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setSearchLoading(false);
          }
        });
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, searchOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setMobileOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
      if (notifBoxRef.current && !notifBoxRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  const renderSidebarContent = (isMobileDrawer: boolean) => {
    const isNarrow = !isMobileDrawer && collapsed;

    return (
      <div className="relative flex h-full flex-col overflow-hidden bg-[#0B1324]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-gradient-to-tr from-emerald-500/20 via-cyan-500/15 to-transparent blur-3xl"
        />

        <div
          className={`relative z-10 flex h-14 shrink-0 items-center border-b border-slate-400/15 ${
            isNarrow ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <Link to="/" className="min-w-0">
            <GosmeControlMark collapsed={isNarrow} />
          </Link>
          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu navigasi"
              className="grid size-10 cursor-pointer place-items-center rounded-xl border border-slate-400/20 text-slate-300 hover:bg-white/5 hover:text-white"
            >
              <X size={17} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className={`relative z-10 shrink-0 px-3 pt-3 pb-1.5 ${isNarrow ? "flex justify-center" : ""}`}>
          {isNarrow ? (
            <div
              title={`${me?.user.email ?? "Admin"} · ${roleLabel}`}
              className="grid size-10 place-items-center rounded-full border border-emerald-500/35 bg-emerald-500/15 text-xs font-bold text-emerald-200"
            >
              {initials}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-2.5">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 shrink-0 place-items-center rounded-full border border-emerald-500/35 bg-emerald-500/15 text-xs font-bold text-emerald-200">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-100">
                    {me?.user.email ?? "Admin Sistem"}
                  </p>
                  <span
                    className={`mt-0.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      isSuperAdmin
                        ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                        : "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                    }`}
                  >
                    {isSuperAdmin ? (
                      <Crown size={10} aria-hidden="true" />
                    ) : (
                      <UserCheck size={10} aria-hidden="true" />
                    )}
                    <span>{roleLabel}</span>
                  </span>
                </div>
              </div>
              <p className="mt-2 truncate text-[11px] text-slate-400">{accessSummary}</p>
            </div>
          )}
        </div>

        <nav
          aria-label="Navigasi Admin"
          className="admin-scrollbar relative z-10 flex-1 space-y-2.5 overflow-y-auto px-3 py-2"
        >
          {groupedNav.map(({ group, items }) => (
            <div key={group}>
              {!isNarrow ? (
                <p className="mb-1 px-2.5 text-[10px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                  {group}
                </p>
              ) : (
                <hr aria-hidden="true" className="my-1.5 border-slate-400/15" />
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = NAV_ICONS[item.to] ?? LayoutDashboard;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === "/"}
                        title={isNarrow ? item.label : undefined}
                        className={({ isActive }) =>
                          `group flex h-9 items-center rounded-xl border text-[13px] font-medium transition-colors duration-150 ${
                            isNarrow ? "justify-center px-2" : "justify-between px-3"
                          } ${
                            isActive
                              ? "border-emerald-500/35 bg-emerald-500/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                              : "border-transparent text-slate-300 hover:bg-white/[0.05] hover:text-white"
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Icon
                                size={16}
                                aria-hidden="true"
                                className={`shrink-0 ${
                                  isActive
                                    ? "text-emerald-300"
                                    : "text-slate-400 group-hover:text-slate-200"
                                }`}
                              />
                              {!isNarrow ? <span className="truncate">{item.label}</span> : null}
                            </span>
                            {!isNarrow ? (
                              <ChevronRight
                                size={14}
                                aria-hidden="true"
                                className={`shrink-0 transition-opacity ${
                                  isActive
                                    ? "text-emerald-300 opacity-100"
                                    : "text-slate-500 opacity-0 group-hover:opacity-100"
                                }`}
                              />
                            ) : null}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="relative z-10 shrink-0 border-t border-slate-400/15 p-3">
          <button
            type="button"
            onClick={() => void logout()}
            title={isNarrow ? "Log Keluar" : undefined}
            className={`flex h-10 w-full cursor-pointer items-center rounded-xl text-xs font-medium text-slate-300 transition-colors hover:bg-rose-500/10 hover:text-rose-200 ${
              isNarrow ? "justify-center px-2" : "gap-2.5 px-3"
            }`}
          >
            <LogOut size={15} aria-hidden="true" />
            {!isNarrow ? <span>Log Keluar</span> : null}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#070D19] text-slate-100">
      {/* Desktop & large tablet persistent sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-400/15 transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="relative z-10 h-full w-[min(82vw,17rem)] border-r border-slate-400/20 shadow-2xl">
            {renderSidebarContent(true)}
          </div>
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-slate-950/75 backdrop-blur-[2px]"
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-400/15 bg-[#0B1324]/95 px-4 backdrop-blur-md md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-slate-400/20 text-slate-200 hover:bg-white/5 lg:hidden"
            >
              <Menu size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Luaskan sidebar" : "Lipat sidebar"}
              className="hidden size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-slate-400/20 text-slate-300 transition-colors hover:bg-white/5 hover:text-white lg:grid"
            >
              {collapsed ? (
                <PanelLeftOpen size={16} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={16} aria-hidden="true" />
              )}
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs md:text-sm">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <span key={`${crumb.label}-${idx}`} className="flex min-w-0 items-center gap-1.5">
                    {idx > 0 ? (
                      <span className="text-slate-600" aria-hidden="true">
                        /
                      </span>
                    ) : null}
                    {crumb.to && !isLast ? (
                      <Link
                        to={crumb.to}
                        className="truncate text-slate-400 transition-colors hover:text-slate-100"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        aria-current={isLast ? "page" : undefined}
                        className={`truncate ${isLast ? "font-semibold text-slate-50" : "text-slate-400"}`}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Search UI */}
            <div ref={searchBoxRef} className="relative hidden md:block">
              <label className="relative block w-60 lg:w-72">
                <span className="sr-only">Carian global</span>
                <Search
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Cari modul, pelanggan…"
                  className="h-9 w-full rounded-xl border border-slate-400/20 bg-[#101B2E] pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 transition-colors focus:border-cyan-400/60 focus:outline-none lg:pr-12"
                />
                <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-slate-400/25 bg-[#070D19] px-1.5 py-0.5 font-mono text-[10px] text-slate-400 lg:inline-block">
                  ⌘K
                </kbd>
              </label>

              {searchOpen ? (
                <div
                  role="region"
                  aria-label="Hasil carian modul"
                  className="admin-scrollbar absolute right-0 z-40 mt-2 max-h-[28rem] w-80 overflow-y-auto rounded-2xl border border-slate-400/25 bg-[#101B2E] shadow-2xl sm:w-96"
                >
                  {searchQuery.trim().length >= 2 ? (
                    <div className="divide-y divide-slate-400/15">
                      <div className="px-3.5 py-2">
                        <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                          Hasil Rekod (Pelanggan, Akaun Perniagaan &amp; Laman Web)
                        </p>
                      </div>

                      {searchLoading ? (
                        <p className="px-3.5 py-4 text-center text-xs text-slate-400">
                          Mencari &ldquo;{searchQuery.trim()}&rdquo;…
                        </p>
                      ) : searchError ? (
                        <p className="px-3.5 py-4 text-center text-xs text-rose-300">
                          {searchError}
                        </p>
                      ) : searchResults ? (
                        searchResults.customers.length === 0 &&
                        searchResults.business_accounts.length === 0 &&
                        searchResults.websites.length === 0 ? (
                          <p className="px-3.5 py-4 text-center text-xs text-slate-400">
                            Tiada rekod sepadan dengan &ldquo;{searchQuery.trim()}&rdquo;.
                          </p>
                        ) : (
                          <div className="space-y-2 p-2">
                            {searchResults.customers.length > 0 ? (
                              <div>
                                <p className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                  Pelanggan
                                </p>
                                {searchResults.customers.map((c) => (
                                  <Link
                                    key={c.id}
                                    to={c.href}
                                    onClick={() => {
                                      setSearchOpen(false);
                                      setSearchQuery("");
                                    }}
                                    className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs text-slate-200 transition-colors hover:bg-white/10"
                                  >
                                    <span className="min-w-0">
                                      <span className="block truncate font-semibold text-slate-100">
                                        {c.name || "Tanpa Nama"}
                                      </span>
                                      <span className="block truncate text-[11px] text-slate-400">
                                        {c.email}
                                      </span>
                                    </span>
                                    <StatusBadge status={c.account_status} category="account" size="sm" />
                                  </Link>
                                ))}
                              </div>
                            ) : null}

                            {searchResults.business_accounts.length > 0 ? (
                              <div>
                                <p className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                  Akaun Perniagaan
                                </p>
                                {searchResults.business_accounts.map((b) => (
                                  <Link
                                    key={b.id}
                                    to={b.href}
                                    onClick={() => {
                                      setSearchOpen(false);
                                      setSearchQuery("");
                                    }}
                                    className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs text-slate-200 transition-colors hover:bg-white/10"
                                  >
                                    <span className="min-w-0">
                                      <span className="block truncate font-semibold text-slate-100">
                                        {b.name}
                                      </span>
                                      <span className="block truncate text-[11px] text-slate-400">
                                        {b.slug}
                                      </span>
                                    </span>
                                    <StatusBadge status={b.status} category="account" size="sm" />
                                  </Link>
                                ))}
                              </div>
                            ) : null}

                            {searchResults.websites.length > 0 ? (
                              <div>
                                <p className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                                  Laman Web
                                </p>
                                {searchResults.websites.map((w) => (
                                  <Link
                                    key={w.project_id}
                                    to={w.href}
                                    onClick={() => {
                                      setSearchOpen(false);
                                      setSearchQuery("");
                                    }}
                                    className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs text-slate-200 transition-colors hover:bg-white/10"
                                  >
                                    <span className="min-w-0">
                                      <span className="block truncate font-semibold text-slate-100">
                                        {w.display_name}
                                      </span>
                                      <span className="block truncate text-[11px] text-slate-400">
                                        {w.public_url ?? w.tenant_name ?? w.project_id}
                                      </span>
                                    </span>
                                    <StatusBadge
                                      status={w.publication_status}
                                      category="publication"
                                      size="sm"
                                    />
                                  </Link>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        )
                      ) : null}
                    </div>
                  ) : null}

                  <div className="border-t border-slate-400/15 px-3.5 py-2">
                    <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      Pintasan Modul
                    </p>
                  </div>
                  <div className="max-h-56 overflow-y-auto p-1.5">
                    {searchMatches.length === 0 ? (
                      <p className="px-3 py-3 text-center text-xs text-slate-400">
                        Tiada modul sepadan dengan &ldquo;{searchQuery}&rdquo;.
                      </p>
                    ) : (
                      searchMatches.map((item) => {
                        const Icon = NAV_ICONS[item.to] ?? LayoutDashboard;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery("");
                            }}
                            className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Icon size={14} className="shrink-0 text-emerald-300" aria-hidden="true" />
                              <span className="truncate font-medium">{item.label}</span>
                            </span>
                            <span className="shrink-0 text-[10px] text-slate-500">
                              {item.group}
                            </span>
                          </Link>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Notification popover (honest empty state — zero fake badges) */}
            <div ref={notifBoxRef} className="relative">
              <button
                type="button"
                aria-label="Notifikasi admin"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((prev) => !prev)}
                className="grid size-10 cursor-pointer place-items-center rounded-xl border border-slate-400/20 bg-[#101B2E] text-slate-300 transition-colors hover:border-slate-400/40 hover:text-white lg:size-9"
              >
                <Bell size={16} aria-hidden="true" />
              </button>
              {notifOpen ? (
                <div
                  role="region"
                  aria-label="Panel notifikasi"
                  className="absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-slate-400/25 bg-[#101B2E] p-4 shadow-2xl"
                >
                  <p className="text-xs font-semibold text-slate-100">Notifikasi</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    Ringkasan tindakan admin akan dipaparkan di sini selepas integrasi Fasa C.
                  </p>
                </div>
              ) : null}
            </div>

            {/* Profile menu */}
            <ActionMenu
              triggerLabel="Menu profil admin"
              triggerClassName="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-400/20 bg-[#101B2E] px-2 text-xs font-semibold text-slate-100 transition-colors hover:border-emerald-500/40 lg:h-9"
              triggerContent={
                <>
                  <span className="grid size-6 place-items-center rounded-lg bg-emerald-500/20 text-[10px] font-bold text-emerald-200">
                    {initials}
                  </span>
                  <span className="hidden max-w-28 truncate sm:inline">{roleLabel}</span>
                </>
              }
              items={[
                {
                  id: "profile-info",
                  label: `${me?.user.email ?? "Admin"} (${roleLabel})`,
                  disabled: true,
                },
                {
                  id: "go-overview",
                  label: "Ringkasan Admin",
                  icon: <LayoutDashboard size={14} />,
                  to: "/",
                  separatorBefore: true,
                },
                {
                  id: "go-tenants",
                  label: "Akaun Perniagaan",
                  icon: <Building2 size={14} />,
                  to: "/tenants",
                  hidden: !searchableModules.some((item) => item.to === "/tenants"),
                },
                {
                  id: "logout",
                  label: "Log Keluar",
                  icon: <LogOut size={14} />,
                  tone: "danger",
                  separatorBefore: true,
                  onSelect: () => void logout(),
                },
              ]}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
