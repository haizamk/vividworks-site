import { useEffect, useRef, useState } from "react";
import { Menu, Sparkles, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Logo } from "../components/brand/Logo.tsx";
import { futureTarget } from "../lib/actions.ts";
import { useAuthSession } from "../hooks/useAuthSession.ts";
import { isGosmeStudioHost } from "../lib/gosmeApex.ts";
import { gosmeDemoBaseUrl } from "../lib/surfaceMode.ts";
import { frontNav } from "./content.ts";

export function Navbar() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const login = futureTarget("log-masuk");
  const start = futureTarget("bina-website");
  const session = useAuthSession();
  const showStudioNav = isGosmeStudioHost() && Boolean(session);
  const loginHref = showStudioNav ? "/studio" : login.href;
  const startHref = showStudioNav ? "/wizard" : start.href;
  const loginExternal = showStudioNav ? false : login.external;
  const startExternal = showStudioNav ? false : start.external;
  const demoEditorUrl = gosmeDemoBaseUrl();

  useEffect(() => { setOpen(false); }, [location.pathname, location.hash]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header ref={headerRef} className={`gosme-navbar ${scrolled ? "is-scrolled" : ""}`}>
      <div className="gosme-navbar-inner">
        <Link to="/#utama" aria-label="GOSME halaman utama"><Logo tone="light" size="md" /></Link>
        <nav className="gosme-desktop-nav" aria-label="Navigasi utama">
          <NavLink to="/templates">Template</NavLink>
          <a href={demoEditorUrl}>Demo Editor</a>
          <NavLink to="/suite" className="gosme-nav-suite-pill">
            <span className="gosme-suite-dot" aria-hidden="true" />
            <Sparkles size={13} aria-hidden="true" />
            <span>GOSME Suite</span>
            <span className="gosme-suite-badge">Baharu</span>
          </NavLink>
          <a href="/#ciri">Ciri-ciri</a>
          <a href="/#harga">Harga</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <div className="gosme-navbar-actions">
          {loginExternal ? <a href={loginHref} className="gosme-login-link">Log Masuk</a> : <Link to={loginHref} className="gosme-login-link">Log Masuk</Link>}
          {startExternal ? <a href={startHref} className="gosme-nav-cta">Daftar Percuma</a> : <Link to={startHref} className="gosme-nav-cta">Daftar Percuma</Link>}
        </div>
        <button className="gosme-mobile-toggle" type="button" aria-expanded={open} aria-label={open ? "Tutup menu" : "Buka menu"} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      {open ? <nav className="gosme-mobile-nav" aria-label="Navigasi mudah alih">{frontNav.filter((item) => ["utama", "templates", "ciri", "harga", "faq", "hubungi"].includes(item.id)).map((item) => <a key={item.id} href={item.href} onClick={() => setOpen(false)}>{item.label}</a>)}<a href={demoEditorUrl} onClick={() => setOpen(false)}>Demo Editor</a><NavLink to="/suite" className="gosme-nav-suite-pill" onClick={() => setOpen(false)}><span className="gosme-suite-dot" aria-hidden="true" /><Sparkles size={13} aria-hidden="true" /><span>GOSME Suite</span><span className="gosme-suite-badge">Baharu</span></NavLink>{loginExternal ? <a href={loginHref}>Log Masuk</a> : <Link to={loginHref}>Log Masuk</Link>}{startExternal ? <a className="gosme-nav-cta" href={startHref}>Daftar Percuma</a> : <Link className="gosme-nav-cta" to={startHref}>Daftar Percuma</Link>}</nav> : null}
    </header>
  );
}
