import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertCircle,
  BarChart3,
  Bell,
  ChevronDown,
  CreditCard,
  Database,
  Globe,
  HardDrive,
  Headphones,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  PenLine,
  Plus,
  Search,
  Settings,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "../../components/brand/Logo.tsx";
import { Seo } from "../../components/seo/Seo.tsx";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock.ts";
import { clearAuthSession, getAuthSession } from "../../lib/authSession.ts";
import { cx } from "../../lib/cx.ts";
import {
  fetchTenantProfile,
  laravelIdentityApiBase,
  postLogout,
  postOnboarding,
} from "../../lib/identityApi.ts";
import { listProjects } from "../../lib/projectApi.ts";
import { getActiveProjectId } from "../../lib/projectSession.ts";
import { studioSeoDescriptionWhenAuthenticated } from "../../lib/saasStudioEnvironment.ts";
import { studioEditorPath } from "../../lib/studioProjectRoutes.ts";
import { DemoBanner } from "../DemoBanner.tsx";
import { demoUser } from "../demo.ts";

type StudioNavSubItem = {
  id: string;
  to: string;
  label: string;
};

type StudioNavItem = {
  id: string;
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end: boolean;
  matchPaths?: readonly string[];
  children?: readonly StudioNavSubItem[];
};

function buildStudioNav(
  activeProjectId: string | null,
  hasProjects: boolean,
): readonly StudioNavItem[] {
  return [
    { id: "dashboard", to: "/studio", label: "Dashboard", icon: LayoutDashboard, end: true },
    {
      id: "sites",
      to: "/studio/laman",
      label: "Urus Website",
      icon: Globe,
      end: false,
      matchPaths: ["/studio/laman", "/studio/preview"],
    },
    {
      id: "domains",
      to: "/studio/domain/subdomain",
      label: "Urus Domain",
      icon: Link2,
      end: false,
      matchPaths: ["/studio/domain"],
      children: [
        { id: "domains-sub", to: "/studio/domain/subdomain", label: "Sub Domain" },
        { id: "domains-custom", to: "/studio/domain/custom", label: "Custom Domain" },
      ],
    },
    {
      id: "editor",
      to: hasProjects ? studioEditorPath(activeProjectId) : "/wizard?new=1",
      label: "Editor Website",
      icon: PenLine,
      end: false,
      matchPaths: ["/studio/editor"],
    },
    {
      id: "ai",
      to: "/studio/ai",
      label: "Penjana AI",
      icon: Sparkles,
      end: false,
    },
    {
      id: "media",
      to: "/studio/media",
      label: "Media Saya",
      icon: ImageIcon,
      end: false,
      matchPaths: ["/studio/media"],
    },
    {
      id: "commerce",
      to: "/studio/modul",
      label: "GOSME Suite",
      icon: Store,
      end: false,
      matchPaths: ["/studio/modul", "/studio/kedai", "/studio/stayloka", "/studio/servisloka", "/studio/autopro"],
    },
    {
      id: "analytics",
      to: "/studio/analitik",
      label: "Analitik & Saluran",
      icon: BarChart3,
      end: false,
      matchPaths: ["/studio/analitik", "/studio/whatsapp"],
    },
    { id: "usage", to: "/studio/penggunaan", label: "Penggunaan Hosting", icon: HardDrive, end: false },
    { id: "databases", to: "/studio/pangkalan-data", label: "Pangkalan Data", icon: Database, end: false },
    { id: "billing", to: "/studio/langganan", label: "Langganan & Bil", icon: CreditCard, end: false },
    { id: "tickets", to: "/studio/tiket", label: "Tiket Sokongan", icon: Headphones, end: false },
    { id: "settings", to: "/studio/tetapan", label: "Tetapan", icon: Settings, end: false },
  ];
}

