// pragma: allowlist secret
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type ToastTone = "success" | "error" | "warning" | "info";

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
};

type ToastItem = ToastInput & {
  id: string;
  tone: ToastTone;
};

type ToastContextValue = {
  pushToast: (toast: ToastInput) => string;
  dismissToast: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_CLASS: Record<ToastTone, { card: string; icon: string }> = {
  success: {
    card: "border-emerald-500/35 bg-[#0D1E22] text-emerald-100",
    icon: "text-emerald-400",
  },
  error: {
    card: "border-rose-500/35 bg-[#20111B] text-rose-100",
    icon: "text-rose-400",
  },
  warning: {
    card: "border-amber-500/35 bg-[#201A0F] text-amber-100",
    icon: "text-amber-400",
  },
  info: {
    card: "border-cyan-500/35 bg-[#0D1D2B] text-cyan-100",
    icon: "text-cyan-400",
  },
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  const cls = `mt-0.5 shrink-0 ${TONE_CLASS[tone].icon}`;
  if (tone === "success") return <CheckCircle2 size={18} className={cls} aria-hidden="true" />;
  if (tone === "error") return <AlertCircle size={18} className={cls} aria-hidden="true" />;
  if (tone === "warning") return <AlertTriangle size={18} className={cls} aria-hidden="true" />;
  return <Info size={18} className={cls} aria-hidden="true" />;
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const duration = toast.durationMs ?? 5000;
    if (duration <= 0 || paused) return;
    const timer = window.setTimeout(() => onDismiss(toast.id), duration);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.durationMs, paused, onDismiss]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`motion-safe-transition pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border p-4 shadow-2xl transition-all ${TONE_CLASS[toast.tone].card}`}
    >
      <ToastIcon tone={toast.tone} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{toast.title}</p>
        {toast.description ? (
          <p className="mt-0.5 text-xs leading-relaxed opacity-85">{toast.description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Tutup notifikasi"
        className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const counterRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((input: ToastInput) => {
    counterRef.current += 1;
    const id = `toast-${counterRef.current}`;
    const item: ToastItem = {
      ...input,
      id,
      tone: input.tone ?? "info",
    };
    setToasts((prev) => [...prev.slice(-4), item]);
    setAnnouncement(input.description ? `${input.title}. ${input.description}` : input.title);
    return id;
  }, []);

  return (
    <ToastContext.Provider value={{ pushToast, dismissToast }}>
      {children}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      <div
        role="region"
        aria-label="Notifikasi"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(92vw,24rem)] flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
