import { type FormEvent, type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Bell,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Globe,
  Info,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  User,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { useTenantProfile } from "../../hooks/useTenantProfile.ts";
import { clearAuthSession, getAuthSession } from "../../lib/authSession.ts";
import { cx } from "../../lib/cx.ts";
import {
  laravelIdentityApiBase,
  postForgotPassword,
  postLogout,
  postResendVerification,
} from "../../lib/identityApi.ts";
import { readWizardDraft, WIZARD_BUSINESS_CATEGORIES } from "../../lib/wizardDraft.ts";
import { StudioShell } from "./Shell.tsx";

type SettingsTabId = "profile" | "business" | "notifications" | "preferences" | "account";

type DateFormatPreference = "dd/mm/yyyy" | "dd-mmm-yyyy";

type SavedProfile = {
  fullName: string;
  phone: string;
  businessName: string;
  businessCategory: string;
  businessPhone: string;
  businessEmail: string;
  businessTagline: string;
  businessLocation: string;
  businessAddress: string;
  businessCity: string;
  businessState: string;
  businessPostcode: string;
  businessCountry: string;
};

type SavedPreferences = {
  dateFormat: DateFormatPreference;
};

const EMPTY_PROFILE: SavedProfile = {
  fullName: "",
  phone: "",
  businessName: "",
  businessCategory: "",
  businessPhone: "",
  businessEmail: "",
  businessTagline: "",
  businessLocation: "",
  businessAddress: "",
  businessCity: "",
  businessState: "",
  businessPostcode: "",
  businessCountry: "Malaysia",
};

const TABS: ReadonlyArray<{
  id: SettingsTabId;
  label: string;
  icon: typeof User;
}> = [
  { id: "profile", label: "Profil Saya", icon: User },
  { id: "business", label: "Maklumat Perniagaan", icon: Store },
  { id: "notifications", label: "Notifikasi", icon: Bell },
  { id: "preferences", label: "Keutamaan Pengguna", icon: SlidersHorizontal },
  { id: "account", label: "Kata Laluan & Akaun", icon: Lock },
];

const NOTIFICATION_GROUPS: ReadonlyArray<{
  id: string;
  title: string;
  note?: string;
  items: ReadonlyArray<{ id: string; label: string; description: string; systemDefault?: boolean }>;
}> = [
  {
    id: "website",
    title: "Aktiviti Laman Web",
    items: [
      { id: "ai_done", label: "Penjanaan AI selesai", description: "Makluman apabila reka bentuk laman siap dijana." },
      { id: "ai_fail", label: "Penjanaan AI gagal", description: "Makluman jika proses penjanaan memerlukan tindakan." },
      { id: "site_pub", label: "Laman web berjaya diterbitkan", description: "Pengesahan apabila laman aktif untuk pelawat." },
      { id: "site_chg", label: "Perubahan laman web", description: "Ringkasan kemas kini kandungan dan penerbitan." },
    ],
  },
  {
    id: "domain_hosting",
    title: "Domain & Hosting",
    items: [
      { id: "dom_exp", label: "Domain hampir tamat tempoh", description: "Peringatan awal sebelum tarikh pembaharuan domain." },
      { id: "ssl_warn", label: "SSL memerlukan perhatian", description: "Notifikasi jika sijil keselamatan SSL menghadapi isu." },
      { id: "host_80", label: "Penggunaan hosting mencapai 80%", description: "Notifikasi penggunaan storan atau bandwidth tinggi." },
      { id: "host_90", label: "Penggunaan hosting mencapai 90%", description: "Amaran hampir mencapai had kuota pelan." },
      { id: "host_100", label: "Penggunaan hosting mencapai had", description: "Pemberitahuan apabila kuota penuh dicapai." },
    ],
  },
  {
    id: "billing",
    title: "Langganan & Bil",
    items: [
      { id: "bill_renew", label: "Peringatan pembaharuan", description: "Makluman sebelum kitaran bil seterusnya." },
      { id: "bill_ok", label: "Pembayaran berjaya", description: "Pengesahan apabila bayaran telah disahkan." },
      { id: "bill_fail", label: "Pembayaran gagal", description: "Amaran jika transaksi memerlukan kemas kini." },
      { id: "sub_chg", label: "Perubahan status langganan", description: "Makluman naik taraf, pembatalan atau status pelan." },
    ],
  },
  {
    id: "support",
    title: "Sokongan Pelanggan",
    note: "Buat masa ini, balasan tiket sokongan dihantar secara automatik ke e-mel akaun berdaftar anda oleh sistem.",
    items: [
      { id: "tkt_new", label: "Tiket berjaya dihantar", description: "Pengesahan penerimaan bersama nombor tiket.", systemDefault: true },
      { id: "tkt_reply", label: "Balasan baharu daripada pasukan sokongan", description: "E-mel dihantar apabila staf membalas tiket anda.", systemDefault: true },
      { id: "tkt_stat", label: "Status tiket berubah", description: "Makluman perubahan status tiket sokongan." },
    ],
  },
];

function profileStorageKey(email: string): string {
  return `gosme.studio.profile.${email.toLowerCase()}`;
}

function prefsStorageKey(email: string): string {
  return `gosme.studio.prefs.${email.toLowerCase()}`;
}

function loadSavedProfile(email: string): SavedProfile {
  if (!email || typeof window === "undefined") return EMPTY_PROFILE;
  try {
    const raw = window.localStorage.getItem(profileStorageKey(email));
    if (!raw) return EMPTY_PROFILE;
    const parsed = JSON.parse(raw) as Partial<SavedProfile>;
    return {
      ...EMPTY_PROFILE,
      fullName: typeof parsed.fullName === "string" ? parsed.fullName : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      businessName: typeof parsed.businessName === "string" ? parsed.businessName : "",
      businessCategory: typeof parsed.businessCategory === "string" ? parsed.businessCategory : "",
      businessPhone: typeof parsed.businessPhone === "string" ? parsed.businessPhone : "",
      businessEmail: typeof parsed.businessEmail === "string" ? parsed.businessEmail : "",
      businessTagline: typeof parsed.businessTagline === "string" ? parsed.businessTagline : "",
      businessLocation: typeof parsed.businessLocation === "string" ? parsed.businessLocation : "",
      businessAddress: typeof parsed.businessAddress === "string" ? parsed.businessAddress : "",
      businessCity: typeof parsed.businessCity === "string" ? parsed.businessCity : "",
      businessState: typeof parsed.businessState === "string" ? parsed.businessState : "",
      businessPostcode: typeof parsed.businessPostcode === "string" ? parsed.businessPostcode : "",
      businessCountry:
        typeof parsed.businessCountry === "string" && parsed.businessCountry.trim()
          ? parsed.businessCountry
          : "Malaysia",
    };
  } catch {
    return EMPTY_PROFILE;
  }
}

function loadSavedPrefs(email: string): SavedPreferences {
  if (!email || typeof window === "undefined") return { dateFormat: "dd-mmm-yyyy" };
  try {
    const raw = window.localStorage.getItem(prefsStorageKey(email));
    if (!raw) return { dateFormat: "dd-mmm-yyyy" };
    const parsed = JSON.parse(raw) as Partial<SavedPreferences>;
    return {
      dateFormat: parsed.dateFormat === "dd/mm/yyyy" ? "dd/mm/yyyy" : "dd-mmm-yyyy",
    };
  } catch {
    return { dateFormat: "dd-mmm-yyyy" };
  }
}

function formatDateSample(format: DateFormatPreference): string {
  const now = new Date();
  if (format === "dd/mm/yyyy") {
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    return `${dd}/${mm}/${now.getFullYear()}`;
  }
  return new Intl.DateTimeFormat("ms-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(now);
}

function formatMytTimeNow(): string {
  return new Intl.DateTimeFormat("ms-MY", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kuala_Lumpur",
  }).format(new Date());
}

function initialsFrom(fullName: string, email: string): string {
  const cleaned = fullName.trim();
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  const local = email.split("@")[0]?.trim() ?? "";
  if (local.length >= 2) return local.slice(0, 2).toUpperCase();
  return (local[0] ?? "G").toUpperCase();
}

function isValidEmail(value: string): boolean {
  if (!value.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isValidPhone(value: string): boolean {
  if (!value.trim()) return true;
  return /^[0-9+\-\s()]{7,20}$/.test(value.trim());
}

function formatPlanName(code: string | undefined): string {
  const c = (code ?? "").trim().toLowerCase();
  if (c === "grow") return "Grow";
  if (c === "pro" || c === "professional") return "Pro";
  if (c === "elite" || c === "business") return "Elite";
  return "Starter";
}

export function SettingsPage() {
  const navigate = useNavigate();
  const session = getAuthSession();
  const userEmail = session?.email ?? "";
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const { state: tenantState, publishSlug } = useTenantProfile(Boolean(session));
  const { state: projectsState } = useBackendProjectList();
  const activePublishedSubdomains = useMemo(() => {
    if (projectsState.kind !== "ready") return [];
    return projectsState.result.data
      .map((p) => {
        const pub = p.publication;
        if (!pub?.published || !pub.slug) return null;
        return `${pub.slug}.${pub.parent_host || "gosme.my"}`;
      })
      .filter((host): host is string => Boolean(host));
  }, [projectsState]);

  const [activeTab, setActiveTab] = useState<SettingsTabId>("profile");
  const tabRefs = useRef<Record<SettingsTabId, HTMLButtonElement | null>>({
    profile: null,
    business: null,
    notifications: null,
    preferences: null,
    account: null,
  });

  const [profile, setProfile] = useState<SavedProfile>(() => loadSavedProfile(userEmail));
  const [savedProfileSnapshot, setSavedProfileSnapshot] = useState<SavedProfile>(() =>
    loadSavedProfile(userEmail),
  );
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [businessNotice, setBusinessNotice] = useState<string | null>(null);
  const [businessError, setBusinessError] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<SavedPreferences>(() => loadSavedPrefs(userEmail));
  const [savedPrefsSnapshot, setSavedPrefsSnapshot] = useState<SavedPreferences>(() =>
    loadSavedPrefs(userEmail),
  );
  const [prefsNotice, setPrefsNotice] = useState<string | null>(null);

  const [resetBusy, setResetBusy] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [logoutBusy, setLogoutBusy] = useState(false);

  const wizardDraft = useMemo(() => readWizardDraft(), []);
  const hasWizardBusinessData = Boolean(
    wizardDraft &&
      (wizardDraft.businessName.trim() ||
        wizardDraft.businessCategory.trim() ||
        wizardDraft.contactEmail.trim() ||
        wizardDraft.whatsappPhone.trim() ||
        wizardDraft.tagline.trim() ||
        wizardDraft.location.trim()),
  );

  useEffect(() => {
    const el = tabRefs.current[activeTab];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [activeTab]);

  const avatarInitials = initialsFrom(profile.fullName, userEmail);
  const publishParentHost =
    tenantState.kind === "ready" && tenantState.profile.publish_parent_host
      ? tenantState.profile.publish_parent_host
      : "gosme.my";
  const planName =
    tenantState.kind === "ready" ? formatPlanName(tenantState.profile.plan_code) : "—";

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const idx = TABS.findIndex((t) => t.id === activeTab);
    if (idx === -1) return;
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % TABS.length;
    else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = TABS.length - 1;
    if (nextIdx === null) return;
    event.preventDefault();
    const nextTab = TABS[nextIdx]!;
    setActiveTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  }

  function updateProfileField<K extends keyof SavedProfile>(field: K, value: SavedProfile[K]) {
    setProfile((prev) => ({ ...prev, [field]: value }));
  }

  function persistProfile(next: SavedProfile) {
    if (!userEmail) return;
    window.localStorage.setItem(profileStorageKey(userEmail), JSON.stringify(next));
    setSavedProfileSnapshot(next);
  }

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileNotice(null);
    setProfileError(null);
    if (!isValidPhone(profile.phone)) {
      setProfileError("Format nombor telefon tidak sah. Gunakan angka, +, ruang atau sempang sahaja.");
      return;
    }
    const next: SavedProfile = {
      ...savedProfileSnapshot,
      fullName: profile.fullName.trim(),
      phone: profile.phone.trim(),
    };
    setProfile((prev) => ({ ...prev, fullName: next.fullName, phone: next.phone }));
    persistProfile(next);
    setProfileNotice("Perubahan profil disimpan pada pelayar semasa.");
  }

  function handleCancelProfile() {
    setProfile((prev) => ({
      ...prev,
      fullName: savedProfileSnapshot.fullName,
      phone: savedProfileSnapshot.phone,
    }));
    setProfileNotice(null);
    setProfileError(null);
  }

  function handleSaveBusiness(e: FormEvent) {
    e.preventDefault();
    setBusinessNotice(null);
    setBusinessError(null);
    if (!isValidEmail(profile.businessEmail)) {
      setBusinessError("Format e-mel perniagaan tidak sah.");
      return;
    }
    if (!isValidPhone(profile.businessPhone)) {
      setBusinessError("Format nombor telefon perniagaan tidak sah.");
      return;
    }
    const next: SavedProfile = {
      ...profile,
      fullName: savedProfileSnapshot.fullName,
      phone: savedProfileSnapshot.phone,
      businessName: profile.businessName.trim(),
      businessCategory: profile.businessCategory.trim(),
      businessPhone: profile.businessPhone.trim(),
      businessEmail: profile.businessEmail.trim(),
      businessTagline: profile.businessTagline.trim(),
      businessLocation: profile.businessLocation.trim(),
      businessAddress: profile.businessAddress.trim(),
      businessCity: profile.businessCity.trim(),
      businessState: profile.businessState.trim(),
      businessPostcode: profile.businessPostcode.trim(),
      businessCountry: profile.businessCountry.trim() || "Malaysia",
    };
    setProfile(next);
    persistProfile(next);
    setBusinessNotice("Maklumat perniagaan disimpan pada pelayar semasa.");
  }

  function handleCancelBusiness() {
    setProfile((prev) => ({
      ...savedProfileSnapshot,
      fullName: prev.fullName,
      phone: prev.phone,
    }));
    setBusinessNotice(null);
    setBusinessError(null);
  }

  function handleImportFromWizard() {
    if (!wizardDraft) return;
    setBusinessError(null);
    setBusinessNotice("Draf Wizard dimuatkan ke dalam borang. Tekan Simpan Perubahan untuk menyimpan.");
    setProfile((prev) => ({
      ...prev,
      businessName: prev.businessName || wizardDraft.businessName,
      businessCategory:
        prev.businessCategory || wizardDraft.businessCategory || wizardDraft.customCategory,
      businessPhone:
        prev.businessPhone || wizardDraft.officePhone || wizardDraft.whatsappPhone,
      businessEmail: prev.businessEmail || wizardDraft.contactEmail,
      businessTagline: prev.businessTagline || wizardDraft.tagline,
      businessLocation: prev.businessLocation || wizardDraft.location,
    }));
  }

  function handleSavePrefs(e: FormEvent) {
    e.preventDefault();
    if (userEmail) {
      window.localStorage.setItem(prefsStorageKey(userEmail), JSON.stringify(prefs));
    }
    setSavedPrefsSnapshot(prefs);
    setPrefsNotice("Keutamaan format tarikh disimpan pada pelayar semasa.");
  }

  function handleCancelPrefs() {
    setPrefs(savedPrefsSnapshot);
    setPrefsNotice(null);
  }

  async function handleSendPasswordReset() {
    if (!userEmail || !apiConfigured || resetBusy) return;
    setResetBusy(true);
    setResetSuccess(null);
    setResetError(null);
    try {
      const res = await postForgotPassword(userEmail);
      setResetSuccess(
        res.message || "Pautan set semula kata laluan telah dihantar ke e-mel akaun anda.",
      );
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : "Gagal menghantar pautan set semula kata laluan.",
      );
    } finally {
      setResetBusy(false);
    }
  }

  async function handleResendVerification() {
    if (!apiConfigured || verifyBusy) return;
    setVerifyBusy(true);
    setVerifySuccess(null);
    setVerifyError(null);
    try {
      const res = await postResendVerification();
      setVerifySuccess(res.message || "Pautan pengesahan e-mel telah dihantar semula.");
    } catch (err) {
      setVerifyError(
        err instanceof Error ? err.message : "Gagal menghantar semula pautan pengesahan.",
      );
    } finally {
      setVerifyBusy(false);
    }
  }

  async function handleLogout() {
    setLogoutBusy(true);
    try {
      await postLogout();
    } finally {
      clearAuthSession();
      setLogoutBusy(false);
      navigate("/login", { replace: true });
    }
  }

  const inputClass =
    "h-10 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#0B7A5C] focus:bg-white focus:outline-none";

  const readonlyClass =
    "h-10 w-full cursor-not-allowed rounded-xl border border-[#E5E3DC] bg-[#F3F2EC] px-3.5 text-sm text-[#4B5563]";

  return (
    <StudioShell title="Tetapan" hidePageTitle>
      <div className="space-y-5">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111827] sm:text-[1.75rem]">
            Tetapan
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Urus profil, maklumat perniagaan dan keutamaan akaun anda.
          </p>
          <div className="mt-3 h-1 w-10 rounded-full bg-[#0B7A5C]" />
        </div>

        {/* Horizontal Tabs Bar (v2 Approved Layout) */}
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-1.5 shadow-xs">
          <div
            role="tablist"
            aria-label="Bahagian Tetapan"
            onKeyDown={handleTabKeyDown}
            className="flex flex-nowrap gap-1 overflow-x-auto"
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`settings-tab-${tab.id}`}
                  ref={(node) => {
                    tabRefs.current[tab.id] = node;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  className={cx(
                    "relative inline-flex min-h-10 flex-none cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B7A5C] sm:px-4 sm:text-[13px]",
                    selected
                      ? "bg-[#EDF7F2] font-semibold text-[#0B7A5C] after:absolute after:inset-x-3 after:bottom-0 after:border-b-2 after:border-[#0B7A5C]"
                      : "bg-transparent font-medium text-[#111827] hover:bg-[#F5F4F0]",
                  )}
                >
                  <Icon
                    size={16}
                    className={selected ? "text-[#0B7A5C]" : "text-[#4B5563]"}
                    aria-hidden="true"
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1 — PROFIL SAYA */}
        <div
          role="tabpanel"
          aria-labelledby="settings-tab-profile"
          hidden={activeTab !== "profile"}
        >
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-start gap-3 border-b border-[#E5E3DC] pb-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                <User size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#111827]">Profil Saya</h2>
                <p className="text-xs text-[#6B7280]">
                  Pastikan maklumat akaun anda sentiasa terkini.
                </p>
              </div>
            </div>

            {/* Avatar Row */}
            <div className="mt-5 flex flex-wrap items-center gap-4 border-b border-[#E5E3DC] pb-5">
              <div className="relative">
                <div className="grid size-20 place-items-center rounded-full bg-[#0B7A5C] text-2xl font-bold text-white shadow-xs">
                  {avatarInitials}
                </div>
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 grid size-7 place-items-center rounded-full border-2 border-white bg-[#0B7A5C] text-white"
                >
                  <Camera size={13} />
                </span>
              </div>
              <div>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="inline-flex min-h-9 cursor-not-allowed items-center gap-2 rounded-xl border border-[#E5E3DC] bg-[#F5F4F0] px-3.5 py-1.5 text-xs font-semibold text-[#6B7280]"
                >
                  <Camera size={14} aria-hidden="true" />
                  Tukar Foto
                </button>
                <p className="mt-1.5 text-[11px] text-[#6B7280]">
                  Muat naik gambar profil belum tersedia daripada pelayan buat masa ini.
                </p>
              </div>
            </div>

            {/* Horizontal Form Rows */}
            <div className="mt-5 space-y-4">
              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-name" className="text-xs font-semibold text-[#111827]">
                  Nama Penuh
                </label>
                <input
                  id="st-name"
                  value={profile.fullName}
                  onChange={(e) => updateProfileField("fullName", e.target.value)}
                  placeholder="Masukkan nama penuh anda"
                  autoComplete="name"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start">
                <label htmlFor="st-email" className="text-xs font-semibold text-[#111827] sm:pt-2.5">
                  E-mel Akaun
                </label>
                <div>
                  <input
                    id="st-email"
                    value={userEmail || "Tidak tersedia"}
                    readOnly
                    className={readonlyClass}
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#6B7280]">
                    <span>E-mel utama akaun anda (read-only).</span>
                    {session ? (
                      <span
                        className={cx(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
                          session.emailVerified
                            ? "bg-[#EDF7F2] text-[#0B7A5C]"
                            : "bg-amber-50 text-amber-800 border border-amber-200",
                        )}
                      >
                        {session.emailVerified ? (
                          <CheckCircle2 size={11} aria-hidden="true" />
                        ) : (
                          <AlertCircle size={11} aria-hidden="true" />
                        )}
                        {session.emailVerified ? "Disahkan" : "Belum Disahkan"}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-phone" className="text-xs font-semibold text-[#111827]">
                  Nombor Telefon
                </label>
                <input
                  id="st-phone"
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => updateProfileField("phone", e.target.value)}
                  placeholder="cth. +60 12-345 6789"
                  autoComplete="tel"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-registered" className="text-xs font-semibold text-[#111827]">
                  Tarikh Daftar
                </label>
                <div className="relative">
                  <Calendar
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#6B7280]"
                    aria-hidden="true"
                  />
                  <input
                    id="st-registered"
                    value="Tidak tersedia daripada pelayan"
                    readOnly
                    className={cx(readonlyClass, "pl-9")}
                  />
                </div>
              </div>
            </div>

            {profileError ? (
              <Alert tone="danger" className="mt-4">
                {profileError}
              </Alert>
            ) : null}

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#D4ECDF] bg-[#EDF7F2]/65 px-4 py-3 text-xs leading-5 text-[#0F3F30]">
              <Info size={15} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
              <p>
                Perubahan nama dan nombor telefon disimpan pada pelayar semasa sahaja. API penyegerakan profil pelayan belum tersedia.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] pt-4">
              <div className="min-h-5">
                {profileNotice ? (
                  <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B7A5C]">
                    <Check size={14} aria-hidden="true" />
                    {profileNotice}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelProfile}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#E5E3DC] bg-white px-5 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                >
                  <Check size={14} aria-hidden="true" />
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* TAB 2 — MAKLUMAT PERNIAGAAN */}
        <div
          role="tabpanel"
          aria-labelledby="settings-tab-business"
          hidden={activeTab !== "business"}
        >
          <form
            onSubmit={handleSaveBusiness}
            className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex flex-col gap-3 border-b border-[#E5E3DC] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                  <Store size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-[#111827]">
                    Maklumat Perniagaan
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Urus maklumat perniagaan yang digunakan dalam laman web anda.
                  </p>
                </div>
              </div>

              {hasWizardBusinessData ? (
                <button
                  type="button"
                  onClick={handleImportFromWizard}
                  className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4ECDF] bg-[#EDF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#0B7A5C] transition-colors hover:bg-[#DFF1E8]"
                >
                  Isi daripada Draf Wizard
                </button>
              ) : null}
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-biz" className="text-xs font-semibold text-[#111827]">
                  Nama Perniagaan
                </label>
                <input
                  id="st-biz"
                  value={profile.businessName}
                  onChange={(e) => updateProfileField("businessName", e.target.value)}
                  placeholder="cth. Kafe Harmoni"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start">
                <span className="text-xs font-semibold text-[#111827] sm:pt-2">
                  Logo Perniagaan
                </span>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-3">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#E5E3DC] bg-white text-[#6B7280]">
                    <Store size={20} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#374151]">
                      Muat naik logo dalam Tetapan belum disambungkan ke pelayan.
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">
                      Anda boleh mengurus logo melalui Wizard atau Editor Website.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-biz-cat" className="text-xs font-semibold text-[#111827]">
                  Kategori Perniagaan
                </label>
                <select
                  id="st-biz-cat"
                  value={profile.businessCategory}
                  onChange={(e) => updateProfileField("businessCategory", e.target.value)}
                  className={inputClass}
                >
                  <option value="">Pilih kategori</option>
                  {WIZARD_BUSINESS_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                  <option value="Lain-lain">Lain-lain</option>
                </select>
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-biz-phone" className="text-xs font-semibold text-[#111827]">
                  Nombor Telefon Perniagaan
                </label>
                <input
                  id="st-biz-phone"
                  type="tel"
                  value={profile.businessPhone}
                  onChange={(e) => updateProfileField("businessPhone", e.target.value)}
                  placeholder="cth. +60 3-1234 5678"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-biz-email" className="text-xs font-semibold text-[#111827]">
                  E-mel Perniagaan
                </label>
                <input
                  id="st-biz-email"
                  type="email"
                  value={profile.businessEmail}
                  onChange={(e) => updateProfileField("businessEmail", e.target.value)}
                  placeholder="cth. hai@perniagaan.my"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-tagline" className="text-xs font-semibold text-[#111827]">
                  Tagline / Penerangan Ringkas
                </label>
                <input
                  id="st-tagline"
                  value={profile.businessTagline}
                  onChange={(e) => updateProfileField("businessTagline", e.target.value)}
                  placeholder="cth. Kopi tempatan & sarapan segar setiap hari"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-address" className="text-xs font-semibold text-[#111827]">
                  Alamat Perniagaan
                </label>
                <input
                  id="st-address"
                  value={profile.businessAddress}
                  onChange={(e) => updateProfileField("businessAddress", e.target.value)}
                  placeholder="Nombor bangunan, jalan, taman"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="st-city" className="block text-xs font-semibold text-[#111827]">
                    Bandar
                  </label>
                  <input
                    id="st-city"
                    value={profile.businessCity}
                    onChange={(e) => updateProfileField("businessCity", e.target.value)}
                    placeholder="cth. Shah Alam"
                    className={cx(inputClass, "mt-1.5")}
                  />
                </div>
                <div>
                  <label htmlFor="st-state" className="block text-xs font-semibold text-[#111827]">
                    Negeri
                  </label>
                  <input
                    id="st-state"
                    value={profile.businessState}
                    onChange={(e) => updateProfileField("businessState", e.target.value)}
                    placeholder="cth. Selangor"
                    className={cx(inputClass, "mt-1.5")}
                  />
                </div>
                <div>
                  <label htmlFor="st-postcode" className="block text-xs font-semibold text-[#111827]">
                    Poskod
                  </label>
                  <input
                    id="st-postcode"
                    inputMode="numeric"
                    value={profile.businessPostcode}
                    onChange={(e) => updateProfileField("businessPostcode", e.target.value)}
                    placeholder="cth. 40000"
                    className={cx(inputClass, "mt-1.5")}
                  />
                </div>
                <div>
                  <label htmlFor="st-country" className="block text-xs font-semibold text-[#111827]">
                    Negara
                  </label>
                  <input
                    id="st-country"
                    value={profile.businessCountry}
                    onChange={(e) => updateProfileField("businessCountry", e.target.value)}
                    placeholder="Malaysia"
                    className={cx(inputClass, "mt-1.5")}
                  />
                </div>
              </div>

              {/* Preserved Read-Only Subdomain / Custom Domain Card */}
              <div className="grid gap-3 border-t border-[#E5E3DC] pt-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                    <Globe size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                    Subdomain Percuma (.{publishParentHost})
                  </div>
                  {activePublishedSubdomains.length > 0 ? (
                    <p className="mt-1.5 break-all font-mono text-xs font-semibold text-[#0B7A5C]">
                      {activePublishedSubdomains.join(", ")}
                    </p>
                  ) : publishSlug ? (
                    <p className="mt-1.5 break-all font-mono text-xs font-semibold text-[#0B7A5C]">
                      {publishSlug}.{publishParentHost}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#6B7280]">Masih belum dicipta</p>
                  )}
                </div>

                <div className="rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                    <Link2 size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                    Custom Domain
                  </div>
                  <p className="mt-1.5 text-xs text-[#6B7280]">Belum diaktifkan</p>
                  <Link
                    to="/studio/langganan"
                    className="mt-1 inline-block text-xs font-semibold text-[#0B7A5C] hover:underline"
                  >
                    Lihat Pelan &amp; Langganan →
                  </Link>
                </div>
              </div>
            </div>

            {businessError ? (
              <Alert tone="danger" className="mt-4">
                {businessError}
              </Alert>
            ) : null}

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#D4ECDF] bg-[#EDF7F2]/65 px-4 py-3 text-xs leading-5 text-[#0F3F30]">
              <Info size={15} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
              <p>
                Maklumat perniagaan ini disimpan pada pelayar semasa sahaja dan tidak menimpa draf Wizard secara automatik.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] pt-4">
              <div className="min-h-5">
                {businessNotice ? (
                  <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B7A5C]">
                    <Check size={14} aria-hidden="true" />
                    {businessNotice}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelBusiness}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#E5E3DC] bg-white px-5 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                >
                  <Check size={14} aria-hidden="true" />
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* TAB 3 — NOTIFIKASI */}
        <div
          role="tabpanel"
          aria-labelledby="settings-tab-notifications"
          hidden={activeTab !== "notifications"}
        >
          <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-start gap-3 border-b border-[#E5E3DC] pb-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                <Bell size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#111827]">Notifikasi</h2>
                <p className="text-xs text-[#6B7280]">
                  Urus jenis pemberitahuan yang ingin anda terima daripada GOSME.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
              <p>
                Tetapan keutamaan notifikasi (e-mel / dalam aplikasi) belum disambungkan ke pelayan. Pilihan di bawah ialah pratonton kategori yang dirancang dan tidak disimpan sebagai tetapan aktif.
              </p>
            </div>

            <div className="mt-5 space-y-5">
              {NOTIFICATION_GROUPS.map((group) => (
                <div
                  key={group.id}
                  className="rounded-xl border border-[#E5E3DC] bg-[#F9F8F5]/60 p-4"
                >
                  <h3 className="text-sm font-bold text-[#111827]">{group.title}</h3>
                  {group.note ? (
                    <p className="mt-1 text-xs text-[#0B7A5C]">{group.note}</p>
                  ) : null}
                  <ul role="list" className="mt-3 divide-y divide-[#E5E3DC]">
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111827]">{item.label}</p>
                          <p className="mt-0.5 text-[11px] text-[#6B7280]">{item.description}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(item.systemDefault)}
                          aria-label={item.label}
                          disabled
                          aria-disabled="true"
                          className={cx(
                            "relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed items-center rounded-full border p-0.5 opacity-60",
                            item.systemDefault
                              ? "border-[#0B7A5C] bg-[#0B7A5C]"
                              : "border-[#D1CFC7] bg-[#E5E3DC]",
                          )}
                        >
                          <span
                            className={cx(
                              "size-4 rounded-full bg-white shadow-xs transition-transform",
                              item.systemDefault ? "translate-x-5" : "translate-x-0",
                            )}
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] pt-4">
              <p className="text-[11px] text-[#6B7280]">
                Penyimpanan keutamaan notifikasi akan diaktifkan selepas API pelayan tersedia.
              </p>
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="inline-flex min-h-10 cursor-not-allowed items-center justify-center rounded-xl border border-[#E5E3DC] bg-[#F5F4F0] px-5 py-2 text-xs font-semibold text-[#6B7280]"
              >
                Simpan Perubahan (Akan Datang)
              </button>
            </div>
          </section>
        </div>

        {/* TAB 4 — KEUTAMAAN PENGGUNA */}
        <div
          role="tabpanel"
          aria-labelledby="settings-tab-preferences"
          hidden={activeTab !== "preferences"}
        >
          <form
            onSubmit={handleSavePrefs}
            className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex items-start gap-3 border-b border-[#E5E3DC] pb-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                <SlidersHorizontal size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#111827]">
                  Keutamaan Pengguna
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Sesuaikan pengalaman penggunaan GOSME Studio.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-5">
              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start">
                <span className="text-xs font-semibold text-[#111827] sm:pt-2">Bahasa</span>
                <div>
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#D4ECDF] bg-[#EDF7F2] px-4 py-2 text-xs font-semibold text-[#0B7A5C]">
                    <Check size={14} aria-hidden="true" />
                    Bahasa Melayu
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#6B7280]">
                    Bahasa Melayu ialah satu-satunya bahasa paparan rasmi yang disokong buat masa ini. Pilihan English belum tersedia.
                  </p>
                </div>
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start">
                <span className="text-xs font-semibold text-[#111827] sm:pt-2">Format Tarikh</span>
                <div>
                  <div
                    role="group"
                    aria-label="Pilih format tarikh"
                    className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-1"
                  >
                    {(
                      [
                        { id: "dd-mmm-yyyy", label: "DD MMM YYYY" },
                        { id: "dd/mm/yyyy", label: "DD/MM/YYYY" },
                      ] as const
                    ).map((opt) => {
                      const active = prefs.dateFormat === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setPrefs((p) => ({ ...p, dateFormat: opt.id }))}
                          className={cx(
                            "min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                            active
                              ? "bg-[#0B7A5C] text-white"
                              : "text-[#374151] hover:bg-white hover:text-[#111827]",
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#6B7280]">
                    Contoh paparan hari ini:{" "}
                    <span className="font-semibold text-[#111827]">
                      {formatDateSample(prefs.dateFormat)}
                    </span>{" "}
                    (disimpan pada pelayar semasa).
                  </p>
                </div>
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center">
                <label htmlFor="st-tz" className="text-xs font-semibold text-[#111827]">
                  Zon Waktu
                </label>
                <div>
                  <input
                    id="st-tz"
                    value="Asia/Kuala_Lumpur (UTC+8)"
                    readOnly
                    className={readonlyClass}
                  />
                  <p className="mt-1 text-[11px] text-[#6B7280]">
                    Waktu semasa MYT: <span className="font-semibold text-[#111827]">{formatMytTimeNow()}</span>
                  </p>
                </div>
              </div>

              <div className="grid gap-1.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-start">
                <span className="text-xs font-semibold text-[#111827] sm:pt-2">Tema</span>
                <div>
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#D4ECDF] bg-[#EDF7F2] px-4 py-2 text-xs font-semibold text-[#0B7A5C]">
                    <Check size={14} aria-hidden="true" />
                    Light
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#6B7280]">
                    Tema Dark dan System belum disokong oleh aplikasi buat masa ini.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] pt-4">
              <div className="min-h-5">
                {prefsNotice ? (
                  <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B7A5C]">
                    <Check size={14} aria-hidden="true" />
                    {prefsNotice}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelPrefs}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#E5E3DC] bg-white px-5 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                >
                  <Check size={14} aria-hidden="true" />
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* TAB 5 — KATA LALUAN & AKAUN */}
        <div
          role="tabpanel"
          aria-labelledby="settings-tab-account"
          hidden={activeTab !== "account"}
        >
          <div className="space-y-5">
            <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs sm:p-6">
              <div className="flex items-start gap-3 border-b border-[#E5E3DC] pb-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                  <Lock size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-[#111827]">
                    Kata Laluan &amp; Akaun
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Urus akses dan maklumat akaun GOSME anda.
                  </p>
                </div>
              </div>

              {/* A. Kata Laluan */}
              <div className="mt-5 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-[#0B7A5C] border border-[#E5E3DC]">
                    <KeyRound size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-[#111827]">Kata Laluan</h3>
                    <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                      Untuk menukar kata laluan, kami akan menghantar pautan set semula selamat ke e-mel akaun anda ({userEmail || "e-mel berdaftar"}). Borang pertukaran terus menggunakan kata laluan semasa belum tersedia dalam API.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={!apiConfigured || !userEmail || resetBusy}
                        onClick={() => void handleSendPasswordReset()}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Mail size={13} aria-hidden="true" />
                        {resetBusy ? "Menghantar…" : "Hantar Pautan Set Semula"}
                      </button>
                      <Link
                        to="/forgot-password"
                        className="inline-flex min-h-9 items-center rounded-xl border border-[#E5E3DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F5F4F0]"
                      >
                        Halaman Lupa Kata Laluan
                      </Link>
                    </div>
                    {resetSuccess ? (
                      <p role="status" className="mt-2.5 text-xs font-medium text-[#0B7A5C]">
                        {resetSuccess}
                      </p>
                    ) : null}
                    {resetError ? (
                      <Alert tone="danger" className="mt-2.5">
                        {resetError}
                      </Alert>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* B. Pengesahan E-mel */}
              <div className="mt-4 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-[#0B7A5C] border border-[#E5E3DC]">
                      <ShieldCheck size={17} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#111827]">Pengesahan E-mel</h3>
                      <p className="mt-1 text-xs text-[#6B7280]">
                        {userEmail || "Tiada sesi e-mel aktif."}
                      </p>
                    </div>
                  </div>
                  {session ? (
                    <span
                      className={cx(
                        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
                        session.emailVerified
                          ? "bg-[#EDF7F2] text-[#0B7A5C]"
                          : "border border-amber-200 bg-amber-50 text-amber-800",
                      )}
                    >
                      {session.emailVerified ? (
                        <CheckCircle2 size={13} aria-hidden="true" />
                      ) : (
                        <AlertCircle size={13} aria-hidden="true" />
                      )}
                      {session.emailVerified ? "Disahkan" : "Belum Disahkan"}
                    </span>
                  ) : null}
                </div>

                {session && !session.emailVerified ? (
                  <div className="mt-3">
                    <button
                      type="button"
                      disabled={!apiConfigured || verifyBusy}
                      onClick={() => void handleResendVerification()}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4ECDF] bg-white px-4 py-2 text-xs font-semibold text-[#0B7A5C] transition-colors hover:bg-[#EDF7F2] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Mail size={13} aria-hidden="true" />
                      {verifyBusy ? "Menghantar…" : "Hantar Semula E-mel Pengesahan"}
                    </button>
                    {verifySuccess ? (
                      <p role="status" className="mt-2 text-xs font-medium text-[#0B7A5C]">
                        {verifySuccess}
                      </p>
                    ) : null}
                    {verifyError ? (
                      <Alert tone="danger" className="mt-2">
                        {verifyError}
                      </Alert>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {/* C. Akaun & Sesi */}
              <div className="mt-4 rounded-xl border border-[#E5E3DC] bg-white p-4 sm:p-5">
                <h3 className="text-sm font-bold text-[#111827]">Maklumat Akaun &amp; Sesi</h3>
                <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                  <div className="rounded-lg bg-[#F9F8F5] p-3">
                    <dt className="text-[#6B7280]">Status Onboarding</dt>
                    <dd className="mt-1 font-semibold text-[#111827]">
                      {tenantState.kind === "ready"
                        ? tenantState.profile.onboarded
                          ? "Lengkap"
                          : "Belum Lengkap"
                        : "—"}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[#F9F8F5] p-3">
                    <dt className="text-[#6B7280]">Pelan Semasa</dt>
                    <dd className="mt-1 font-semibold text-[#111827]">{planName}</dd>
                  </div>
                  <div className="rounded-lg bg-[#F9F8F5] p-3">
                    <dt className="text-[#6B7280]">Subdomain</dt>
                    <dd className="mt-1 break-all font-mono font-semibold text-[#0B7A5C]">
                      {activePublishedSubdomains.length > 0
                        ? activePublishedSubdomains.join(", ")
                        : publishSlug
                          ? `${publishSlug}.${publishParentHost}`
                          : "—"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DC] pt-4">
                  <p className="max-w-lg text-[11px] leading-5 text-[#6B7280]">
                    Penamatan akaun layan diri belum tersedia dalam backend. Jika anda perlu menutup akaun, sila hantar permintaan melalui{" "}
                    <Link to="/studio/tiket" className="font-semibold text-[#0B7A5C] hover:underline">
                      Tiket Sokongan
                    </Link>
                    .
                  </p>
                  <button
                    type="button"
                    disabled={logoutBusy}
                    onClick={() => void handleLogout()}
                    className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <LogOut size={13} aria-hidden="true" />
                    {logoutBusy ? "Sedang log keluar…" : "Log Keluar"}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