export function StudioShell({
  title,
  children,
  hideDemoBanner = false,
  hidePageTitle = false,
  activeProjectId: activeProjectIdProp,
  hasProjects: hasProjectsProp,
  editorBlockedReason = null,
}: {
  title: string;
  children: ReactNode;
  hideDemoBanner?: boolean;
  hidePageTitle?: boolean;
  activeProjectId?: string | null;
  hasProjects?: boolean;
  editorBlockedReason?: string | null;
}) {
  const { pathname } = useLocation();
  const session = getAuthSession();
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const authenticatedApiStudio = Boolean(session) && apiConfigured;
  const showDemoBanner = !hideDemoBanner && !authenticatedApiStudio;
  const displayName = session?.email?.split("@")[0] ?? demoUser.name;
  const displayInitial = (session?.email?.[0] ?? "K").toUpperCase();
  const displayTwoInitials =
    displayName.length >= 2
      ? `${displayName[0]}${displayName[1]}`.toUpperCase()
      : displayInitial;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [starterLimitReached, setStarterLimitReached] = useState(false);
  const [inferredHasProjects, setInferredHasProjects] = useState<boolean>(false);
  const [editorNotice, setEditorNotice] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [domainsOpen, setDomainsOpen] = useState<boolean>(() =>
    pathname.startsWith("/studio/domain"),
  );
  const [rememberedProjectId, setRememberedProjectId] = useState<string | null>(() =>
    getActiveProjectId(),
  );

  const navigate = useNavigate();
  const drawerRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  useBodyScrollLock(open);

  const resolvedProjectId = activeProjectIdProp ?? rememberedProjectId;
  const resolvedHasProjects =
    hasProjectsProp !== undefined
      ? hasProjectsProp
      : authenticatedApiStudio
        ? inferredHasProjects
        : false;
  const studioNav = useMemo(
    () => buildStudioNav(resolvedProjectId, resolvedHasProjects),
    [resolvedProjectId, resolvedHasProjects],
  );

  useEffect(() => {
    setEditorNotice(null);
    if (pathname.startsWith("/studio/domain")) {
      setDomainsOpen(true);
    }
  }, [editorBlockedReason, pathname]);

  useEffect(() => {
    function handleProjectChange(event: Event) {
      const custom = event as CustomEvent<string>;
      setRememberedProjectId(custom.detail ?? getActiveProjectId());
    }
    window.addEventListener("gosme:active-project-changed", handleProjectChange);
    return () => window.removeEventListener("gosme:active-project-changed", handleProjectChange);
  }, []);

  useEffect(() => {
    if (!authenticatedApiStudio) return;
    let cancelled = false;
    void (async () => {
      const [profile, projects] = await Promise.all([
        fetchTenantProfile().catch(() => null),
        listProjects({ page: 1, perPage: 1 }).catch(() => null),
      ]);
      if (cancelled) return;
      let rawPlan = (profile?.plan_code ?? "").trim().toLowerCase();
      if (!profile?.onboarded || !rawPlan) {
        const onboarding = await postOnboarding().catch(() => null);
        if (cancelled) return;
        rawPlan = (profile?.plan_code ?? onboarding?.plan_code ?? "").trim().toLowerCase();
      }
      const isFreePlan = rawPlan === "starter" || rawPlan === "free";
      const total = projects?.meta?.total ?? projects?.data?.length ?? 0;
      setStarterLimitReached(rawPlan !== "" && isFreePlan && total >= 1);
      setInferredHasProjects(total > 0);
      const firstId = projects?.data?.[0]?.project_id;
      if (firstId && !getActiveProjectId()) {
        setRememberedProjectId(firstId);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticatedApiStudio]);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const results: Array<{ id: string; to: string; label: string }> = [];
    for (const item of studioNav) {
      if (item.label.toLowerCase().includes(needle)) {
        results.push({ id: item.id, to: item.to, label: item.label });
      }
      if (item.children) {
        for (const child of item.children) {
          if (child.label.toLowerCase().includes(needle)) {
            results.push({ id: child.id, to: child.to, label: `${item.label} → ${child.label}` });
          }
        }
      }
    }
    return results;
  }, [query, studioNav]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;
      if (notifOpen && notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (userMenuOpen && userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [notifOpen, userMenuOpen]);

  useEffect(() => {
    if (!open) return;
    const mobileMenuPanel = drawerRef.current;
    const items = () =>
      mobileMenuPanel
        ? [...mobileMenuPanel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")]
        : [];
    items()[0]?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusables = items();
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function isNavItemActive(item: StudioNavItem): boolean {
    if (item.end) return pathname === item.to;
    if (item.matchPaths) {
      return item.matchPaths.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
    }
    return pathname === item.to || pathname.startsWith(`${item.to}/`);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await postLogout();
    } finally {
      clearAuthSession();
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="fp-shell min-h-screen bg-[#F5F4F0] text-[#111827] lg:grid lg:grid-cols-[15.25rem_minmax(0,1fr)]">
      <Seo
        title={title}
        description={
          authenticatedApiStudio
            ? studioSeoDescriptionWhenAuthenticated()
            : "Paparan demo GOSME Studio."
        }
        path={pathname}
        noIndex
      />

      {/* Left Sidebar Navigation */}
      <div className={cx("fixed inset-0 z-40 lg:static lg:block", open ? "block" : "hidden lg:block")}>
        <button
          type="button"
          className="absolute inset-0 bg-[#051303]/45 backdrop-blur-[1px] lg:hidden"
          aria-label="Tutup menu studio"
          onClick={() => setOpen(false)}
        />
        <aside
          ref={drawerRef}
          className="relative flex h-full w-[min(100%,16.5rem)] flex-col border-r border-[#E5E3DC] bg-white lg:sticky lg:top-0 lg:h-screen lg:w-auto"
        >
          <div className="flex h-16 items-center justify-between border-b border-[#E5E3DC] px-4">
            <NavLink to="/" className="flex items-center gap-2 rounded-lg" aria-label="gosme.my, halaman utama">
              <Logo size="sm" />
              <span className="rounded-md bg-[#EDF7F2] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#0B7A5C]">
                Studio
              </span>
            </NavLink>
            <button
              type="button"
              className="grid size-9 place-items-center rounded-xl border border-[#E5E3DC] text-[#111827] hover:bg-[#F5F4F0] lg:hidden"
              onClick={() => setOpen(false)}
              aria-label="Tutup"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Navigasi Studio" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
            {studioNav.map((item) => {
              const active = isNavItemActive(item);
              const isBlockedEditor =
                item.id === "editor" && resolvedHasProjects && Boolean(editorBlockedReason);
              const navClasses = cx(
                "flex min-h-10 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] transition-colors duration-150",
                active
                  ? "bg-[#EDF7F2] font-semibold text-[#0B7A5C]"
                  : "font-medium text-[#374151] hover:bg-[#F5F4F0] hover:text-[#111827]",
              );
              if (isBlockedEditor) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={editorBlockedReason ?? undefined}
                    onClick={() => {
                      setOpen(false);
                      setEditorNotice(editorBlockedReason);
                    }}
                    className={cx(navClasses, "cursor-pointer")}
                  >
                    <item.icon size={17} className="text-[#6B7280]" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              }
              if (item.children && item.children.length > 0) {
                const isExpanded = domainsOpen || active;
                return (
                  <div key={item.id} className="space-y-0.5">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setDomainsOpen((prev) => !prev)}
                      className={cx(navClasses, "cursor-pointer justify-between")}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <item.icon
                          size={17}
                          className={active ? "text-[#0B7A5C]" : "text-[#6B7280]"}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ChevronDown
                        size={15}
                        className={cx(
                          "shrink-0 text-[#6B7280] transition-transform duration-150",
                          isExpanded ? "rotate-180 text-[#0B7A5C]" : "",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isExpanded ? (
                      <div className="ml-6 flex flex-col gap-0.5 border-l border-[#E5E3DC] pl-3">
                        {item.children.map((child) => {
                          const childActive =
                            pathname === child.to || pathname.startsWith(`${child.to}/`);
                          return (
                            <NavLink
                              key={child.id}
                              to={child.to}
                              onClick={() => setOpen(false)}
                              aria-current={childActive ? "page" : undefined}
                              className={cx(
                                "flex min-h-8 items-center rounded-lg px-2.5 py-1.5 text-[12.5px] transition-colors",
                                childActive
                                  ? "bg-[#EDF7F2] font-semibold text-[#0B7A5C]"
                                  : "font-medium text-[#4B5563] hover:bg-[#F5F4F0] hover:text-[#111827]",
                              )}
                            >
                              {child.label}
                            </NavLink>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              }
              return (
                <NavLink
                  key={item.id}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={navClasses}
                >
                  <item.icon
                    size={17}
                    className={active ? "text-[#0B7A5C]" : "text-[#6B7280]"}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Bottom Promo Card + Logout */}
          <div className="space-y-2.5 p-3">
            <div className="rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2] p-3.5">
              <div className="inline-flex size-8 items-center justify-center rounded-xl bg-white text-[#0B7A5C] shadow-xs">
                <Store size={16} aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-xs font-semibold leading-4.5 text-[#0F3F30]">
                Kembangkan perniagaan anda dengan GOSME.
              </p>
              <p className="mt-1 text-[11px] leading-4 text-[#2F5F4F]">
                Urus laman web dan saluran pelanggan dari satu tempat.
              </p>
            </div>

            <button
              type="button"
              disabled={loggingOut}
              className="flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-[#6B7280] transition-colors duration-150 hover:bg-[#F5F4F0] hover:text-[#111827] disabled:cursor-not-allowed disabled:opacity-50"
              onClick={handleLogout}
            >
              <LogOut size={14} aria-hidden="true" />
              {loggingOut ? "Sedang log keluar…" : "Log Keluar"}
            </button>
          </div>
        </aside>
      </div>

      {/* Main Workspace */}
      <div className="min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E5E3DC] bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#E5E3DC] text-[#111827] hover:bg-[#F5F4F0] lg:hidden"
              aria-label="Buka menu studio"
              onClick={() => setOpen(true)}
            >
              <Menu size={16} aria-hidden="true" />
            </button>
            <p className="truncate text-[11px] font-semibold tracking-[0.06em] text-[#6B7280] uppercase">
              GOSME STUDIO <span className="mx-1 text-[#D1CFC7]">/</span>{" "}
              <span className="text-[#111827]">{title}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <form
              className="relative hidden w-64 md:block"
              onSubmit={(event) => {
                event.preventDefault();
                const first = matches[0];
                if (first) {
                  setQuery("");
                  if (first.id === "editor" && resolvedHasProjects && editorBlockedReason) {
                    setEditorNotice(editorBlockedReason);
                  } else {
                    navigate(first.to);
                  }
                }
              }}
            >
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#9CA3AF]"
                aria-hidden="true"
              />
              <label htmlFor="carian-studio" className="sr-only">
                Cari fungsi, bantuan atau panduan
              </label>
              <input
                id="carian-studio"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari fungsi, bantuan atau panduan..."
                className="h-9 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] pr-3 pl-9 text-xs text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
              />
              {query.trim() ? (
                <ul className="absolute top-11 right-0 left-0 z-20 overflow-hidden rounded-xl border border-[#E5E3DC] bg-white shadow-lg">
                  {matches.length === 0 ? (
                    <li className="px-3.5 py-2.5 text-xs text-[#6B7280]">Tiada modul sepadan.</li>
                  ) : (
                    matches.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="block w-full cursor-pointer px-3.5 py-2 text-left text-xs font-medium text-[#111827] hover:bg-[#EDF7F2] hover:text-[#0B7A5C]"
                          onClick={() => {
                            setQuery("");
                            if (item.id === "editor" && resolvedHasProjects && editorBlockedReason) {
                              setEditorNotice(editorBlockedReason);
                            } else {
                              navigate(item.to);
                            }
                          }}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              ) : null}
            </form>

            {/* Notifications Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-label="Notifikasi"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((prev) => !prev)}
                className="grid size-9 place-items-center rounded-xl border border-[#E5E3DC] bg-white text-[#374151] transition-colors hover:bg-[#F5F4F0]"
              >
                <Bell size={16} aria-hidden="true" />
              </button>
              {notifOpen ? (
                <div className="absolute top-11 right-0 z-30 w-64 rounded-2xl border border-[#E5E3DC] bg-white p-4 shadow-lg">
                  <p className="text-xs font-semibold text-[#111827]">Notifikasi</p>
                  <p className="mt-2 text-xs text-[#6B7280]">
                    Tiada notifikasi baharu buat masa ini.
                  </p>
                </div>
              ) : null}
            </div>

            {starterLimitReached ? (
              <NavLink
                to="/studio/langganan"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-amber-700"
              >
                <span className="hidden sm:inline">Naik Taraf</span>
                <span className="sm:hidden">Upgrade</span>
              </NavLink>
            ) : (
              <NavLink
                to="/wizard?new=1"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0B7A5C] px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#09644B]"
              >
                <Plus size={14} aria-hidden="true" />
                <span className="hidden sm:inline">Bina Laman</span>
              </NavLink>
            )}

            {/* User Avatar Menu */}
            <div ref={userMenuRef} className="relative hidden sm:block">
              <button
                type="button"
                aria-expanded={userMenuOpen}
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white py-1 pr-2.5 pl-1.5 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
              >
                <span className="grid size-7 place-items-center rounded-lg bg-[#0B7A5C] text-[11px] font-bold text-white">
                  {displayTwoInitials}
                </span>
                <ChevronDown size={13} className="text-[#6B7280]" aria-hidden="true" />
              </button>
              {userMenuOpen ? (
                <div className="absolute top-11 right-0 z-30 w-56 rounded-2xl border border-[#E5E3DC] bg-white p-2 shadow-lg">
                  <div className="border-b border-[#E5E3DC] px-3 py-2">
                    <p className="truncate text-xs font-semibold text-[#111827]">{displayName}</p>
                    <p className="truncate text-[11px] text-[#6B7280]">
                      {session?.email ?? demoUser.email}
                    </p>
                  </div>
                  <NavLink
                    to="/studio/tetapan"
                    onClick={() => setUserMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#374151] hover:bg-[#F5F4F0]"
                  >
                    <Settings size={13} aria-hidden="true" />
                    Tetapan Akaun
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#B91C1C] hover:bg-red-50"
                  >
                    <LogOut size={13} aria-hidden="true" />
                    {loggingOut ? "Sedang log keluar…" : "Log Keluar"}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-6 sm:px-6 lg:py-7">
          {editorNotice ? (
            <div
              role="status"
              className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
                <p className="leading-5">{editorNotice}</p>
              </div>
              <button
                type="button"
                aria-label="Tutup notis"
                onClick={() => setEditorNotice(null)}
                className="grid size-6 shrink-0 place-items-center rounded-lg text-amber-700 hover:bg-amber-100"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ) : null}
          {!hidePageTitle ? (
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#111827] sm:text-[1.75rem]">
                {title}
              </h1>
              {showDemoBanner ? <DemoBanner compact /> : null}
            </div>
          ) : showDemoBanner ? (
            <div className="mb-4 flex justify-end">
              <DemoBanner compact />
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </div>
  );
}
