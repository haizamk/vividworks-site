import { useEffect, useId, useRef, useState } from "react";
import { Link2, Type, X } from "lucide-react";
import { EDITOR_FONT_OPTIONS } from "../../lib/editorFonts.ts";
import { sanitizeEditorHref } from "../../lib/editorLinkUrl.ts";
import type { SelectedTextSnapshot } from "./GrapesSpikeCanvas.tsx";

export type MobileTextEditModalProps = {
  open: boolean;
  snapshot: SelectedTextSnapshot | null;
  onClose: () => void;
  onApply: (patch: {
    text: string;
    fontFamily: string;
    fontSize: string;
    color: string;
    href: string;
    openInNewTab: boolean;
  }) => void;
};

const FONT_SIZE_PRESETS = ["", "14px", "16px", "18px", "22px", "28px", "36px", "48px"] as const;

export function MobileTextEditModal({
  open,
  snapshot,
  onClose,
  onApply,
}: MobileTextEditModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [fontFamily, setFontFamily] = useState("");
  const [fontSize, setFontSize] = useState("");
  const [color, setColor] = useState("");
  const [href, setHref] = useState("");
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [urlError, setUrlError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !snapshot) return;
    setText(snapshot.text);
    setFontFamily(snapshot.fontFamily);
    setFontSize(snapshot.fontSize);
    setColor(snapshot.color);
    setHref(snapshot.href);
    setOpenInNewTab(snapshot.openInNewTab);
    setUrlError(null);
  }, [open, snapshot]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 20);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    const handleClose = () => {
      dialog.returnValue = "";
    };

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        onClose();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [onClose]);

  const effectivePreviewColor = color && /^#[0-9a-f]{6}$/i.test(color) ? color : "#051303";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="gosme-native-dialog m-auto w-[min(94vw,30rem)] max-h-[90svh] overflow-hidden rounded-2xl border border-[#E8EAE8] bg-white p-0 text-[#18181B] shadow-2xl"
    >
      <form
        className="flex max-h-[90svh] flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          const sanitized = sanitizeEditorHref(href);
          if (!sanitized.valid) {
            setUrlError(sanitized.error ?? "Format URL tidak sah.");
            return;
          }
          setUrlError(null);
          onApply({
            text,
            fontFamily,
            fontSize: fontSize.trim(),
            color: color.trim(),
            href: sanitized.href,
            openInNewTab,
          });
        }}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#E8EAE8] bg-[#F9F9F8] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#0F6B54]/10 text-[#0F6B54]">
              <Type size={15} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="truncate text-sm font-semibold text-[#051303]">
                Edit Teks, Pautan &amp; Font
              </h2>
              <p className="truncate text-[11px] text-[#52525B]">
                {snapshot?.label ?? "Elemen teks"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border border-[#E8EAE8] bg-white text-[#52525B] hover:text-[#051303]"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <div className="space-y-1.5">
            <label htmlFor="gosme-mobile-text-input" className="block text-xs font-semibold text-[#051303]">
              Teks
            </label>
            <textarea
              ref={textareaRef}
              id="gosme-mobile-text-input"
              rows={4}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Taip teks baharu di sini…"
              style={{
                fontFamily: fontFamily || undefined,
                color: effectivePreviewColor,
              }}
              className="w-full rounded-xl border border-[#D4D4CE] bg-white px-3 py-2.5 text-sm leading-relaxed focus:border-[#0F6B54] focus:outline-none focus:ring-2 focus:ring-[#0F6B54]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="gosme-mobile-url-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#051303]"
            >
              <Link2 size={13} className="text-[#0F6B54]" aria-hidden="true" />
              {snapshot?.isLinkElement
                ? "Pautan / URL Butang / Link"
                : "Pautan / URL (Pilihan — jadikan teks boleh diklik)"}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="gosme-mobile-url-input"
                type="text"
                inputMode="url"
                value={href}
                onChange={(event) => {
                  setHref(event.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://wa.me/60... · https://laman.com · #contact"
                className="h-10 min-w-0 flex-1 rounded-xl border border-[#D4D4CE] bg-white px-3 text-xs text-[#051303] focus:border-[#0F6B54] focus:outline-none focus:ring-2 focus:ring-[#0F6B54]/20"
              />
              {href ? (
                <button
                  type="button"
                  onClick={() => {
                    setHref("");
                    setUrlError(null);
                  }}
                  className="h-10 shrink-0 cursor-pointer rounded-xl border border-[#E8EAE8] bg-[#F9F9F8] px-2.5 text-[11px] font-medium text-[#52525B] hover:text-[#051303]"
                >
                  Padam
                </button>
              ) : null}
            </div>
            {urlError ? (
              <p role="alert" className="text-[11px] font-medium text-[#9F1D35]">
                {urlError}
              </p>
            ) : (
              <p className="text-[10px] leading-4 text-[#71717A]">
                Contoh: https://wa.me/60123456789 · https://contoh.com · tel:+60123456789 · #contact
              </p>
            )}
            {href.trim() &&
            !href.trim().startsWith("#") &&
            !/^(?:mailto:|tel:)/i.test(href.trim()) ? (
              <label className="mt-1 inline-flex cursor-pointer items-center gap-2 text-xs text-[#3F4740]">
                <input
                  type="checkbox"
                  checked={openInNewTab}
                  onChange={(event) => setOpenInNewTab(event.target.checked)}
                  className="size-4 accent-[#0F6B54]"
                />
                Buka di tab baharu
              </label>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gosme-mobile-font-select" className="block text-xs font-semibold text-[#051303]">
              Jenis Font
            </label>
            <select
              id="gosme-mobile-font-select"
              value={fontFamily}
              onChange={(event) => setFontFamily(event.target.value)}
              className="h-10 w-full rounded-xl border border-[#D4D4CE] bg-white px-3 text-sm text-[#051303] focus:border-[#0F6B54] focus:outline-none"
            >
              {EDITOR_FONT_OPTIONS.map((opt) => (
                <option key={opt.id || "default"} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p
              className="rounded-xl border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-base"
              style={{
                fontFamily: fontFamily || undefined,
                color: effectivePreviewColor,
                fontSize: fontSize || undefined,
              }}
            >
              {text.trim() ? text.trim().slice(0, 80) : "Contoh paparan gaya tulisan perniagaan anda."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="gosme-mobile-font-size" className="block text-xs font-semibold text-[#051303]">
                Saiz Font
              </label>
              <select
                id="gosme-mobile-font-size"
                value={FONT_SIZE_PRESETS.includes(fontSize as (typeof FONT_SIZE_PRESETS)[number]) ? fontSize : "custom"}
                onChange={(event) => {
                  const val = event.target.value;
                  if (val !== "custom") setFontSize(val);
                }}
                className="h-10 w-full rounded-xl border border-[#D4D4CE] bg-white px-3 text-sm text-[#051303] focus:border-[#0F6B54] focus:outline-none"
              >
                <option value="">Lalai Templat</option>
                {FONT_SIZE_PRESETS.filter(Boolean).map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
                {!FONT_SIZE_PRESETS.includes(fontSize as (typeof FONT_SIZE_PRESETS)[number]) && fontSize ? (
                  <option value="custom">{fontSize}</option>
                ) : null}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="gosme-mobile-font-color" className="block text-xs font-semibold text-[#051303]">
                Warna Teks
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="gosme-mobile-font-color"
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(color) ? color : "#051303"}
                  onChange={(event) => setColor(event.target.value)}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-xl border border-[#D4D4CE] bg-white p-1"
                />
                <input
                  type="text"
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  placeholder="Lalai templat"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-[#D4D4CE] bg-white px-3 text-xs text-[#051303] focus:border-[#0F6B54] focus:outline-none"
                />
                {color ? (
                  <button
                    type="button"
                    onClick={() => setColor("")}
                    className="h-10 shrink-0 cursor-pointer rounded-xl border border-[#E8EAE8] bg-[#F9F9F8] px-2.5 text-[11px] font-medium text-[#52525B] hover:text-[#051303]"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E8EAE8] bg-[#F9F9F8] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 cursor-pointer rounded-full border border-[#D4D4CE] bg-white px-4 text-xs font-medium text-[#051303] hover:bg-[#F3F4F3]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="h-9 cursor-pointer rounded-full bg-[#0F6B54] px-5 text-xs font-semibold text-white hover:bg-[#0b5643]"
          >
            Simpan Perubahan
          </button>
        </div>
      </form>
    </dialog>
  );
}
