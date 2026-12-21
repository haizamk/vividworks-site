import { type FormEvent, useEffect, useState } from "react";
import { Check, Globe, Link2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useTenantProfile } from "../../hooks/useTenantProfile.ts";
import { getAuthSession } from "../../lib/authSession.ts";
import { StudioShell } from "./Shell.tsx";

type SavedProfile = {
  fullName: string;
  phone: string;
  businessName: string;
  businessTagline: string;
  businessLocation: string;
};

function storageKey(email: string): string {
  return `gosme.studio.profile.${email.toLowerCase()}`;
}

export function SettingsPage() {
  const session = getAuthSession();
  const userEmail = session?.email ?? "";
  const { publishSlug } = useTenantProfile(Boolean(session));

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessTagline, setBusinessTagline] = useState("");
  const [businessLocation, setBusinessLocation] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!userEmail) return;
    try {
      const raw = window.localStorage.getItem(storageKey(userEmail));
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedProfile>;
      if (parsed.fullName) setFullName(parsed.fullName);
      if (parsed.phone) setPhone(parsed.phone);
      if (parsed.businessName) setBusinessName(parsed.businessName);
      if (parsed.businessTagline) setBusinessTagline(parsed.businessTagline);
      if (parsed.businessLocation) setBusinessLocation(parsed.businessLocation);
    } catch {
      // ignore invalid localStorage data
    }
  }, [userEmail]);

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!userEmail) return;
    const payload: SavedProfile = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      businessName: businessName.trim(),
      businessTagline: businessTagline.trim(),
      businessLocation: businessLocation.trim(),
    };
    window.localStorage.setItem(storageKey(userEmail), JSON.stringify(payload));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  }

  return (
    <StudioShell title="Tetapan Akaun">
      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        {/* Profil Peribadi */}
        <section className="border border-[#E8EAE8] bg-white p-6">
          <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
            Profil Peribadi
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#051303]">Maklumat Akaun</h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="st-name" className="block text-xs font-medium text-[#051303]">
                Nama Penuh
              </label>
              <input
                id="st-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masukkan nama penuh anda"
                className="mt-1.5 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3.5 py-2.5 text-sm text-[#051303] placeholder:text-[#A1A1AA] focus:border-[#051303] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="st-email" className="block text-xs font-medium text-[#051303]">
                E-mel Akaun
              </label>
              <input
                id="st-email"
                value={userEmail}
                readOnly
                className="mt-1.5 w-full cursor-not-allowed border border-[#E8EAE8] bg-[#F3F4F3] px-3.5 py-2.5 text-sm text-[#52525B]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="st-phone" className="block text-xs font-medium text-[#051303]">
                No. Telefon / WhatsApp (Pilihan)
              </label>
              <input
                id="st-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="cth. +60123456789"
                className="mt-1.5 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3.5 py-2.5 text-sm text-[#051303] placeholder:text-[#A1A1AA] focus:border-[#051303] focus:bg-white focus:outline-none sm:max-w-xs"
              />
            </div>
          </div>
        </section>

        {/* Maklumat Perniagaan */}
        <section className="border border-[#E8EAE8] bg-white p-6">
          <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
            Perniagaan
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#051303]">Maklumat Perniagaan</h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="st-biz" className="block text-xs font-medium text-[#051303]">
                Nama Perniagaan / Jenama
              </label>
              <input
                id="st-biz"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="cth. Kafe Harmoni"
                className="mt-1.5 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3.5 py-2.5 text-sm text-[#051303] placeholder:text-[#A1A1AA] focus:border-[#051303] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="st-loc" className="block text-xs font-medium text-[#051303]">
                Lokasi / Bandar
              </label>
              <input
                id="st-loc"
                value={businessLocation}
                onChange={(e) => setBusinessLocation(e.target.value)}
                placeholder="cth. Shah Alam, Selangor"
                className="mt-1.5 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3.5 py-2.5 text-sm text-[#051303] placeholder:text-[#A1A1AA] focus:border-[#051303] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="st-tagline" className="block text-xs font-medium text-[#051303]">
                Penerangan Ringkas / Tagline
              </label>
              <input
                id="st-tagline"
                value={businessTagline}
                onChange={(e) => setBusinessTagline(e.target.value)}
                placeholder="cth. Kopi tempatan & sarapan segar setiap hari"
                className="mt-1.5 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3.5 py-2.5 text-sm text-[#051303] placeholder:text-[#A1A1AA] focus:border-[#051303] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Domain */}
        <section className="border border-[#E8EAE8] bg-white p-6">
          <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
            Domain &amp; URL
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#051303]">Subdomain &amp; Custom Domain</h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="border border-[#E8EAE8] bg-[#F9F9F8] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#051303]">
                <Globe size={14} className="text-[#0F6B54]" />
                Subdomain Percuma (.gosme.my)
              </div>
              {publishSlug ? (
                <p className="mt-2 font-mono text-sm font-semibold text-[#0F6B54]">
                  {publishSlug}.gosme.my
                </p>
              ) : (
                <p className="mt-2 text-sm text-[#71717A]">Masih belum dicipta</p>
              )}
            </div>

            <div className="border border-[#E8EAE8] bg-[#F9F9F8] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#051303]">
                <Link2 size={14} className="text-[#0F6B54]" />
                Custom Domain
              </div>
              <p className="mt-2 text-sm text-[#71717A]">Masih belum dicipta</p>
              <Link
                to="/studio/langganan"
                className="mt-2 inline-block text-xs font-medium text-[#0F6B54] hover:underline"
              >
                Naik taraf ke Pelan Grow →
              </Link>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#051303] px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Simpan Tetapan
          </button>
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F6B54]">
              <Check size={14} />
              Tetapan berjaya disimpan.
            </span>
          ) : null}
        </div>
      </form>
    </StudioShell>
  );
}
