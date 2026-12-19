import { useState } from "react";
import type { KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "../../lib/cx.ts";

export type AccordionItem = {
  id: string;
  question: string;
  answer: string;
};

export type AccordionProps = {
  items: AccordionItem[];
  tone?: "vivid" | "gosme";
};

export function Accordion({ items, tone = "vivid" }: AccordionProps) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  function moveFocus(index: number) {
    const item = items[index];
    if (!item) return;
    document.getElementById(`soalan-${item.id}`)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus((index + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus((index - 1 + items.length) % items.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocus(0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocus(items.length - 1);
    }
  }

  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      {items.map((item, index) => {
        const open = openId === item.id;
        const panelId = `jawapan-${item.id}`;
        const buttonId = `soalan-${item.id}`;
        return (
          <div key={item.id}>
            <h3 className="m-0 text-base font-semibold">
              <button
                id={buttonId}
                type="button"
                className={cx(
                  "flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-vivid-navy transition-colors hover:bg-surface/80 focus-visible:outline-2 focus-visible:-outline-offset-2",
                  tone === "gosme" ? "focus-visible:outline-gosme" : "focus-visible:outline-vivid-blue",
                )}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenId(open ? null : item.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                <span>{item.question}</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className={cx(
                    "shrink-0 transition-transform duration-200",
                    tone === "gosme" ? "text-gosme" : "text-vivid-blue",
                    open && "rotate-180",
                  )}
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={cx("grid transition-[grid-template-rows] duration-200", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
            >
              <div className="overflow-hidden" aria-hidden={open ? undefined : true}>
                <p className="px-5 pb-5 text-sm leading-7 text-muted">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
