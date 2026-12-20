import { Link } from "react-router-dom";
import { ArrowUpRight, Copy, MousePointerClick, Sparkles, Users } from "lucide-react";
import { BackendProjectStatus } from "../../components/studio/BackendProjectStatus.tsx";
import { Badge } from "../../components/ui/Badge.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { getAuthSession } from "../../lib/authSession.ts";
import { studioEditorPath } from "../../lib/studioProjectRoutes.ts";
import { DemoBanner } from "../DemoBanner.tsx";
import { demoUser } from "../demo.ts";
import { StudioShell } from "./Shell.tsx";

const stats = [
  { label: "Kredit AI Generate", value: "0 / 1", note: "Contoh kuota Starter", icon: Sparkles },
  { label: "Laman demo", value: "1", note: "Belum diterbitkan", icon: Copy },
  { label: "Pelawat contoh (30 hari)", value: "148", note: "Bukan analitik sebenar", icon: Users },
  { label: "Klik WhatsApp contoh", value: "12", note: "Tiada mesej dihantar", icon: MousePointerClick },
];

const tools = [
  { href: "/studio/ai", title: "Jana teks", text: "Salinan contoh di pelayar, bukan model AI." },
  { href: "/templates", title: "Pilih templat", text: "Enam pratonton sedia ada untuk pelbagai industri." },
  { href: "/studio/whatsapp", title: "Widget WhatsApp", text: "Ujian butang hubungi tanpa menghantar mesej." },
  { href: "/studio/tetapan", title: "Tetapan akaun", text: "Urus maklumat profil, perniagaan dan domain." },
];

export function DashboardPage() {
  const sessionEmail = getAuthSession()?.email;
  return (
    <StudioShell title="Papan pemuka">
      <BackendProjectStatus />
      <Card as="section" className="mt-4">
        <Badge tone="gosme" dot>
          {sessionEmail ? "Akaun berautentikasi" : "Akaun contoh"}
        </Badge>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-vivid-navy sm:text-3xl">
          Selamat kembali, {sessionEmail ?? demoUser.name}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Urus laman web GOSME anda, jana susun atur baharu dengan AI, atau semak status pelan langganan di satu tempat.
        </p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <Button href="/wizard?new=1" variant="gosme">
            Projek baharu (wizard)
          </Button>
          <Button href="/studio/langganan" variant="gosmeSecondary">
            Langganan &amp; pelan
          </Button>
        </div>
      </Card>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <Card as="article" key={item.label} padding="sm">
            <span className="grid size-9 place-items-center rounded-xl bg-gosme-soft text-gosme">
              <item.icon size={18} aria-hidden="true" />
            </span>
            <p className="vw-tabular-nums mt-3 text-2xl font-extrabold tracking-tight text-vivid-navy">{item.value}</p>
            <h3 className="mt-0.5 text-sm font-semibold text-ink">{item.label}</h3>
            <p className="mt-1 text-xs leading-5 text-muted">{item.note}</p>
          </Card>
        ))}
      </div>

      <Card as="section" className="mt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Draf contoh</p>
            <h2 className="mt-1 text-xl font-bold text-vivid-navy">{demoUser.business}</h2>
            <p className="font-mono text-xs text-muted">{demoUser.host}</p>
          </div>
          <DemoBanner compact />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.8fr)]">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="flex items-center gap-2 border-b border-line bg-white px-3 py-2 text-xs text-muted">
              <span className="size-2.5 rounded-full bg-[#fecaca]" />
              <span className="size-2.5 rounded-full bg-[#fde68a]" />
              <span className="size-2.5 rounded-full bg-[#bbf7d0]" />
              <span className="truncate font-mono">{demoUser.host}</span>
            </div>
            <img
              src="/templates/food-restaurant-desktop.svg"
              alt="Pratonton konsep restoran untuk data contoh Farhan."
              className="aspect-[16/9] w-full object-cover object-top"
            />
          </div>
          <div className="flex flex-col gap-3">
            <p className="rounded-2xl border border-gosme/20 bg-gosme-soft px-4 py-3 text-sm leading-6 text-ink">
              Draf sedia untuk dilihat dan disunting dalam editor visual GOSME.
            </p>
            <Button href={studioEditorPath()} variant="gosme" size="lg" fullWidth>
              Buka editor
            </Button>
            <Button href="/studio/ai" variant="gosmeSecondary" size="lg" fullWidth>
              Pratonton AI (demo)
            </Button>
          </div>
        </div>
      </Card>

      <section className="mt-6">
        <h2 className="text-lg font-bold tracking-tight text-vivid-navy">Alat pantas</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tools.map((tool) => (
            <Link
              key={tool.href}
              to={tool.href}
              className="group rounded-2xl border border-line bg-white p-4 shadow-card transition-[border-color,box-shadow] duration-150 hover:border-gosme/50 hover:shadow-elevated"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-vivid-navy">{tool.title}</h3>
                <ArrowUpRight size={16} className="text-gosme transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </div>
              <p className="mt-2 text-sm leading-6 text-muted">{tool.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <Card as="section" className="mt-6">
        <h2 className="font-bold text-vivid-navy">Aktiviti contoh</h2>
        <ul className="mt-3 space-y-2.5 text-sm text-ink">
          <li className="flex items-center gap-2.5">
            <span className="size-1.5 rounded-full bg-gosme" aria-hidden="true" />
            Draf {demoUser.business} dibuka dalam editor demo.
          </li>
          <li className="flex items-center gap-2.5">
            <span className="size-1.5 rounded-full bg-gosme-accent" aria-hidden="true" />
            Kredit AI Generate dipaparkan sebagai 0/1 pada mod demo tempatan.
          </li>
          <li className="flex items-center gap-2.5">
            <span className="size-1.5 rounded-full bg-muted" aria-hidden="true" />
            Semak halaman Langganan &amp; Bil untuk status pelan semasa anda.
          </li>
        </ul>
      </Card>
    </StudioShell>
  );
}
