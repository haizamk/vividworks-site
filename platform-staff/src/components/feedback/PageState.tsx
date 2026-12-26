// pragma: allowlist secret
export { AccessDeniedState } from "@/components/ui/AccessDeniedState";
export { EmptyState } from "@/components/ui/EmptyState";
export { ErrorState } from "@/components/ui/ErrorState";
export { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";

import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6 border-b border-slate-400/15 pb-4">
      <h1 className="text-2xl font-bold tracking-tight text-slate-50">{title}</h1>
      {subtitle ? <p className="mt-1 text-sm text-slate-400">{subtitle}</p> : null}
    </div>
  );
}

export function LoadingState({ label = "Memuatkan data…" }: { label?: string }) {
  return <LoadingSkeleton variant="table" rows={4} label={label} />;
}
