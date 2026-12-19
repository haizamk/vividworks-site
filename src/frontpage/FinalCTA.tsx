import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button.tsx";
import { Container } from "../components/layout/Container.tsx";
import { futureTarget, isSaasBridgeLive } from "../lib/actions.ts";

export function FinalCTA() {
  const start = futureTarget("bina-website");
  const bridgeLive = isSaasBridgeLive();

  return (
    <section id="mula" aria-labelledby="mula-tajuk" className="scroll-mt-24">
      <Container className="py-16 sm:py-20">
        <div className="overflow-hidden rounded-[2rem] bg-gosme-dark px-6 py-12 text-center shadow-elevated sm:px-12 sm:py-16">
          <p className="text-sm font-semibold text-[#A7E8D0]">
            {bridgeLive ? "Pendaftaran di gosme.my" : "Pendaftaran belum dibuka"}
          </p>
          <h2 id="mula-tajuk" className="mx-auto mt-3 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Sedia Membina Website Pertama Anda?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#E6F6F0] sm:text-base">
            {bridgeLive
              ? "Butang di bawah membuka aplikasi GOSME untuk daftar akaun Starter RM0 dan mulakan pembina laman."
              : "Butang di bawah membawa ke halaman Akan Datang. Tiada akaun dicipta. Jika anda mahu dihubungi apabila platform dibuka, gunakan borang minat."}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button href={start.href} external={start.external} variant="onGosme" shape="full" size="lg">
              Bina Website Percuma
              <ArrowRight size={18} aria-hidden="true" />
            </Button>
            <Link
              to="/contact"
              className="inline-flex h-12 items-center justify-center rounded-full px-5 text-[15px] font-semibold text-white underline-offset-4 hover:underline"
            >
              Hantar borang minat
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
