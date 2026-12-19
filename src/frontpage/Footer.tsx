import { Link } from "react-router-dom";
import { Logo } from "../components/brand/Logo.tsx";
import { Container } from "../components/layout/Container.tsx";
import { site } from "../data/site.ts";
import { frontNav } from "./content.ts";

const more = [
  { label: "Hubungi", href: "/contact" },
  { label: "Privasi", href: "/privacy" },
  { label: "Terma", href: "/terms" },
  { label: "Akan Datang", href: "/akan-datang" },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Link to="/#utama" className="inline-flex items-center rounded-lg" aria-label="gosme.my, halaman utama">
            <Logo size="md" />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-muted">{site.footerDescription}</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-vivid-navy">Pada halaman ini</h2>
          <ul className="mt-4 space-y-2">
            {frontNav.map((item) => (
              <li key={item.id}>
                <Link to={item.href} className="text-sm text-muted transition-colors hover:text-gosme">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-vivid-navy">Halaman lain</h2>
          <ul className="mt-4 space-y-2">
            {more.map((item) => (
              <li key={item.href}>
                <Link to={item.href} className="text-sm text-muted transition-colors hover:text-gosme">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
      <div className="border-t border-line">
        <Container className="py-5 text-sm text-muted">
          <p>© {site.year} gosme.my. Hak cipta terpelihara.</p>
        </Container>
      </div>
    </footer>
  );
}
