import { useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Mail, MessageCircle, Clock3, Sparkles } from "lucide-react";
import { planById } from "../data/pricing.ts";
import { useMarketingPricing } from "../context/MarketingPricingContext.tsx";
import { site } from "../data/site.ts";
import { contactSummary, mailtoHref, validateContact } from "../lib/contact.ts";
import type { ContactDraft, ContactErrors } from "../lib/contact.ts";
import { breadcrumbNode, graph, organizationNodes } from "../lib/schema.ts";
import { AreaField, SelectField, TextField } from "../components/ui/Fields.tsx";
import { Button } from "../components/ui/Button.tsx";
import { Seo } from "../components/seo/Seo.tsx";

const description =
  "Ada soalan tentang pelan, laman web atau sokongan teknikal? Hantar mesej kepada pasukan GOSME dan kami akan membalas melalui e-mel.";

const emptyDraft: ContactDraft = {
  name: "",
  email: "",
  business: "",
  plan: "",
  message: "",
};

type SubmitState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

export default function ContactPage() {
  const { plans } = useMarketingPricing();
  const [params] = useSearchParams();
  const requestedPlan = planById(params.get("pakej"))?.id ?? "";
  const [draft, setDraft] = useState<ContactDraft>({ ...emptyDraft, plan: requestedPlan });
  const [syncedPlan, setSyncedPlan] = useState(requestedPlan);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submit, setSubmit] = useState<SubmitState>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  if (syncedPlan !== requestedPlan) {
    setSyncedPlan(requestedPlan);
    setDraft((current) => ({ ...current, plan: requestedPlan }));
    setSubmit({ kind: "idle" });
    setCopied(false);
    setCopyFailed(false);
  }

  function update<K extends keyof ContactDraft>(key: K, value: ContactDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setSubmit((current) => (current.kind === "saving" ? current : { kind: "idle" }));
    setCopied(false);
    setCopyFailed(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateContact(draft);
    setErrors(nextErrors);
    setCopied(false);
    setCopyFailed(false);
    if (Object.keys(nextErrors).length > 0) {
      setSubmit({ kind: "idle" });
      return;
    }

    setSubmit({ kind: "saving" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft),
      });
      const body = (await response.json().catch(() => null)) as {
        saved?: boolean;
        message?: string;
        errors?: ContactErrors;
      } | null;

      if (response.status === 400 && body?.errors) {
        setErrors(body.errors);
        setSubmit({ kind: "error", message: "Semak medan yang ditanda, kemudian cuba lagi." });
        return;
      }

      if (!response.ok || !body?.saved) {
        setSubmit({
          kind: "error",
          message: body?.message || "Mesej tidak disimpan.",
        });
        return;
      }

      setSubmit({
        kind: "saved",
        message: body.message || "Mesej telah disimpan. E-mel automatik belum diaktifkan.",
      });
    } catch {
      setSubmit({ kind: "error", message: "Mesej tidak disimpan. Sambungan ke pelayan gagal." });
    }
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(contactSummary(draft));
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }



  return (
    <>
      <Seo
        title="Hubungi Kami"
        description={description}
        path="/contact"
        jsonLd={graph([
          ...organizationNodes("/contact"),
          breadcrumbNode([
            { name: "Utama", path: "/" },
            { name: "Hubungi Kami", path: "/contact" },
          ]),
        ])}
      />
      <header className="gosme-page-hero gosme-page-hero-contact"><div className="gosme-page-hero-orb gosme-page-hero-orb-a"/><div className="gosme-page-hero-inner"><span className="gosme-eyebrow"><Sparkles size={14}/> KAMI SEDIA MEMBANTU</span><h1>Hubungi <span>Kami</span></h1><p>{description}</p></div></header>
      <section className="gosme-marketing-light-section gosme-contact-section"><div className="gosme-marketing-container gosme-contact-grid">
        <aside className="gosme-contact-info">
          <span className="gosme-eyebrow"><MessageCircle size={14}/> HUBUNGI GOSME</span><h2>Berbincang dengan pasukan kami.</h2>
          <p className="mt-3 text-sm leading-7 text-slate-200/80">
            Pasukan sokongan kami bersedia membantu melalui saluran hubungan rasmi untuk pertanyaan mengenai pelan, laman web atau akaun anda.
          </p>
          <div className="gosme-contact-channel"><Mail size={20}/><div><b>E-mel bantuan</b><span>support@gosme.my</span></div></div>
          <div className="gosme-contact-channel"><MessageCircle size={20}/><div><b>WhatsApp</b><span>Saluran WhatsApp rasmi akan dipaparkan selepas nombor hubungan disahkan.</span></div></div>
          <div className="gosme-contact-channel"><Clock3 size={20}/><div><b>Waktu operasi</b><span>Sila hubungi kami melalui borang atau e-mel. Waktu operasi akan dikemas kini.</span></div></div>
          {requestedPlan ? (
            <p className="mt-5 rounded-xl border border-gosme/20 bg-gosme-soft/40 p-3 text-sm leading-6 text-ink">
              Anda bertanya mengenai <strong>Pakej {planById(requestedPlan)?.name}</strong>. Kongsikan keperluan perniagaan anda dan pasukan kami akan membalas secepat mungkin.
            </p>
          ) : null}
        </aside>

        <div className="gosme-contact-form-wrap">
          <form className="gosme-contact-form" onSubmit={(event) => void onSubmit(event)} noValidate>
            <p className="rounded-xl bg-surface px-4 py-3 text-sm leading-6 text-ink">
              Sila lengkapkan borang di bawah. Pasukan kami akan membalas pertanyaan anda terus ke e-mel yang diberikan.
            </p>
            <div className="mt-5 grid gap-4">
              <TextField
                id="nama"
                name="name"
                label="Nama"
                autoComplete="name"
                value={draft.name}
                error={errors.name}
                onChange={(event) => update("name", event.target.value)}
              />
              <TextField
                id="emel"
                name="email"
                type="email"
                label="E-mel"
                autoComplete="email"
                value={draft.email}
                error={errors.email}
                onChange={(event) => update("email", event.target.value)}
              />
              <TextField
                id="perniagaan"
                name="organization"
                label="Nama perniagaan"
                autoComplete="organization"
                hint="Pilihan."
                value={draft.business}
                error={errors.business}
                onChange={(event) => update("business", event.target.value)}
              />
              <SelectField
                id="pakej-hubungan"
                name="plan"
                label="Pakej"
                value={draft.plan}
                onChange={(event) => update("plan", event.target.value)}
              >
                <option value="">Belum pasti</option>
                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                  </option>
                ))}
              </SelectField>
              <AreaField
                id="mesej"
                name="message"
                label="Mesej"
                value={draft.message}
                error={errors.message}
                onChange={(event) => update("message", event.target.value)}
              />
            </div>
            <div className="mt-5">
              <Button type="submit" variant="gosme" shape="full" size="lg" loading={submit.kind === "saving"}>
                {submit.kind === "saving" ? "Sedang menyimpan…" : "Hantar mesej"}
              </Button>
            </div>
          </form>

          {submit.kind === "saved" ? (
            <div className="mt-4 rounded-2xl border border-line bg-white p-5" role="status">
              <h2 className="text-lg font-semibold text-navy">Mesej telah disimpan</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{submit.message}</p>
              <pre className="mt-4 overflow-x-auto rounded-xl bg-surface p-4 text-sm leading-6 whitespace-pre-wrap text-ink">
                {contactSummary(draft)}
              </pre>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button type="button" variant="secondary" onClick={() => void copyMessage()}>
                  {copied ? "Disalin" : "Salin mesej"}
                </Button>
                {site.contact.email ? (
                  <Button href={mailtoHref(site.contact.email, draft)} variant="primary">
                    Buka aplikasi e-mel
                  </Button>
                ) : null}
              </div>
              {copyFailed ? (
                <p className="mt-3 text-sm font-medium text-danger" role="alert">
                  Tidak dapat menyalin secara automatik. Pilih teks di atas dan salin secara manual.
                </p>
              ) : null}
            </div>
          ) : null}

          {submit.kind === "error" ? (
            <p className="mt-4 rounded-xl border border-danger-border bg-danger-soft px-4 py-3 text-sm leading-6 text-danger" role="alert">
              {submit.message}
            </p>
          ) : null}
        </div>
      </div></section>
    </>
  );
}
