import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { readSession } from "@/lib/platformStaffSession";

type Promotion = {
  id: string;
  code: string;
  label: string;
  description: string | null;
  discount_type: "percent" | "fixed";
  discount_value: number;
  currency: string;
  plan_code: "starter" | "grow" | "pro" | null;
  max_redemptions: number | null;
  redemptions_count: number;
  ends_at: string | null;
  is_active: boolean;
  show_on_frontpage: boolean;
};

const API_BASE = "/api/platform/admin/promotions";

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = readSession()?.token ?? "";
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export function PromotionsPage() {
  const [items, setItems] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState("20");
  const [planCode, setPlanCode] = useState<string>("grow");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [showOnFrontpage, setShowOnFrontpage] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API_BASE, { headers: authHeaders() });
      if (!res.ok) throw new Error("Gagal memuatkan senarai promosi.");
      const json = await res.json();
      setItems(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat memuatkan promosi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(API_BASE, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          label: label.trim(),
          discount_type: discountType,
          discount_value: Number(discountValue),
          plan_code: planCode || null,
          max_redemptions: maxRedemptions ? Number(maxRedemptions) : null,
          ends_at: endsAt || null,
          is_active: true,
          show_on_frontpage: showOnFrontpage,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message ?? "Gagal menyimpan kod diskaun.");
      setCode("");
      setLabel("");
      setMaxRedemptions("");
      setEndsAt("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat mencipta promosi.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleField(item: Promotion, field: "is_active" | "show_on_frontpage") {
    try {
      const res = await fetch(`${API_BASE}/${item.id}`, {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ [field]: !item[field] }),
      });
      if (!res.ok) throw new Error("Gagal mengemas kini promosi.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat mengemas kini.");
    }
  }

  async function remove(item: Promotion) {
    if (!window.confirm(`Padam kod promosi ${item.code}?`)) return;
    try {
      const res = await fetch(`${API_BASE}/${item.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Gagal memadam promosi.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat memadam.");
    }
  }

  const activeCount = items.filter((p) => p.is_active).length;
  const totalRedemptions = items.reduce((acc, p) => acc + p.redemptions_count, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Promosi &amp; Diskaun</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Pengurusan Kod Promosi</h1>
        </div>
      </div>

      {error ? (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border border-[#E8EAE8] bg-white p-5">
          <p className="font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Jumlah Kod</p>
          <p className="mt-2 text-2xl font-semibold text-[#051303]">{items.length}</p>
        </div>
        <div className="border border-[#E8EAE8] bg-white p-5">
          <p className="font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Kod Aktif</p>
          <p className="mt-2 text-2xl font-semibold text-[#0F6B54]">{activeCount}</p>
        </div>
        <div className="border border-[#E8EAE8] bg-white p-5">
          <p className="font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Jumlah Penebusan</p>
          <p className="mt-2 text-2xl font-semibold text-[#051303]">{totalRedemptions}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="overflow-x-auto border border-[#E8EAE8] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8EAE8] bg-[#F9F9F8] font-mono text-[10px] tracking-wider text-[#52525B] uppercase">
              <tr>
                <th className="px-4 py-3">Kod</th>
                <th className="px-4 py-3">Diskaun</th>
                <th className="px-4 py-3">Penebusan</th>
                <th className="px-4 py-3">Frontpage</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAE8]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#52525B]">Memuatkan promosi…</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#52525B]">
                    Belum ada kod promosi. Cipta satu di sebelah kanan.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F9F9F8]/70">
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-[#051303]">{item.code}</p>
                      <p className="text-xs text-[#52525B]">{item.label}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0F6B54]">
                      {item.discount_type === "percent"
                        ? `${item.discount_value}%`
                        : `RM ${item.discount_value.toFixed(2)}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#52525B]">
                      {item.redemptions_count} / {item.max_redemptions ?? "∞"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleField(item, "show_on_frontpage")}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          item.show_on_frontpage
                            ? "border-[#0F6B54]/30 bg-[#0F6B54]/10 text-[#0F6B54]"
                            : "border-[#E8EAE8] bg-white text-[#52525B]"
                        }`}
                      >
                        {item.show_on_frontpage ? "Dipapar" : "Tersorok"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleField(item, "is_active")}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          item.is_active
                            ? "border-[#0F6B54]/30 bg-[#0F6B54] text-white"
                            : "border-[#E8EAE8] bg-white text-[#52525B]"
                        }`}
                      >
                        {item.is_active ? "Aktif" : "Nyahaktif"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void remove(item)}
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-[#E8EAE8] text-[#52525B] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        aria-label={`Padam ${item.code}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <form onSubmit={handleCreate} className="space-y-4 border border-[#E8EAE8] bg-white p-5">
          <div className="flex items-center gap-2 border-b border-[#E8EAE8] pb-3">
            <Plus size={16} className="text-[#0F6B54]" />
            <h2 className="text-sm font-semibold text-[#051303]">Kod Diskaun Baharu</h2>
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Kod</label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="cth. GOSME50"
              className="mt-1 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 font-mono text-sm focus:border-[#051303] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Label Kempen</label>
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Diskaun Pelancaran 50%"
              className="mt-1 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Jenis</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "percent" | "fixed")}
                className="mt-1 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:outline-none"
              >
                <option value="percent">Peratus (%)</option>
                <option value="fixed">Tetap (RM)</option>
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Nilai</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="mt-1 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Pelan</label>
              <select
                value={planCode}
                onChange={(e) => setPlanCode(e.target.value)}
                className="mt-1 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:outline-none"
              >
                <option value="">Semua Pelan</option>
                <option value="grow">Grow</option>
                <option value="pro">Pro</option>
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Had Guna</label>
              <input
                type="number"
                min="1"
                placeholder="Tiada had"
                value={maxRedemptions}
                onChange={(e) => setMaxRedemptions(e.target.value)}
                className="mt-1 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Tarikh Tamat</label>
            <input
              type="date"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="mt-1 w-full border border-[#E8EAE8] bg-[#F9F9F8] px-3 py-2 text-sm focus:border-[#051303] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#051303]">
            <input
              type="checkbox"
              checked={showOnFrontpage}
              onChange={(e) => setShowOnFrontpage(e.target.checked)}
              className="size-4 accent-[#0F6B54]"
            />
            Papar di bar pengumuman frontpage gosme.my
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full cursor-pointer bg-[#051303] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Menyimpan…" : "Simpan & Sync"}
          </button>
        </form>
      </div>
    </div>
  );
}
