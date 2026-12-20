import { socialProofBrands } from "./content.ts";

export function SocialProofSection() {
  return (
    <section aria-labelledby="bukti-sosial-tajuk" className="border-t border-hairline-grey bg-gallery-white py-20 sm:py-24">
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-[11px] tracking-[0.08em] text-soft-graphite uppercase">
            02 · Dipercayai usahawan tempatan
          </p>

          <h2
            id="bukti-sosial-tajuk"
            className="mt-4 text-2xl leading-[1.2] font-semibold tracking-[-0.03em] text-studio-ink sm:text-[2rem]"
          >
            Daripada kafe kejiranan hingga firma servis profesional, kami bantu perniagaan Malaysia{" "}
            <span className="inline-block bg-mist-grey/80 px-2 py-0.5 text-studio-ink">
              membina kehadiran digital.
            </span>
          </h2>
        </div>

        <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-hairline-grey pt-12 sm:grid-cols-3 lg:grid-cols-4">
          {socialProofBrands.map((brand, idx) => (
            <div
              key={brand.name}
              className="flex items-center justify-center gap-2.5 text-studio-ink/80 transition-opacity duration-200 hover:text-studio-ink"
            >
              <span
                className="grid size-6 shrink-0 place-items-center border border-studio-ink/20 font-mono text-[10px] font-semibold text-studio-ink"
                aria-hidden="true"
              >
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="text-[15px] font-semibold tracking-[-0.02em]">{brand.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
