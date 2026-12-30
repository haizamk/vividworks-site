import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ServisLokaStorefront } from "../commerce/servisLoka/ServisLokaStorefront.tsx";
import type {
  ServisLokaBusinessConfig,
  ServisLokaPackageItem,
  ServisLokaPublicTracking,
  ServisLokaSlotItem,
} from "../commerce/servisLoka/demoServisLokaData.ts";
import { laravelIdentityApiBase } from "../lib/identityApi.ts";

export default function ServisLokaPublicPage() {
  const { slug = "", token = "" } = useParams();
  const [data, setData] = useState<{
    business: ServisLokaBusinessConfig;
    packages: ServisLokaPackageItem[];
    slots: ServisLokaSlotItem[];
  } | null>(null);
  const [initialTracking, setInitialTracking] = useState<ServisLokaPublicTracking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    const base = laravelIdentityApiBase();
    const loads: Array<Promise<void>> = [
      fetch(`${base}/api/public/servisloka/${encodeURIComponent(slug)}`, {
        headers: { Accept: "application/json" },
      })
        .then(async (r) => {
          if (!r.ok) {
            const j = (await r.json().catch(() => ({}))) as { message?: string };
            throw new Error(j.message || "Perniagaan servis tidak ditemui.");
          }
          return r.json();
        })
        .then((j) =>
          setData(
            j as {
              business: ServisLokaBusinessConfig;
              packages: ServisLokaPackageItem[];
              slots: ServisLokaSlotItem[];
            },
          ),
        ),
    ];

    if (token) {
      loads.push(
        fetch(
          `${base}/api/public/servisloka/${encodeURIComponent(slug)}/tracking/${encodeURIComponent(token)}`,
          { headers: { Accept: "application/json" } },
        )
          .then((r) => (r.ok ? r.json() : null))
          .then((j: { booking?: ServisLokaPublicTracking } | null) => {
            if (j?.booking) setInitialTracking(j.booking);
          })
          .catch(() => {}),
      );
    }

    Promise.all(loads).catch((e: Error) => setError(e.message));
  }, [slug, token]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7FAFA] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-[#D9E6E5] bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-[#0F2D3A]">Laman Tidak Ditemui</h1>
          <p className="mt-2 text-sm text-[#52656D]">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7FAFA] p-6 text-sm text-[#52656D]">
        Memuatkan laman servis…
      </div>
    );
  }

  return (
    <ServisLokaStorefront
      mode="live"
      slug={slug}
      business={data.business}
      packages={data.packages}
      slots={data.slots}
      initialTracking={initialTracking}
    />
  );
}
