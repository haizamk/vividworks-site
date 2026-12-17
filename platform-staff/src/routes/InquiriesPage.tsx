// pragma: allowlist secret
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { JsonDiagnostic } from "@/components/data-display/JsonDiagnostic";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/feedback/PageState";
import { formatDateTime } from "@/lib/format";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import { readSession } from "@/lib/platformStaffSession";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";

type InquiryRow = {
  id: string;
  name: string;
  email: string;
  business: string;
  plan: string;
  message: string;
  created_at: string | null;
};

export function InquiriesPage() {
  const { me } = usePlatformStaffAuth();
  const canExport = hasPermission(me, "inquiries.export");
  const [rows, setRows] = useState<InquiryRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.paginated<InquiryRow>("/inquiries", {
        page,
        per_page: 25,
        email: email || undefined,
        plan: plan || undefined,
        q: q || undefined,
      });
      setRows(res.data);
      setMeta(res.meta);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [page, email, plan, q]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleExport() {
    setExportNotice(null);
    setError(null);
    const session = readSession();
    const configured = import.meta.env.VITE_PLATFORM_STAFF_API_URL as string | undefined;
    if (!configured?.trim()) {
      setError("Export unavailable: VITE_PLATFORM_STAFF_API_URL is not set");
      return;
    }
    const base = configured.replace(/\/$/, "");
    const url = new URL(`${base}/inquiries/export`, window.location.origin);
    if (email) url.searchParams.set("email", email);
    if (plan) url.searchParams.set("plan", plan);
    if (q) url.searchParams.set("q", q);
    try {
      const res = await fetch(url.pathname + url.search, {
        headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw { message: (body as { message?: string }).message ?? `Export failed (${res.status})` };
      }
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `inquiries-export-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      setExportNotice("Export downloaded.");
    } catch (e) {
      setError((e as ApiError).message);
    }
  }

  return (
    <div>
      <PageHeader title="Inquiries" subtitle="Contact form submissions (read-only for Support)" />
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className="rounded-md border px-2 py-1 text-sm"
          placeholder="Filter email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setPage(1);
          }}
        />
        <input
          className="rounded-md border px-2 py-1 text-sm"
          placeholder="Plan"
          value={plan}
          onChange={(e) => {
            setPlan(e.target.value);
            setPage(1);
          }}
        />
        <input
          className="rounded-md border px-2 py-1 text-sm"
          placeholder="Search name/message"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        {canExport ? (
          <button
            type="button"
            className="rounded-md bg-slate-900 px-3 py-1 text-sm text-white"
            onClick={() => void handleExport()}
          >
            Export CSV
          </button>
        ) : null}
      </div>
      {exportNotice ? <p className="mb-2 text-sm text-green-800">{exportNotice}</p> : null}
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && rows.length === 0 ? <EmptyState>No inquiries match filters.</EmptyState> : null}
      {rows.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Plan</th>
                  <th className="px-3 py-2">When</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="px-3 py-2">
                      <Link className="text-blue-700 hover:underline" to={`/inquiries/${r.id}`}>
                        {r.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{r.email}</td>
                    <td className="px-3 py-2">{r.plan}</td>
                    <td className="px-3 py-2">{formatDateTime(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar meta={meta} onPage={setPage} />
        </>
      ) : null}
    </div>
  );
}

export function InquiryDetailPage() {
  const { inquiryId } = useParams();
  const [data, setData] = useState<InquiryRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!inquiryId) return;
    void platformStaffApi
      .get<{ data: InquiryRow }>(`/inquiries/${inquiryId}`)
      .then((r) => setData(r.data))
      .catch((e: ApiError) => setError(e.message));
  }, [inquiryId]);

  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;

  return (
    <div>
      <PageHeader title={data.name} subtitle="Inquiry detail" />
      <dl className="space-y-3 rounded-lg border bg-white p-4 text-sm">
        <div>
          <dt className="text-slate-500">Email</dt>
          <dd>{data.email}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Business</dt>
          <dd>{data.business}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Plan</dt>
          <dd>{data.plan}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Submitted</dt>
          <dd>{formatDateTime(data.created_at)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Message</dt>
          <dd className="mt-1 whitespace-pre-wrap rounded-md bg-slate-50 p-3">{data.message}</dd>
        </div>
      </dl>
      <JsonDiagnostic label="Raw inquiry payload" value={data} />
      <Link className="mt-4 inline-block text-blue-700 hover:underline" to="/inquiries">
        Back to list
      </Link>
    </div>
  );
}