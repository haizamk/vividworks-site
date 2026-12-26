// pragma: allowlist secret
import type { PlatformRole } from "./platformStaffTypes";

export type PermissionItemDef = {
  code: string;
  label: string;
  description: string;
  sensitive?: boolean;
};

export type UnavailableActionDef = {
  label: string;
  reason: string;
};

export type PermissionModuleGroup = {
  id: string;
  title: string;
  description: string;
  alwaysEnabled?: boolean;
  alwaysEnabledNote?: string;
  permissions: PermissionItemDef[];
  unavailableActions?: UnavailableActionDef[];
};

export const PERMISSION_MODULES: PermissionModuleGroup[] = [
  {
    id: "overview",
    title: "Ringkasan Admin",
    description: "Papan pemuka utama dan carian global asas.",
    alwaysEnabled: true,
    alwaysEnabledNote: "Tersedia untuk semua admin aktif yang disahkan.",
    permissions: [],
  },
  {
    id: "customers",
    title: "Pelanggan",
    description: "Akses rekod pelanggan, pengaktifan, penggantungan dan pengurusan akaun.",
    permissions: [
      {
        code: "users.view",
        label: "Lihat Pelanggan",
        description: "Melihat senarai dan butiran akaun pelanggan.",
      },
      {
        code: "users.manage",
        label: "Urus Pelanggan (Tambah, Edit, Aktifkan, Nyahaktifkan, Padam)",
        description: "Menambah, mengemas kini, menggantung, mengaktifkan semula atau memadam pelanggan yang layak.",
        sensitive: true,
      },
    ],
  },
  {
    id: "business_accounts",
    title: "Akaun Perniagaan",
    description: "Pengurusan Akaun Perniagaan pelanggan dan keahliannya.",
    permissions: [
      {
        code: "tenants.view",
        label: "Lihat Akaun Perniagaan",
        description: "Melihat senarai, butiran dan ahli Akaun Perniagaan.",
      },
      {
        code: "tenants.manage",
        label: "Urus Akaun Perniagaan (Tambah, Edit, Aktifkan, Gantung, Padam)",
        description: "Mencipta, mengedit, menukar status atau memadam Akaun Perniagaan mengikut polisi selamat.",
        sensitive: true,
      },
    ],
  },
  {
    id: "websites",
    title: "Laman Web",
    description: "Pengurusan laman web pelanggan dan kitaran penerbitan.",
    permissions: [
      {
        code: "projects.view",
        label: "Lihat Laman Web",
        description: "Melihat senarai dan butiran laman web pelanggan.",
      },
      {
        code: "projects.manage",
        label: "Urus Laman Web (Tambah, Edit, Aktifkan, Terbitkan, Nyahterbitkan, Padam)",
        description: "Mencipta, menyunting, menerbitkan, menyahaktifkan atau memadam laman web.",
        sensitive: true,
      },
    ],
  },
  {
    id: "promotions",
    title: "Promosi",
    description: "Kod promosi, diskaun dan paparan promosi halaman hadapan.",
    permissions: [
      {
        code: "promotions.view",
        label: "Lihat Promosi",
        description: "Melihat senarai kod promosi dan statusnya.",
      },
      {
        code: "promotions.manage",
        label: "Urus Promosi (Tambah, Edit, Aktifkan, Nyahaktifkan, Padam)",
        description: "Mencipta, mengubah suai, mengaktifkan, menyahaktifkan atau memadam promosi.",
      },
    ],
  },
  {
    id: "pricing",
    title: "Harga Pelan & Langganan",
    description: "Katalog harga pelan dan pelarasan langganan pelanggan.",
    permissions: [
      {
        code: "subscriptions.view",
        label: "Lihat Harga Pelan & Langganan",
        description: "Melihat katalog pelan dan rekod langganan Akaun Perniagaan.",
      },
      {
        code: "subscriptions.manage",
        label: "Urus Langganan Pelanggan",
        description: "Melaras status atau pelan langganan pelanggan.",
        sensitive: true,
      },
      {
        code: "billing.catalog.sandbox.write",
        label: "Edit Katalog Harga Sandbox",
        description: "Mengemas kini konfigurasi harga pelan persekitaran ujian (Sandbox).",
      },
      {
        code: "billing.catalog.live.write",
        label: "Edit Katalog Harga Live",
        description: "Mengemas kini konfigurasi harga pelan Live. Tindakan berisiko tinggi.",
        sensitive: true,
      },
    ],
  },
  {
    id: "payments",
    title: "Pembayaran",
    description: "Sejarah transaksi pembayaran, sesi checkout dan webhook PayPal.",
    permissions: [
      {
        code: "payment_transactions.view",
        label: "Lihat Transaksi Pembayaran",
        description: "Melihat rekod transaksi pembayaran dan sesi checkout.",
      },
      {
        code: "billing.webhooks.view",
        label: "Lihat Webhook Pembayaran",
        description: "Melihat log peristiwa webhook daripada penyedia pembayaran.",
      },
      {
        code: "billing.webhooks.replay",
        label: "Replay Webhook Pembayaran",
        description: "Menghantar semula peristiwa webhook pembayaran untuk pemulihan.",
        sensitive: true,
      },
      {
        code: "payment_transactions.mutate",
        label: "Mutasi Transaksi Pembayaran",
        description: "Tersimpan dalam enum backend; tiada endpoint mutasi langsung dibuka buat masa ini.",
        sensitive: true,
      },
    ],
    unavailableActions: [
      {
        label: "Edit / Refund Transaksi Manual",
        reason: "Belum tersedia di backend",
      },
    ],
  },
  {
    id: "accounting",
    title: "Akaunting",
    description: "Ringkasan hasil, transaksi dan laporan kewangan asas.",
    permissions: [
      {
        code: "accounting.view",
        label: "Lihat Akaunting",
        description: "Melihat ringkasan kewangan dan statistik akaunting.",
      },
    ],
    unavailableActions: [
      {
        label: "Eksport Laporan Akaunting (CSV / PDF)",
        reason: "Belum tersedia di backend",
      },
    ],
  },
  {
    id: "tickets",
    title: "Tiket Sokongan",
    description: "Pengurusan tiket sokongan pelanggan, balasan dan status.",
    permissions: [
      {
        code: "tickets.view",
        label: "Lihat Tiket Sokongan",
        description: "Melihat senarai tiket dan mesej perbualan pelanggan.",
      },
      {
        code: "tickets.manage",
        label: "Urus Tiket (Balas & Tukar Status)",
        description: "Membalas tiket sokongan dan mengemas kini status tiket.",
      },
    ],
  },
  {
    id: "inquiries",
    title: "Pertanyaan",
    description: "Pengurusan pertanyaan pelanggan baharu dan eksport CSV.",
    permissions: [
      {
        code: "inquiries.view",
        label: "Lihat Pertanyaan",
        description: "Melihat senarai dan butiran pertanyaan masuk.",
      },
      {
        code: "inquiries.export",
        label: "Eksport Pertanyaan",
        description: "Memuat turun rekod pertanyaan sebagai fail eksport.",
      },
    ],
  },
  {
    id: "staff",
    title: "Pasukan Admin",
    description: "Akses kepada pengurusan akaun pentadbir dan kebenaran individu.",
    permissions: [
      {
        code: "staff.view",
        label: "Lihat Pasukan Admin",
        description: "Melihat senarai admin, butiran dan kebenaran semasa.",
      },
      {
        code: "staff.manage",
        label: "Urus Admin (Tambah, Edit, Aktifkan, Nyahaktifkan, Kebenaran)",
        description: "Kebenaran sensitif. Tetapan Super Admin kekal dikunci di backend.",
        sensitive: true,
      },
    ],
  },
  {
    id: "audit",
    title: "Rekod Audit & Aktiviti",
    description: "Sejarah tindakan pentadbiran dan pemantauan aktiviti sistem.",
    permissions: [
      {
        code: "audit.full",
        label: "Lihat Rekod Audit Penuh",
        description: "Melihat semua rekod audit dan aktiviti pentadbiran.",
        sensitive: true,
      },
      {
        code: "audit.support_filtered",
        label: "Lihat Rekod Aktiviti Sokongan",
        description: "Melihat rekod audit bertapis yang berkaitan tugasan sokongan.",
      },
    ],
  },
  {
    id: "system",
    title: "Kesihatan Sistem",
    description: "Status operasi dan metrik teknikal asas platform.",
    permissions: [
      {
        code: "system.health.view",
        label: "Lihat Kesihatan Sistem",
        description: "Melihat status asas servis dan kesihatan platform.",
      },
    ],
  },
];

