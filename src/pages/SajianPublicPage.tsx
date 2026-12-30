import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type {
  StorefrontCategory,
  StorefrontProduct,
  StorefrontStoreConfig,
} from "../commerce/kedaiModen/demoStoreData.ts";
import { SajianModenStorefront } from "../commerce/sajianModen/SajianModenStorefront.tsx";
import { fetchPublicStorefront } from "../lib/commerceApi.ts";

export default function SajianPublicPage() {
  const { slug = "" } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    store: StorefrontStoreConfig;
    categories: StorefrontCategory[];
    products: StorefrontProduct[];
  } | null>(null);

  useEffect(() => {
    if (!slug) {
      setError("Alamat restoran tidak sah.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetchPublicStorefront(slug)
      .then((res) => setData(res))
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Restoran tidak dijumpai.");
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FEF7ED] p-6 text-sm text-[#0F6B54]">
        Memuatkan menu restoran…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FEF7ED] p-6 text-center">
        <h1 className="text-lg font-bold text-[#111827]">Restoran Belum Tersedia</h1>
        <p className="max-w-md text-sm text-[#6B7280]">{error}</p>
        <a
          href="/sajian-demo"
          className="inline-flex h-10 items-center rounded-full bg-[#C2410C] px-5 text-xs font-bold text-white"
        >
          Lihat Demo Sajian Moden
        </a>
      </div>
    );
  }

  return (
    <SajianModenStorefront
      mode="live"
      slug={slug}
      store={data.store}
      categories={data.categories}
      products={data.products}
    />
  );
}
