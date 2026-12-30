import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { StayLokaStorefront } from "../commerce/stayLoka/StayLokaStorefront.tsx";
import type {
  StayLokaPropertyConfig,
  StayLokaUnitItem,
} from "../commerce/stayLoka/demoStayLokaData.ts";
import { laravelIdentityApiBase } from "../lib/identityApi.ts";

export default function StayLokaPublicPage() {
  const { slug = "" } = useParams();
  const [data, setData] = useState<{
    property: StayLokaPropertyConfig;
    units: StayLokaUnitItem[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    const base = laravelIdentityApiBase();
    fetch(`${base}/api/public/stayloka/${encodeURIComponent(slug)}`, {
      headers: { Accept: "application/json" },
    })
      .then(async (r) => {
        if (!r.ok) {
          const j = (await r.json().catch(() => ({}))) as { message?: string };
          throw new Error(j.message || "Penginapan tidak ditemui.");
        }
        return r.json();
      })
      .then((j) => setData(j as { property: StayLokaPropertyConfig; units: StayLokaUnitItem[] }))
      .catch((e: Error) => setError(e.message));
  }, [slug]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAF9] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E8E5] bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-[#17211D]">Penginapan Tidak Ditemui</h1>
          <p className="mt-2 text-sm text-[#66736D]">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAF9] p-6 text-sm text-[#66736D]">
        Memuatkan penginapan…
      </div>
    );
  }

  return (
    <StayLokaStorefront
      mode="live"
      slug={slug}
      property={data.property}
      units={data.units}
    />
  );
}
