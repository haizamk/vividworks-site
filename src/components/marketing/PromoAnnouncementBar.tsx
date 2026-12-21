import { useEffect, useState } from "react";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";

type ActivePromo = {
  id: string;
  code: string;
  label: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  plan_code: string | null;
};

export function PromoAnnouncementBar() {
  const [promo, setPromo] = useState<ActivePromo | null>(null);
  const apiBase = laravelIdentityApiBase();

  useEffect(() => {
    if (!apiBase) return;
    let cancelled = false;
    void fetch(`${apiBase}/api/public/promotions/active`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.frontpage_banner) return;
        setPromo(json.frontpage_banner as ActivePromo);
      })
      .catch(() => {
        // fail silently on marketing site
      });
    return () => {
      cancelled = true;
    };
  }, [apiBase]);

  if (!promo) return null;

  const discountLabel =
    promo.discount_type === "percent"
      ? `${promo.discount_value}%`
      : `RM ${promo.discount_value.toFixed(2)}`;

  return (
    <div className="bg-[#051303] px-4 py-2 text-center text-xs text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span className="rounded-full bg-[#0F6B54] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase">
          Promosi
        </span>
        <span>
          {promo.label} — diskaun <strong>{discountLabel}</strong> dengan kod{" "}
          <code className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-semibold">{promo.code}</code>
        </span>
        <a
          href="/#harga"
          className="font-semibold text-[#8CD6BE] underline underline-offset-4 hover:text-white"
        >
          Lihat Harga
        </a>
      </div>
    </div>
  );
}
