import { useMemo, useState } from "react";
import { ArrowUpRight, Eye, Monitor, Search, Smartphone } from "lucide-react";
import { templateCategories, templates } from "../../data/templates.ts";
import type { TemplateItem } from "../../data/templates.ts";
import { futureTarget } from "../../lib/actions.ts";
import { cx } from "../../lib/cx.ts";
import { Modal } from "../ui/Modal.tsx";
import { PreviewImage } from "./PreviewImage.tsx";

type Device = "desktop" | "mobile";

export function TemplateGallery({ showFilters = true }: { showFilters?: boolean }) {
  const [category, setCategory] = useState<(typeof templateCategories)[number]>("Semua");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<TemplateItem | null>(null);
  const [device, setDevice] = useState<Device>("desktop");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return templates.filter((item) => {
      const inCategory = category === "Semua" || item.category === category;
      if (!inCategory) return false;
      if (!needle) return true;
      return [item.name, item.category, item.description, item.sampleName].some((value) =>
        value.toLowerCase().includes(needle),
      );
    });
  }, [category, query]);

  function reset() {
    setCategory("Semua");
    setQuery("");
  }

  const showSpotlight = showFilters && category === "Semua" && query.trim() === "" && visible.length > 1;
  const spotlight = showSpotlight ? visible[0] : null;
  const rest = showSpotlight ? visible.slice(1) : visible;

  const preview = active
    ? {
        src: device === "desktop" ? active.image : active.mobileImage,
        alt: device === "desktop" ? active.alt : active.mobileAlt,
        width: device === "desktop" ? 960 : 390,
        height: device === "desktop" ? 600 : 844,
      }
    : null;
  const selectTarget = active ? futureTarget("pilih-template", { template: active.id }) : null;

  return (
    <div>
      {showFilters ? (
        <div className="border-b border-[#E4E4E0] pb-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 flex-1">
              <p id="penapis-template" className="font-mono text-xs font-medium tracking-widest text-[#52525B] uppercase">
                TAPIS MENGIKUT INDUSTRI ({visible.length} / {templates.length})
              </p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby="penapis-template">
                {templateCategories.map((item) => {
                  const selected = item === category;
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setCategory(item)}
                      className={cx(
                        "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ease-out",
                        selected
                          ? "border-[#18181B] bg-[#18181B] text-[#F9F9F8]"
                          : "border-[#E4E4E0] bg-white text-[#52525B] hover:border-[#18181B]/40 hover:text-[#18181B]",
                      )}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="w-full lg:w-72">
              <label
                htmlFor="carian-template"
                className="font-mono text-xs font-medium tracking-widest text-[#52525B] uppercase"
              >
                Cari templat
              </label>
              <div className="relative mt-2">
                <Search
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  id="carian-template"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cth. klinik, kafe, guaman"
                  className="h-10 w-full rounded-full border border-[#E4E4E0] bg-white pr-4 pl-9 text-sm text-[#18181B] placeholder:text-[#71717A] transition-all duration-200 ease-out focus:border-[#065F46] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="mt-10 border border-dashed border-[#D4D4CE] bg-white px-6 py-20 text-center">
          <p className="font-mono text-xs tracking-widest text-[#52525B] uppercase">TIADA PADANAN</p>
          <p className="mt-2 text-lg font-semibold tracking-tight text-[#18181B]">
            Tiada templat sepadan dengan carian anda
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#52525B]">
            Cuba pilih kategori industri lain atau set semula carian untuk melihat kesemua {templates.length} templat GOSME.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-[#18181B] bg-white px-5 py-2 text-xs font-medium text-[#18181B] transition-all duration-200 ease-out hover:bg-[#18181B] hover:text-white"
          >
            Set semula penapis
          </button>
        </div>
      ) : (
        <div className={cx(showFilters && "mt-10")}>
          {/* Asymmetric Editorial Spotlight Card (first template) */}
          {spotlight ? (
            <article className="mb-8 grid border border-[#E4E4E0] bg-white transition-all duration-200 ease-out hover:border-[#18181B]/35 lg:grid-cols-12">
              <div className="border-b border-[#E4E4E0] bg-[#F2F2EF] lg:col-span-7 lg:border-r lg:border-b-0">
                <PreviewImage
                  src={spotlight.image}
                  alt={spotlight.alt}
                  width={960}
                  height={600}
                  eager
                  className="aspect-[16/10] w-full"
                />
              </div>
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium tracking-widest text-[#065F46] uppercase">
                      01 · {spotlight.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full border border-[#065F46]/25 bg-[#ECFDF5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#065F46]">
                        v{spotlight.version}
                      </span>
                      <span className="rounded-full border border-[#9A3B1E]/30 bg-[#FEF2EE] px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-widest text-[#9A3B1E] uppercase">
                        FEATURED #1
                      </span>
                    </div>
                  </div>
                  <h2 className="mt-4 text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
                    {spotlight.name}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-[#52525B]">Contoh jenama: {spotlight.sampleName}</p>
                  <p className="mt-4 text-sm leading-6 text-[#52525B]">{spotlight.description}</p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#E4E4E0] pt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setActive(spotlight);
                      setDevice("desktop");
                    }}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[#E4E4E0] bg-white px-4 py-2 text-xs font-medium text-[#18181B] transition-all duration-200 ease-out hover:border-[#18181B]"
                  >
                    <Eye size={14} aria-hidden="true" />
                    Pratonton
                  </button>
                  {(() => {
                    const target = futureTarget("pilih-template", { template: spotlight.id });
                    return (
                      <a
                        href={target.href}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#18181B] px-5 py-2 text-xs font-medium text-white transition-all duration-200 ease-out hover:bg-[#065F46]"
                      >
                        Pilih Templat
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    );
                  })()}
                </div>
              </div>
            </article>
          ) : null}

          {/* Clean Hairline-Bordered Bento Grid for remaining templates */}
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((item, idx) => {
              const target = futureTarget("pilih-template", { template: item.id });
              const displayIndex = showSpotlight ? idx + 2 : idx + 1;
              return (
                <li key={item.id}>
                  <article className="group flex h-full flex-col border border-[#E4E4E0] bg-white transition-all duration-200 ease-out hover:border-[#18181B]/40">
                    <div className="overflow-hidden border-b border-[#E4E4E0] bg-[#F2F2EF]">
                      <PreviewImage
                        src={item.image}
                        alt={item.alt}
                        width={960}
                        height={600}
                        className="aspect-[16/10] w-full transition-transform duration-200 ease-out group-hover:scale-[1.015]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium tracking-widest text-[#065F46] uppercase">
                          {String(displayIndex).padStart(2, "0")} · {item.category}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {item.flagship ? (
                            <span className="rounded-full border border-[#EA580C]/30 bg-[#FFF7ED] px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-[#C2410C] uppercase">
                              PILIHAN UTAMA
                            </span>
                          ) : null}
                          <span className="rounded-full border border-[#E4E4E0] bg-[#F9F9F8] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#52525B]">
                            v{item.version}
                          </span>
                          <span
                            className="size-2.5 shrink-0 rounded-full border border-black/10"
                            style={{ backgroundColor: item.defaultPrimaryColor }}
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      <h3 className="mt-3 text-lg font-semibold tracking-tight text-[#18181B]">{item.name}</h3>
                      <p className="mt-0.5 font-mono text-[11px] text-[#71717A]">{item.sampleName}</p>
                      <p className="mt-3 flex-1 text-sm leading-6 text-[#52525B]">{item.description}</p>

                      <div className="mt-5 flex items-center gap-2 border-t border-[#E4E4E0] pt-4">
                        <button
                          type="button"
                          onClick={() => {
                            setActive(item);
                            setDevice("desktop");
                          }}
                          className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E4E4E0] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-all duration-200 ease-out hover:border-[#18181B]"
                        >
                          <Eye size={13} aria-hidden="true" />
                          Pratonton
                        </button>
                        <a
                          href={target.href}
                          className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-full bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white transition-all duration-200 ease-out hover:bg-[#065F46]"
                        >
                          Pilih
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <Modal
        open={active !== null}
        title={active ? active.name : "Pratonton"}
        description={active ? `${active.category} · v${active.version} · Contoh jenama ${active.sampleName}` : undefined}
        onClose={() => setActive(null)}
      >
        {active && preview && selectTarget ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-full border border-[#E4E4E0] bg-[#F9F9F8] p-1" role="group" aria-label="Saiz pratonton">
                <button
                  type="button"
                  aria-pressed={device === "desktop"}
                  onClick={() => setDevice("desktop")}
                  className={cx(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-all duration-200 ease-out",
                    device === "desktop" ? "bg-[#18181B] text-white" : "text-[#52525B] hover:text-[#18181B]",
                  )}
                >
                  <Monitor size={14} aria-hidden="true" />
                  Desktop
                </button>
                <button
                  type="button"
                  aria-pressed={device === "mobile"}
                  onClick={() => setDevice("mobile")}
                  className={cx(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-all duration-200 ease-out",
                    device === "mobile" ? "bg-[#18181B] text-white" : "text-[#52525B] hover:text-[#18181B]",
                  )}
                >
                  <Smartphone size={14} aria-hidden="true" />
                  Telefon
                </button>
              </div>
              <span className="font-mono text-[11px] text-[#71717A]">{active.id}.gosme.my</span>
            </div>

            <div
              className={cx(
                "mx-auto mt-4 overflow-hidden border border-[#E4E4E0] bg-white",
                device === "mobile" ? "max-w-[290px]" : "max-w-full",
              )}
            >
              <div className="flex items-center gap-1.5 border-b border-[#E4E4E0] bg-[#F9F9F8] px-3 py-2">
                <span className="size-2 rounded-full bg-[#D4D4CE]" />
                <span className="size-2 rounded-full bg-[#D4D4CE]" />
                <span className="size-2 rounded-full bg-[#D4D4CE]" />
                <p className="ml-2 truncate font-mono text-[11px] text-[#52525B]">https://{active.id}.gosme.my</p>
              </div>
              <PreviewImage
                src={preview.src}
                alt={preview.alt}
                width={preview.width}
                height={preview.height}
                eager
                className={device === "mobile" ? "aspect-[390/844]" : "aspect-[16/10]"}
              />
            </div>

            <p className="mt-4 text-sm leading-6 text-[#52525B]">{active.description}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <a
                href={selectTarget.href}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[#18181B] px-5 py-2 text-xs font-medium text-white transition-all duration-200 ease-out hover:bg-[#065F46]"
              >
                Pilih templat ini
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => setActive(null)}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-[#E4E4E0] bg-white px-5 py-2 text-xs font-medium text-[#18181B] transition-all duration-200 ease-out hover:border-[#18181B]"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
