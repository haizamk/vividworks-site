// pragma: allowlist secret
import { MoreHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

export type ActionMenuItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  tone?: "default" | "danger";
  disabled?: boolean;
  hidden?: boolean;
  separatorBefore?: boolean;
  to?: string;
  onSelect?: () => void;
};

export type ActionMenuProps = {
  items: ActionMenuItem[];
  triggerLabel?: string;
  triggerContent?: ReactNode;
  triggerClassName?: string;
  align?: "left" | "right";
};

export function ActionMenu({
  items,
  triggerLabel = "Tindakan",
  triggerContent,
  triggerClassName,
  align = "right",
}: ActionMenuProps) {
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const visibleItems = items.filter((item) => !item.hidden);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  const focusableItems = (): HTMLElement[] => {
    if (!menuRef.current) return [];
    return Array.from(
      menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled]):not([aria-disabled="true"])'),
    );
  };

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const els = focusableItems();
    if (els.length === 0) return;
    const currentIndex = els.indexOf(document.activeElement as HTMLElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      els[(currentIndex + 1) % els.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      els[(currentIndex - 1 + els.length) % els.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      els[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      els[els.length - 1]?.focus();
    }
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => focusableItems()[0]?.focus());
    }
  };

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerContent ? triggerLabel : triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={
          triggerClassName ??
          "grid size-8 cursor-pointer place-items-center rounded-lg border border-slate-400/20 bg-[#0B1324] text-slate-300 transition-colors hover:border-slate-400/40 hover:bg-slate-800/80 hover:text-white"
        }
      >
        {triggerContent ?? <MoreHorizontal size={16} aria-hidden="true" />}
      </button>

      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          onKeyDown={handleMenuKeyDown}
          className={`absolute z-40 mt-1.5 min-w-48 rounded-xl border border-slate-400/25 bg-[#14223B] p-1.5 shadow-2xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {visibleItems.map((item) => {
            const itemClasses = `flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
              item.tone === "danger"
                ? "text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
                : "text-slate-200 hover:bg-white/10 hover:text-white"
            } ${item.disabled ? "cursor-not-allowed opacity-45" : ""}`;

            return (
              <div key={item.id}>
                {item.separatorBefore ? (
                  <hr aria-hidden="true" className="my-1 border-slate-400/15" />
                ) : null}
                {item.to && !item.disabled ? (
                  <Link
                    role="menuitem"
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className={itemClasses}
                  >
                    {item.icon ? (
                      <span className="shrink-0 opacity-85" aria-hidden="true">
                        {item.icon}
                      </span>
                    ) : null}
                    <span className="truncate">{item.label}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      if (item.disabled) return;
                      setOpen(false);
                      item.onSelect?.();
                    }}
                    className={itemClasses}
                  >
                    {item.icon ? (
                      <span className="shrink-0 opacity-85" aria-hidden="true">
                        {item.icon}
                      </span>
                    ) : null}
                    <span className="truncate">{item.label}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