export const ALL_PERMISSION_CODES: string[] = PERMISSION_MODULES.flatMap((group) =>
  group.permissions.map((perm) => perm.code),
);

export const TOTAL_PERMISSION_COUNT = ALL_PERMISSION_CODES.length;

export const ROLE_DEFAULT_PERMISSIONS: Record<PlatformRole, string[]> = {
  SUPER_ADMIN: [...ALL_PERMISSION_CODES],
  ADMIN: [
    "staff.view",
    "users.view",
    "users.manage",
    "tenants.view",
    "tenants.manage",
    "projects.view",
    "projects.manage",
    "subscriptions.view",
    "payment_transactions.view",
    "billing.webhooks.view",
    "inquiries.view",
    "inquiries.export",
    "audit.full",
    "audit.support_filtered",
    "system.health.view",
    "promotions.view",
    "promotions.manage",
    "accounting.view",
    "tickets.view",
    "tickets.manage",
  ],
  BILLING_ADMIN: [
    "users.view",
    "tenants.view",
    "projects.view",
    "subscriptions.view",
    "subscriptions.manage",
    "payment_transactions.view",
    "billing.catalog.sandbox.write",
    "billing.webhooks.view",
    "promotions.view",
    "promotions.manage",
    "accounting.view",
  ],
  SUPPORT: [
    "users.view",
    "tenants.view",
    "projects.view",
    "subscriptions.view",
    "inquiries.view",
    "audit.support_filtered",
    "system.health.view",
    "tickets.view",
    "tickets.manage",
  ],
};

export function findPermissionLabel(code: string): string {
  for (const group of PERMISSION_MODULES) {
    const found = group.permissions.find((p) => p.code === code);
    if (found) return found.label;
  }
  return code;
}

export function formatAuditActionLabel(action: string): string {
  switch (action) {
    case "platform_staff.created":
      return "Admin baharu ditambah";
    case "platform_staff.updated":
      return "Maklumat admin dikemas kini";
    case "platform_staff.role_changed":
      return "Peranan admin diubah";
    case "platform_staff.permissions_updated":
      return "Kebenaran individu dikemas kini";
    case "platform_staff.deactivated":
      return "Admin dinyahaktifkan";
    case "platform_staff.reactivated":
      return "Admin diaktifkan semula";
    case "platform_staff.protected_super_admin_blocked":
      return "Cubaan terhadap Super Admin terlindung disekat";
    case "platform_staff.unauthorized_attempt":
      return "Cubaan akses tanpa kebenaran disekat";
    default:
      return action;
  }
}
