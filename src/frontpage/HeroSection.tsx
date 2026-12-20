import { ArrowRight, CircleDollarSign, Hammer, MousePointerClick } from "lucide-react";
import { Button } from "../components/ui/Button.tsx";
import { Container } from "../components/layout/Container.tsx";
import { useAuthSession } from "../hooks/useAuthSession.ts";
import { futureTarget, isSaasBridgeLive } from "../lib/actions.ts";
import { isGosmeStudioHost } from "../lib/gosmeApex.ts";
import { EditorPreview } from "./EditorPreview.tsx";

const pointsOffline = [
  { icon: MousePointerClick, label: "Tanpa perlu tahu kod" },
  { icon: CircleDollarSign, label: "Starter RM0, belum dibuka" },
  { icon: Hammer, label: "Editor masih dibangunkan" },
] as const;

const pointsLive = [
  { icon: MousePointerClick, label: "Tanpa perlu tahu kod" },
  { icon: CircleDollarSign, label: "Starter RM0 di gosme.my" },
  { icon: Hammer, label: "Daftar dan mulakan di GOSME" },
] as const;

export function HeroSection() {
  const start = futureTarget("bina-website");
  const session = useAuthSession();
  const loggedInOnGosme = isGosmeStudioHost() && Boolean(session);
  const points = isSaasBridgeLive() ? pointsLive : pointsOffline;

  return (
    <section id="utama" aria-labelledby="utama-tajuk" className="scroll-mt-24 overflow-hidden">
      <Container className="grid items-center gap-12 py-14 sm:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:py-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-gosme/20 bg-gosme-soft px-3.5 py-1 text-xs font-semibold text-gosme-dark">
            <span className="size-1.5 rounded-full bg-gosme" aria-hidden="true" />
            AI Website Builder untuk PKS Malaysia
          </p>
          <h1 id="utama-tajuk" className="mt-4 max-w-xl text-[2rem] leading-[1.14] font-extrabold tracking-tight text-vivid-navy xs:text-4xl sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
            Bina Website Profesional <span className="text-gosme">dengan AI</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
            GOSME membantu usahawan dan perniagaan kecil di Malaysia membina laman web profesional dengan pantas tanpa perlu tahu kod.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            {loggedInOnGosme ? (
              <>
                <Button href="/studio" variant="gosme" shape="full" size="lg">
                  Papan pemuka
                  <ArrowRight size={18} aria-hidden="true" />
                </Button>
                <Button href="/studio/laman" variant="gosmeSecondary" shape="full" size="lg">
                  Laman Web Saya
                </Button>
              </>
            ) : (
              <>
                <Button href={start.href} external={start.external} variant="gosme" shape="full" size="lg">
                  Bina Website Percuma
                  <ArrowRight size={18} aria-hidden="true" />
                </Button>
                <Button href="/#templat" variant="gosmeSecondary" shape="full" size="lg">
                  Lihat Templat
                </Button>
              </>
            )}
          </div>
          <ul className="mt-7 grid gap-3 sm:grid-cols-3">
            {points.map((point) => (
              <li key={point.label} className="flex items-center gap-2 text-sm font-medium text-fp-ink">
                <point.icon size={16} className="shrink-0 text-fp-indigo" aria-hidden="true" />
                {point.label}
              </li>
            ))}
          </ul>
        </div>
        <EditorPreview />
      </Container>
    </section>
  );
}
