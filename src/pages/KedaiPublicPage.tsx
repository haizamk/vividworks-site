import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { KedaiModenStorefront } from "../commerce/kedaiModen/KedaiModenStorefront.tsx";
import type {
  StorefrontCategory,
  StorefrontProduct,
  StorefrontStoreConfig,
} from "../commerce/kedaiModen/demoStoreData.ts";
import { fetchPublicStorefront } from "../lib/commerceApi.ts";

export default function KedaiPublicPage() {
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
      setError("Alamat kedai tidak sah.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetchPublicStorefront(slug)
      .then((res) => setData(res))
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Kedai tidak dijumpai.");
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6 text-sm text-[#64748B]">
        Memuatkan kedai…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-6 text-center">
        <h1 className="text-lg font-bold text-[#111827]">Kedai Belum Tersedia</h1>
        <p className="max-w-md text-sm text-[#64748B]">
          {error || "Kedai ini mungkin belum diterbitkan atau sedang dikemas kini."}
        </p>
        <a
          href="/kedai-demo"
          className="inline-flex h-10 items-center rounded-full bg-[#0F6B54] px-5 text-xs font-semibold text-white"
        >
          Lihat Demo Kedai Moden
        </a>
      </div>
    );
  }

  return (
    <KedaiModenStorefront
      mode="live"
      slug={slug}
      store={data.store}
      categories={data.categories}
      products={data.products}
    />
  );
}
