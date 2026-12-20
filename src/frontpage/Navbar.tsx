import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { Logo } from "../components/brand/Logo.tsx";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock.ts";
import { futureTarget } from "../lib/actions.ts";
import { cx } from "../lib/cx.ts";
import { useAuthSession } from "../hooks/useAuthSession.ts";
import { isGosmeStudioHost } from "../lib/gosmeApex.ts";
import { frontNav } from "./content.ts";
import { MobileMenu } from "./MobileMenu.tsx";

const focusableSelector = "a[href], button:not([disabled])";

function currentSection(hash: string): string {
  const id = decodeURIComponent(hash.replace("#", ""));
  if (frontNav.some((item) => item.id === id)) return id;
  return "utama";
}

export function Navbar() {
  const location = useLocation();
  const locationKey = `${location.pathname}${location.hash}`;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const login = futureTarget("log-masuk");
  const start = futureTarget("bina-website");
  const session = useAuthSession();
  const showStudioNav = isGosmeStudioHost() && Boolean(session);
  const currentId = currentSection(location.hash);

  useBodyScrollLock(open);

  useEffect(() => {
    setOpen(false);
  }, [locationKey]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const header = headerRef.current;
    const visible = () =>
      header
        ? [...header.querySelectorAll<HTMLElement>(focusableSelector)].filter(
            (element) => element.getClientRects().length > 0,
          )
        : [];
    visible()[0]?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const items = visible();
      const first = items[0];
      const last = items[items.length - 1];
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

  const loginHref = showStudioNav ? "/studio" : login.href;
  const loginExternal = showStudioNav ? false : login.external;
  const startHref = showStudioNav ? "/wizard" : start.href;
  const startExternal = showStudioNav ? false : start.external;

  return (
    <>
      <header
        ref={headerRef}
        className={cx(
          "sticky top-0 z-50 border-b bg-gallery-white/95 backdrop-blur-sm transition-colors duration-200",
          scrolled || open ? "border-hairline-grey" : "border-transparent",
        )}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1300px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <NavLink to="/#utama" aria-label="gosme.my, halaman utama" className="shrink-0 rounded-full">
              <Logo size="sm" />
            </NavLink>

            <span className="hidden h-4 w-px bg-hairline-grey lg:block" aria-hidden="true" />

            <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
              {frontNav.map((item) => {
                const current = item.id === currentId;
                return (
                  <NavLink
                    key={item.id}
                    to={item.href}
                    aria-current={current ? "location" : undefined}
                    className={cx(
                      "rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors duration-150",
                      current
                        ? "bg-mist-grey/70 text-studio-ink"
                        : "text-soft-graphite hover:bg-mist-grey/50 hover:text-studio-ink",
                    )}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {loginExternal ? (
              <a
                href={loginHref}
                className="inline-flex min-h-9 items-center justify-center rounded-full bg-mist-grey/70 px-4 py-1.5 text-[13px] font-medium text-studio-ink transition-colors duration-150 hover:bg-mist-grey"
              >
                {showStudioNav ? "Papan Pemuka" : "Log Masuk"}
              </a>
            ) : (
              <NavLink
                to={loginHref}
                className="inline-flex min-h-9 items-center justify-center rounded-full bg-mist-grey/70 px-4 py-1.5 text-[13px] font-medium text-studio-ink transition-colors duration-150 hover:bg-mist-grey"
              >
                {showStudioNav ? "Papan Pemuka" : "Log Masuk"}
              </NavLink>
            )}

            {startExternal ? (
              <a
                href={startHref}
                className="inline-flex min-h-9 items-center justify-center rounded-full bg-studio-ink px-4 py-1.5 text-[13px] font-medium text-gallery-white transition-opacity duration-150 hover:opacity-90"
              >
                {showStudioNav ? "Bina laman baharu" : "Bina Website Percuma"}
              </a>
            ) : (
              <NavLink
                to={startHref}
                className="inline-flex min-h-9 items-center justify-center rounded-full bg-studio-ink px-4 py-1.5 text-[13px] font-medium text-gallery-white transition-opacity duration-150 hover:opacity-90"
              >
                {showStudioNav ? "Bina laman baharu" : "Bina Website Percuma"}
              </NavLink>
            )}
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            className="grid size-10 place-items-center rounded-full border border-hairline-grey text-studio-ink transition-colors duration-150 hover:bg-mist-grey/60 lg:hidden"
            aria-expanded={open}
            aria-controls="menu-frontpage"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
            <span className="sr-only">{open ? "Tutup menu" : "Buka menu"}</span>
          </button>
        </div>
      </header>

      {open ? (
        <MobileMenu
          key={locationKey}
          id="menu-frontpage"
          items={frontNav}
          currentId={currentId}
          login={login}
          start={start}
          showStudioNav={showStudioNav}
        />
      ) : null}
    </>
  );
}
