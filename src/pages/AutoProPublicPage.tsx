import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AutoProStorefront } from "../commerce/autoPro/AutoProStorefront.tsx";
import type {
  AutoProCategoryItem,
  AutoProFullTracking,
  AutoProPackageItem,
  AutoProSlotItem,
  AutoProWorkshopConfig,
} from "../commerce/autoPro/demoAutoProData.ts";
import { laravelIdentityApiBase } from "../lib/identityApi.ts";

export default function AutoProPublicPage() {
  const { slug = "", token = "" } = useParams();
  const [data, setData] = useState<{
    workshop: AutoProWorkshopConfig;
    categories: AutoProCategoryItem[];
    packages: AutoProPackageItem[];
    slots: AutoProSlotItem[];
  } | null>(null);
  const [initialTracking, setInitialTracking] = useState<AutoProFullTracking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    const base = laravelIdentityApiBase();
    const tasks: Array<Promise<void>> = [
      fetch(`${base}/api/public/autopro/${encodeURIComponent(slug)}`, {
        headers: { Accept: "application/json" },
      })
        .then(async (r) => {
          if (!r.ok) {
            const j = (await r.json().catch(() => ({}))) as { message?: string };
            throw new Error(j.message || "Bengkel tidak ditemui.");
          }
          return r.json();
        })
        .then((j) =>
          setData(
            j as {
              workshop: AutoProWorkshopConfig;
              categories: AutoProCategoryItem[];
              packages: AutoProPackageItem[];
              slots: AutoProSlotItem[];
            },
          ),
        ),
    ];

    if (token) {
      tasks.push(
        fetch(
          `${base}/api/public/autopro/${encodeURIComponent(slug)}/tracking/${encodeURIComponent(token)}`,
          { headers: { Accept: "application/json" } },
        )
          .then((r) => (r.ok ? r.json() : null))
          .then((j: { job?: AutoProFullTracking } | null) => {
            if (j?.job) setInitialTracking(j.job);
          })
          .catch(() => {}),
      );
    }

    Promise.all(tasks).catch((e: Error) => setError(e.message));
  }, [slug, token]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141920] p-6 text-center text-white">
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#1E2631] p-8">
          <h1 className="text-xl font-bold">Bengkel Tidak Ditemui</h1>
          <p className="mt-2 text-sm text-slate-300">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141920] p-6 text-sm text-slate-300">
        Memuatkan laman bengkel…
      </div>
    );
  }

  return (
    <AutoProStorefront
      mode="live"
      slug={slug}
      workshop={data.workshop}
      categories={data.categories}
      packages={data.packages}
      slots={data.slots}
      initialTracking={initialTracking}
    />
  );
}
