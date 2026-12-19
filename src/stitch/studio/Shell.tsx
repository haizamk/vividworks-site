import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  BarChart3,
  CreditCard,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "../../components/brand/Logo.tsx";
import { Seo } from "../../components/seo/Seo.tsx";
import { useBodyScrollLock } from "../../hooks/useBodyScrollLock.ts";
import { cx } from "../../lib/cx.ts";
import { clearAuthSession, getAuthSession } from "../../lib/authSession.ts";
import { laravelIdentityApiBase, postLogout } from "../../lib/identityApi.ts";
import { studioApiEnvironmentLabel, studioSeoDescriptionWhenAuthenticated } from "../../lib/saasStudioEnvironment.ts";
import { DemoBanner } from "../DemoBanner.tsx";
import { getActiveProjectId } from "../../lib/projectSession.ts";
import { studioEditorPath } from "../../lib/studioProjectRoutes.ts";
import { demoUser } from "../demo.ts";

type StudioNavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end: boolean;
  badge?: string;
};

function studioNavLinks(showProdStudio: boolean): StudioNavItem[] {
  const demoOnly = !showProdStudio;
  return [
    { to: "/studio", label: "Papan Pemuka", icon: LayoutDashboard, end: true },
    { to: "/studio/laman", label: "Laman Web Saya", icon: Globe, end: false },
    { to: "/studio/ai", label: "AI Generator", icon: Sparkles, end: false, badge: demoOnly ? "Demo" : undefined },
    {
      to: studioEditorPath(getActiveProjectId()),
      label: "Editor visual",
      icon: Wand2,
      end: false,
      badge: demoOnly ? "Demo" : undefined,
    },
    { to: "/studio/analitik", label: "Analisis & Pelawat", icon: BarChart3, end: false },
    { to: "/studio/whatsapp", label: "Integrasi & WhatsApp", icon: MessageCircle, end: false },
    { to: "/studio/langganan", label: "Langganan & Bil", icon: CreditCard, end: false, badge: "Starter" },
    { to: "/studio/tetapan", label: "Tetapan", icon: Settings, end: false },
  ];
}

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
  const links = useMemo(() => studioNavLinks(authenticatedApiStudio), [authenticatedApiStudio]);
  const displayName = session?.email?.split("@")[0] ?? demoUser.name;
  const displayInitial = (session?.email?.[0] ?? "F").toUpperCase();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();
  const drawerRef = useRef<HTMLDivElement>(null);
  useBodyScrollLock(open);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return links.filter((item) => item.label.toLowerCase().includes(needle));
  }, [query, links]);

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

  return (
    <div className="fp-shell min-h-screen bg-surface text-ink lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      <Seo
        title={title}
        description={
          authenticatedApiStudio
            ? studioSeoDescriptionWhenAuthenticated()
            : "Paparan demo studio GOSME. Tiada akaun, bayaran, penerbitan, atau mesej WhatsApp."
        }
        path={pathname}
        noIndex
      />
      <div className={cx("fixed inset-0 z-40 lg:static lg:block", open ? "block" : "hidden lg:block")}>
        <button
          type="button"
          className="absolute inset-0 bg-vivid-navy/50 backdrop-blur-[2px] lg:hidden"
          aria-label="Tutup menu studio"
          onClick={() => setOpen(false)}
        />
        <div
          ref={drawerRef}
          className="relative flex h-full w-[min(100%,18rem)] flex-col border-r border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:w-auto"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-4">
            <NavLink to="/" className="rounded-lg" aria-label="gosme.my, halaman utama">
              <Logo size="sm" />
              <span className="mt-1 block text-[11px] font-medium text-muted">
                {authenticatedApiStudio ? studioApiEnvironmentLabel() : "Studio GOSME · Demo"}
              </span>
            </NavLink>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-xl text-vivid-navy hover:bg-surface lg:hidden"
              onClick={() => setOpen(false)}
              aria-label="Tutup"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Studio" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
            {links.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cx(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-gosme text-white shadow-xs"
                      : "text-ink hover:bg-gosme-soft hover:text-gosme-dark",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon size={18} aria-hidden="true" />
                    <span className="flex-1">{item.label}</span>
                    {"badge" in item && item.badge ? (
                      <span
                        className={cx(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          isActive ? "bg-white/20 text-white" : "bg-gosme-soft text-gosme-dark",
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </>
                )}
              </NavLink>
            ))}
            <NavLink
              to="/templates"
              className="mt-2 flex min-h-10 items-center rounded-xl px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-vivid-navy"
              onClick={() => setOpen(false)}
            >
              Katalog templat
            </NavLink>
          </nav>
          <button
            type="button"
            disabled={loggingOut}
            className="flex min-h-12 cursor-pointer items-center gap-2 border-t border-line px-4 py-3 text-left text-xs font-semibold text-gosme-dark transition-colors hover:bg-gosme-soft disabled:cursor-not-allowed disabled:opacity-50"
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
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Sedang log keluar…" : "Log keluar"}
          </button>
        </div>
      </div>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center gap-2.5 border-b border-line bg-white/95 px-3 py-3 backdrop-blur-md sm:px-6">
          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl text-vivid-navy hover:bg-gosme-soft lg:hidden"
            aria-label="Buka menu studio"
            onClick={() => setOpen(true)}
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          <form
            className="relative min-w-0 flex-1"
            onSubmit={(event) => {
              event.preventDefault();
              const first = matches[0];
              if (first) navigate(first.to);
            }}
          >
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <label htmlFor="carian-studio" className="sr-only">Cari modul studio</label>
            <input
              id="carian-studio"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari laman, editor, analitik…"
              className="h-11 w-full rounded-xl border border-line bg-surface pr-3 pl-10 text-base text-ink placeholder:text-subtle transition-colors focus-visible:border-gosme focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-gosme/20 focus-visible:outline-none sm:text-sm"
            />
            {query.trim() ? (
              <ul className="absolute top-12 right-0 left-0 z-20 overflow-hidden rounded-xl border border-line bg-white shadow-elevated">
                {matches.length === 0 ? (
                  <li className="px-3.5 py-3 text-sm text-muted">Tiada modul yang sepadan.</li>
                ) : (
                  matches.map((item) => (
                    <li key={item.to}>
                      <button
                        type="button"
                        className="block w-full cursor-pointer px-3.5 py-2.5 text-left text-sm font-medium text-ink hover:bg-gosme-soft hover:text-gosme-dark"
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
          <NavLink
            to="/wizard"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-gosme px-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-gosme-dark"
          >
            <Plus size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Bina laman baharu</span>
          </NavLink>
          <p className="hidden items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-semibold text-vivid-navy md:flex">
            <span className="grid size-7 place-items-center rounded-full bg-gosme text-white">{displayInitial}</span>
            <span className="max-w-[9rem] truncate">{displayName}</span>
            <span className="font-medium text-muted">{session?.email ? "Akaun" : "Demo"}</span>
          </p>
        </header>
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-vivid-navy sm:text-[1.75rem]">{title}</h1>
            {showDemoBanner ? <DemoBanner compact /> : null}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
