import { LegalPage } from "./LegalPage.tsx";

const description =
  "Polisi Privasi rasmi platform GOSME yang dikendalikan oleh Vividworks Systems.";

const privacySections = [
  {
    heading: "1. Pengenalan",
    body: [
      "Vividworks Systems ('Pengendali', 'kami' atau 'GOSME') menghormati privasi pengguna platform GOSME di https://gosme.my dan https://app.gosme.my.",
      "Polisi Privasi ini menerangkan jenis maklumat yang dikumpulkan, tujuan penggunaan, perlindungan data serta hak anda berkaitan maklumat peribadi.",
    ],
  },
  {
    heading: "2. Maklumat yang Dikumpulkan",
    body: [
      "Maklumat akaun: nama pengguna, alamat e-mel (ditukar kepada huruf kecil secara automatik), maklumat pengesahan akaun dan sesi log masuk.",
      "Maklumat projek dan laman web: nama perniagaan, butiran wizard, teks, imej, logo dan tetapan reka bentuk yang anda masukkan.",
      "Maklumat teknikal dan komunikasi: log aktiviti asas bagi kestabilan platform serta rekod mesej sekiranya anda menghubungi sokongan melalui e-mel atau live chat.",
    ],
  },
  {
    heading: "3. Tujuan Penggunaan Maklumat",
    body: [
      "Maklumat digunakan untuk mendaftar dan mengurus akaun, mengesahkan akses, memproses janaan laman web AI, menyediakan editor dan penerbitan laman, memproses langganan berbayar, memberikan sokongan teknikal serta mematuhi keperluan undang-undang.",
      "Kami tidak menjual maklumat peribadi pengguna kepada pihak ketiga sebagai senarai data pemasaran.",
    ],
  },
  {
    heading: "4. Pemprosesan AI dan Infrastruktur Pihak Ketiga",
    body: [
      "Maklumat yang dimasukkan ke dalam wizard atau permintaan AI mungkin diproses melalui penyedia teknologi AI dan automasi pihak ketiga (termasuk n8n dan model AI) semata-mata untuk menjana draf reka bentuk dan kandungan laman web anda.",
      "Infrastruktur utama platform merangkumi pangkalan data PostgreSQL berpusat, storan awan Cloudflare R2 dan KV untuk penerbitan laman, serta perkhidmatan penghantaran e-mel Resend (support@gosme.my).",
    ],
  },
  {
    heading: "5. Laman Web yang Diterbitkan oleh Pengguna",
    body: [
      "Kandungan laman web yang anda terbitkan pada subdomain gosme.my atau domain tersuai anda boleh diakses oleh orang awam. Pengguna bertanggungjawab memastikan sebarang maklumat peribadi atau bahan pihak ketiga yang dipaparkan mempunyai kebenaran yang sah.",
    ],
  },
  {
    heading: "6. Perlindungan dan Penyimpanan Data",
    body: [
      "Kami melaksanakan langkah keselamatan teknikal dan organisasi yang munasabah termasuk kawalan akses, penyulitan sesi dan sandaran berkala bagi melindungi data pengguna.",
      "Data disimpan selagi diperlukan untuk menyediakan perkhidmatan, mengurus akaun atau memenuhi kewajipan undang-undang. Kata laluan disulitkan dan tidak boleh dilihat oleh pengguna lain atau kakitangan.",
    ],
  },
  {
    heading: "7. Kuki dan Storan Pelayar",
    body: [
      "Aplikasi GOSME menggunakan storan pelayar (seperti localStorage / sessionStorage) yang diperlukan untuk mengekalkan sesi log masuk dan pilihan kerja anda dalam Studio. Anda boleh memadam storan ini melalui tetapan pelayar, namun anda perlu log masuk semula selepas itu.",
    ],
  },
  {
    heading: "8. Hak dan Permintaan Pengguna",
    body: [
      "Tertakluk kepada undang-undang yang terpakai, anda berhak meminta akses, pembetulan maklumat yang tidak tepat, atau pemadaman maklumat peribadi anda dengan menghubungi support@gosme.my.",
      "Pengesahan identiti mungkin diperlukan sebelum sebarang permintaan data diproses.",
    ],
  },
  {
    heading: "9. Hubungi Kami",
    body: [
      "Untuk sebarang pertanyaan, aduan atau permintaan berkaitan privasi, sila hubungi kami melalui e-mel atau live chat:",
      "Vividworks Systems — Suite: 33-01, 33rd Floor, Menara Keck Seng, Kuala Lumpur.",
      "E-mel bantuan: support@gosme.my · Laman web: https://gosme.my (Tiada talian telefon rasmi; semua urusan dikendalikan melalui e-mel dan live chat).",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Polisi Privasi GOSME"
      description={description}
      path="/privacy"
      sections={privacySections.map((section, idx) => ({
        id: `privasi-${idx + 1}`,
        heading: section.heading,
        body: section.body.join("\n\n"),
      }))}
    />
  );
}
