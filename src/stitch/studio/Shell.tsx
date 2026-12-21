import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  BarChart3,
  CreditCard,
  Globe,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  X,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "../../components/brand/Logo.tsx";
import { Seo } from "../../components/seo/Seo.tsx";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock.ts";
import { cx } from "../../lib/cx.ts";
import { clearAuthSession, getAuthSession } from "../../lib/authSession.ts";
import { laravelIdentityApiBase, postLogout, postOnboarding } from "../../lib/identityApi.ts";
import { listProjects } from "../../lib/projectApi.ts";
import { studioApiEnvironmentLabel, studioSeoDescriptionWhenAuthenticated } from "../../lib/saasStudioEnvironment.ts";
import { DemoBanner } from "../DemoBanner.tsx";
import { demoUser } from "../demo.ts";

type StudioNavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end: boolean;
  matchPaths?: readonly string[];
};

const coreStudioNav: readonly StudioNavItem[] = [
  { to: "/studio", label: "Papan Pemuka", icon: LayoutDashboard, end: true },
  {
    to: "/studio/laman",
    label: "Laman Web Saya",
    icon: Globe,
    end: false,
    matchPaths: ["/studio/laman", "/studio/editor", "/studio/preview"],
  },
  {
    to: "/studio/analitik",
    label: "Analitik & Saluran",
    icon: BarChart3,
    end: false,
    matchPaths: ["/studio/analitik", "/studio/whatsapp"],
  },
  { to: "/studio/langganan", label: "Langganan & Bil", icon: CreditCard, end: false },
  { to: "/studio/tiket", label: "Tiket Sokongan", icon: LifeBuoy, end: false },
  { to: "/studio/tetapan", label: "Tetapan", icon: Settings, end: false },
];

