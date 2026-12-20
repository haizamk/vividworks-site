import { NavLink } from "react-router-dom";
import { cx } from "../lib/cx.ts";
import type { FutureTarget } from "../lib/actions.ts";

type Item = { id: string; label: string; href: string };

type MobileMenuProps = {
  id: string;
  items: readonly Item[];
  currentId: string;
  login: FutureTarget;
  start: FutureTarget;
  showStudioNav?: boolean;
};

export function MobileMenu({ id, items, currentId, login, start, showStudioNav = false }: MobileMenuProps) {
  const loginHref = showStudioNav ? "/studio" : login.href;
  const loginExternal = showStudioNav ? false : login.external;
  const startHref = showStudioNav ? "/wizard" : start.href;
  const startExternal = showStudioNav ? false : start.external;

  return (
    <div
      id={id}
      className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-hairline-grey bg-gallery-white lg:hidden"
    >
      <nav aria-label="Navigasi mudah alih" className="mx-auto flex w-full max-w-[1300px] flex-col gap-1 px-4 py-5">
        {items.map((item) => {
          const current = item.id === currentId;
          return (
            <NavLink
              key={item.id}
              to={item.href}
              aria-current={current ? "location" : undefined}
              className={cx(
                "rounded-full px-4 py-3 text-[15px] font-medium transition-colors duration-150",
                current
                  ? "bg-mist-grey/70 text-studio-ink"
                  : "text-soft-graphite hover:bg-mist-grey/50 hover:text-studio-ink",
              )}
            >
              {item.label}
            </NavLink>
          );
        })}

        <div className="mt-4 grid gap-2.5 border-t border-hairline-grey pt-4">
          {loginExternal ? (
            <a
              href={loginHref}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-mist-grey/70 px-4 py-2.5 text-sm font-medium text-studio-ink"
            >
              {showStudioNav ? "Papan Pemuka" : "Log Masuk"}
            </a>
          ) : (
            <NavLink
              to={loginHref}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-mist-grey/70 px-4 py-2.5 text-sm font-medium text-studio-ink"
            >
              {showStudioNav ? "Papan Pemuka" : "Log Masuk"}
            </NavLink>
          )}

          {startExternal ? (
            <a
              href={startHref}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-studio-ink px-4 py-2.5 text-sm font-medium text-gallery-white"
            >
              {showStudioNav ? "Bina laman baharu" : "Bina Website Percuma"}
            </a>
          ) : (
            <NavLink
              to={startHref}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-studio-ink px-4 py-2.5 text-sm font-medium text-gallery-white"
            >
              {showStudioNav ? "Bina laman baharu" : "Bina Website Percuma"}
            </NavLink>
          )}
        </div>
      </nav>
    </div>
  );
}
