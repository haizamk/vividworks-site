import { breadcrumbNode, graph, organizationNodes } from "../lib/schema.ts";
import { Seo } from "../components/seo/Seo.tsx";
import { TemplateGallery } from "../components/templates/TemplateGallery.tsx";

const description =
  "Koleksi 20 templat editorial gosme.my yang direka khusus untuk perniagaan Malaysia — responsif, pantas dan sedia disesuaikan tanpa kod.";

export default function TemplatesPage() {
  return (
    <div className="bg-[#F9F9F8] text-[#18181B]">
      <Seo
        title="20 Templat Industri Malaysia · GOSME"
        description={description}
        path="/templates"
        jsonLd={graph([
          ...organizationNodes("/templates"),
          breadcrumbNode([
            { name: "Utama", path: "/" },
            { name: "Template", path: "/templates" },
          ]),
        ])}
      />

      <header className="border-b border-[#E4E4E0] bg-[#F9F9F8] py-16 sm:py-24">
        <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="font-mono text-xs font-medium tracking-widest text-[#065F46] uppercase">
                ARKIB TEMPLAT · 20 INDUSTRI MALAYSIA
              </p>
              <h1 className="mt-4 text-4xl leading-[1.06] font-semibold tracking-tight text-[#18181B] sm:text-5xl">
                Reka bentuk matang untuk setiap jenis perniagaan.
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm leading-6 text-[#52525B] sm:text-[15px]">
                Setiap templat dibina dengan tipografi berstruktur, sempadan halus dan paparan mudah alih yang kemas.
                Pilih arah visual anda dan biarkan AI menyusun kandungan.
              </p>
            </div>
          </div>
        </div>
      </header>

      <section className="py-14 sm:py-20" aria-label="Galeri 20 templat GOSME">
        <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
          <TemplateGallery />
        </div>
      </section>
    </div>
  );
}
