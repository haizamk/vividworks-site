import { useMemo, useState } from "react";
import {
  Briefcase,
  Car,
  Check,
  Code2,
  GraduationCap,
  HeartPulse,
  Home,
  Lightbulb,
  MoreHorizontal,
  Plane,
  Search,
  Shirt,
  ShoppingCart,
  Sprout,
  User,
  Utensils,
  X,
} from "lucide-react";
import { cx } from "../../lib/cx.ts";
import {
  WIZARD_BUSINESS_CATEGORIES,
  type WizardBusinessCategory,
  type WizardCategoryIconKey,
  type WizardDraftState,
} from "../../lib/wizardDraft.ts";
import { WizardField, WizardInput } from "./WizardFormControls.tsx";

const CATEGORY_ICON_MAP: Record<WizardCategoryIconKey, typeof Briefcase> = {
  utensils: Utensils,
  "shopping-cart": ShoppingCart,
  hanger: Shirt,
  briefcase: Briefcase,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  plane: Plane,
  home: Home,
  car: Car,
  code: Code2,
  sprout: Sprout,
  user: User,
  other: MoreHorizontal,
};

export function StepBusinessIdentity({
  draft,
  onSelectCategory,
  onCustomCategoryChange,
}: {
  draft: WizardDraftState;
  onSelectCategory: (category: WizardBusinessCategory) => void;
  onCustomCategoryChange: (value: string) => void;
}) {
  const [categoryQuery, setCategoryQuery] = useState("");

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return WIZARD_BUSINESS_CATEGORIES;
    const matches = WIZARD_BUSINESS_CATEGORIES.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.keywords.toLowerCase().includes(q),
    );
    const otherCard = WIZARD_BUSINESS_CATEGORIES.find((cat) => cat.isOther);
    if (otherCard && !matches.some((m) => m.id === otherCard.id)) {
      return [...matches, otherCard];
    }
    return matches;
  }, [categoryQuery]);

  const otherCategory = WIZARD_BUSINESS_CATEGORIES.find((c) => c.isOther)!;
  const isOtherSelected = draft.businessCategory === otherCategory.name;

  return (
    <div className="space-y-5">
      {/* Hero Illustration + Heading matching mockup */}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <img
          src="/wizard/activity-hero.svg"
          alt="Ilustrasi kedai digital GOSME"
          className="h-28 w-auto shrink-0 select-none sm:h-32"
        />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Apakah aktiviti perniagaan kamu?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
            Pilih aktiviti utama perniagaan kamu. Ini membantu kami mencadangkan templat website yang paling sesuai, susun atur yang relevan dan kandungan permulaan mengikut jenis perniagaan kamu.
          </p>
        </div>
      </div>

      {/* Search + "Tidak pasti? Pilih Lain-lain" pill */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#71717A]"
            aria-hidden="true"
          />
          <label htmlFor="wizard-category-search" className="sr-only">
            Cari aktiviti perniagaan
          </label>
          <input
            id="wizard-category-search"
            type="search"
            value={categoryQuery}
            onChange={(e) => setCategoryQuery(e.target.value)}
            placeholder="Cari aktiviti perniagaan (contoh: restoran, butik, servis, pembinaan...)"
            className="min-h-11 w-full rounded-xl border border-[#DDD9D0] bg-white pr-10 pl-10 text-sm font-medium text-[#18181B] placeholder:text-[#71717A] shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors focus:border-[#0B7A5C] focus:ring-3 focus:ring-[#0B7A5C]/15 focus:outline-none"
          />
          {categoryQuery ? (
            <button
              type="button"
              onClick={() => setCategoryQuery("")}
              aria-label="Kosongkan carian kategori"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-[#71717A] hover:bg-[#F5F4F0] hover:text-[#18181B]"
            >
              <X size={15} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => {
            setCategoryQuery("");
            onSelectCategory(otherCategory);
          }}
          className={cx(
            "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm",
            isOtherSelected
              ? "border-[#0B7A5C] bg-[#D1FAE5] text-[#0B7A5C]"
              : "border-[#BDE5D4] bg-[#E8F5EF] text-[#0B7A5C] hover:bg-[#D7EFE4]",
          )}
        >
          <Lightbulb size={15} aria-hidden="true" />
          <span>Tidak pasti? Pilih Lain-lain</span>
        </button>
      </div>

      {/* 4-column Centered Category Cards Grid */}
      <div
        role="radiogroup"
        aria-label="Pilih aktiviti perniagaan"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
      >
        {filteredCategories.map((cat) => {
          const Icon = CATEGORY_ICON_MAP[cat.icon] ?? MoreHorizontal;
          const isSelected = draft.businessCategory === cat.name;

          return (
            <button
              key={cat.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectCategory(cat)}
              className={cx(
                "relative flex cursor-pointer flex-col items-center rounded-2xl border px-3.5 py-5 text-center transition-all focus:outline-none focus-visible:ring-3 focus-visible:ring-[#0B7A5C]/25",
                isSelected
                  ? "border-[#0B7A5C] bg-[#EAF6F0] ring-2 ring-[#0B7A5C]/20"
                  : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/45 hover:bg-[#FAF9F6]",
              )}
            >
              {isSelected ? (
                <span className="absolute top-2.5 right-2.5 grid size-5 place-items-center rounded-full bg-[#0B7A5C] text-white">
                  <Check size={12} strokeWidth={3} aria-hidden="true" />
                </span>
              ) : null}

              <span
                className={cx(
                  "grid size-11 place-items-center rounded-full transition-colors",
                  cat.isOther
                    ? "bg-[#E8F5EF] text-[#0B7A5C]"
                    : isSelected
                      ? "bg-[#0B7A5C]/12 text-[#0B7A5C]"
                      : "text-[#0B7A5C]",
                )}
              >
                <Icon size={28} strokeWidth={1.6} aria-hidden="true" />
              </span>

              <span className="mt-2.5 text-sm leading-snug font-bold text-[#18181B]">
                {cat.name}
              </span>
              <span className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#52525B]">
                {cat.description}
              </span>
            </button>
          );
        })}
      </div>

      {/* Input Khusus Bila "Lain-lain" Dipilih */}
      {isOtherSelected ? (
        <div className="rounded-2xl border border-[#0B7A5C]/35 bg-white p-4 shadow-[0_1px_3px_rgba(24,24,27,0.04)]">
          <WizardField
            id="wizard-custom-category"
            label="Nyatakan Aktiviti Perniagaan Anda"
            required
            hint="Contoh: Kelab Memanah Komuniti, Servis Penghantaran Haiwan, atau Pertubuhan Kebajikan."
          >
            <WizardInput
              id="wizard-custom-category"
              required
              value={draft.customCategory}
              onChange={(e) => onCustomCategoryChange(e.target.value)}
              placeholder="Tulis jenis perniagaan atau aktiviti anda..."
            />
          </WizardField>
        </div>
      ) : null}
    </div>
  );
}