export function StudioShell({
  title,
  children,
  hideDemoBanner = false,
}: {
  title: string;
  children: ReactNode;
  hideDemoBanner?: boolean;
}) {
  const { pathname } = useLocation();
  const session = getAuthSession();
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const authenticatedApiStudio = Boolean(session) && apiConfigured;
  const showDemoBanner = !hideDemoBanner && !authenticatedApiStudio;
  const displayName = session?.email?.split("@")[0] ?? demoUser.name;
  const displayInitial = (session?.email?.[0] ?? "G").toUpperCase();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [starterLimitReached, setStarterLimitReached] = useState(false);
  const navigate = useNavigate();
  const drawerRef = useRef<HTMLDivElement>(null);
  useBodyScrollLock(open);

  useEffect(() => {
    if (!authenticatedApiStudio) return;
    let cancelled = false;
    void Promise.all([
      postOnboarding().catch(() => null),
      listProjects({ page: 1, perPage: 1 }).catch(() => null),
    ]).then(([onboarding, projects]) => {
      if (cancelled) return;
      const plan = (onboarding?.plan_code ?? "starter").toLowerCase();
      const isFreePlan = plan === "starter" || plan === "free";
      const total = projects?.meta?.total ?? projects?.data?.length ?? 0;
      setStarterLimitReached(isFreePlan && total >= 1);
    });
    return () => {
      cancelled = true;
    };
  }, [authenticatedApiStudio]);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return coreStudioNav.filter((item) => item.label.toLowerCase().includes(needle));
  }, [query]);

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

  return (
    <div className="fp-shell min-h-screen bg-[#F9F9F8] text-[#18181B] lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)]">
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

      {/* Slim editorial light sidebar (Concept D — Modular Bento Command) */}
      <div className={cx("fixed inset-0 z-40 lg:static lg:block", open ? "block" : "hidden lg:block")}>
        <button
          type="button"
          className="absolute inset-0 bg-[#051303]/45 backdrop-blur-[1px] lg:hidden"
          aria-label="Tutup menu studio"
          onClick={() => setOpen(false)}
        />
        <aside
          ref={drawerRef}
          className="relative flex h-full w-[min(100%,16rem)] flex-col border-r border-[#E8EAE8] bg-white lg:sticky lg:top-0 lg:h-screen lg:w-auto"
        >
          <div className="flex h-16 items-center justify-between border-b border-[#E8EAE8] px-4">
            <NavLink to="/" className="rounded-full" aria-label="gosme.my, halaman utama">
              <Logo size="sm" />
            </NavLink>
            <button
              type="button"
              className="grid size-9 place-items-center rounded-full border border-[#E8EAE8] text-[#051303] hover:bg-[#F3F4F3] lg:hidden"
              onClick={() => setOpen(false)}
              aria-label="Tutup"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="px-4 pt-4 pb-1">
            <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">
              {authenticatedApiStudio ? studioApiEnvironmentLabel() : "GOSME STUDIO · DEMO"}
            </p>
          </div>

          <nav aria-label="Navigasi Studio" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-3">
            {coreStudioNav.map((item) => {
              const active = isNavItemActive(item);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex min-h-10 items-center gap-2.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-all duration-150",
                    active
                      ? "bg-[#051303] text-white"
                      : "text-[#3F4740] hover:bg-[#F3F4F3] hover:text-[#051303]",
                  )}
                >
                  <item.icon size={16} aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="border-t border-[#E8EAE8] p-3">
            <button
              type="button"
              disabled={loggingOut}
              className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-full px-3.5 py-2 text-left text-xs font-medium text-[#52525B] transition-colors duration-150 hover:bg-[#F3F4F3] hover:text-[#051303] disabled:cursor-not-allowed disabled:opacity-50"
              onClick={async () => {
                setLoggingOut(true);
                try {
                  await postLogout();
                } finally {
                  clearAuthSession();
                  setLoggingOut(false);
                  navigate("/login", { replace: true });
                }
              }}
            >
              <LogOut size={14} aria-hidden="true" />
              {loggingOut ? "Sedang log keluar…" : "Log Keluar"}
            </button>
          </div>
        </aside>
      </div>

      {/* Main editorial Bento workspace */}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E8EAE8] bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-[#E8EAE8] text-[#051303] hover:bg-[#F3F4F3] lg:hidden"
              aria-label="Buka menu studio"
              onClick={() => setOpen(true)}
            >
              <Menu size={16} aria-hidden="true" />
            </button>
            <p className="truncate font-mono text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
              GOSME STUDIO <span className="text-[#D4D4CE]">/</span>{" "}
              <span className="text-[#051303]">{title}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <form
              className="relative hidden w-56 md:block"
              onSubmit={(event) => {
                event.preventDefault();
                const first = matches[0];
                if (first) {
                  setQuery("");
                  navigate(first.to);
                }
              }}
            >
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#71717A]"
                aria-hidden="true"
              />
              <label htmlFor="carian-studio" className="sr-only">
                Cari modul studio
              </label>
              <input
                id="carian-studio"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari modul…"
                className="h-9 w-full rounded-full border border-[#E8EAE8] bg-[#F9F9F8] pr-3 pl-9 text-xs text-[#051303] placeholder:text-[#71717A] transition-colors focus:border-[#051303] focus:bg-white focus:outline-none"
              />
              {query.trim() ? (
                <ul className="absolute top-11 right-0 left-0 z-20 overflow-hidden border border-[#E8EAE8] bg-white">
                  {matches.length === 0 ? (
                    <li className="px-3.5 py-2.5 text-xs text-[#52525B]">Tiada modul sepadan.</li>
                  ) : (
                    matches.map((item) => (
                      <li key={item.to}>
                        <button
                          type="button"
                          className="block w-full cursor-pointer px-3.5 py-2 text-left text-xs font-medium text-[#051303] hover:bg-[#F3F4F3]"
                          onClick={() => {
                            setQuery("");
                            navigate(item.to);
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

            {starterLimitReached ? (
              <NavLink
                to="/studio/langganan"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-amber-600 px-4 text-xs font-medium text-white transition-opacity duration-150 hover:opacity-90"
              >
                <span className="hidden sm:inline">Naik Taraf</span>
                <span className="sm:hidden">Upgrade</span>
              </NavLink>
            ) : (
              <NavLink
                to="/wizard?new=1"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#051303] px-4 text-xs font-medium text-white transition-opacity duration-150 hover:opacity-90"
              >
                <Plus size={14} aria-hidden="true" />
                <span className="hidden sm:inline">Bina Laman</span>
              </NavLink>
            )}

            <div className="hidden items-center gap-2 rounded-full border border-[#E8EAE8] bg-[#F9F9F8] py-1 pr-3 pl-1 text-xs font-medium text-[#051303] sm:flex">
              <span className="grid size-6 place-items-center rounded-full bg-[#0F6B54] text-[11px] font-semibold text-white">
                {displayInitial}
              </span>
              <span className="max-w-[7.5rem] truncate">{displayName}</span>
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:py-8">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#051303] sm:text-[1.75rem]">
              {title}
            </h1>
            {showDemoBanner ? <DemoBanner compact /> : null}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
