import { LegalPage } from "./LegalPage.tsx";

const description =
  "Terma dan Syarat rasmi penggunaan platform pembina laman web AI GOSME oleh Vividworks Systems.";

const termsSections = [
  {
    heading: "1. Pengenalan",
    body: [
      "Terma dan Syarat ini mengawal penggunaan platform GOSME (https://gosme.my), sebuah perkhidmatan pembinaan laman web AI yang dikendalikan oleh Vividworks Systems.",
      "Alamat operasi utama: Suite: 33-01, 33rd Floor, Menara Keck Seng, Kuala Lumpur. Pertanyaan rasmi dan bantuan hanya diuruskan melalui e-mel support@gosme.my dan live chat (tiada nombor telefon rasmi).",
      "Dengan mendaftar atau menggunakan GOSME, anda bersetuju untuk mematuhi Terma dan Syarat ini serta Polisi Privasi GOSME. Jika anda tidak bersetuju, sila hentikan pendaftaran atau penggunaan platform.",
    ],
  },
  {
    heading: "2. Definisi",
    body: [
      "GOSME / Platform merujuk kepada aplikasi, editor visual dan perkhidmatan pembinaan laman web di gosme.my dan app.gosme.my.",
      "Pengendali merujuk kepada Vividworks Systems. Pengguna merujuk kepada individu atau perniagaan yang mendaftar akaun GOSME.",
      "Kandungan Pengguna merujuk kepada teks, imej, logo, maklumat perniagaan dan bahan yang dimuat naik atau dimasukkan oleh pengguna.",
    ],
  },
  {
    heading: "3. Pendaftaran dan Akaun",
    body: [
      "Pengguna hendaklah memberikan maklumat pendaftaran yang tepat, lengkap dan terkini serta bertanggungjawab menjaga kerahsiaan kata laluan akaun masing-masing.",
      "Pengguna hendaklah memaklumkan kepada support@gosme.my dengan segera sekiranya mengesyaki penggunaan akaun tanpa kebenaran.",
      "Pengendali berhak mengambil tindakan munasabah termasuk penggantungan akaun sekiranya terdapat bukti penyalahgunaan atau pelanggaran Terma ini.",
    ],
  },
  {
    heading: "4. Pelan Perkhidmatan dan Had Penggunaan",
    body: [
      "Pelan Starter (RM0 / Percuma Selamanya) merangkumi satu (1) penjanaan AI sepanjang hayat bagi setiap tenant, 1 laman web aktif (1–3 halaman), 3 gambar AI, editor visual manual, dan subdomain percuma {slug}.gosme.my berserta lencana footer 'Dibina Percuma oleh GOSME' yang wajib dikekalkan.",
      "Pelan Grow dan Pro menawarkan kuota bulanan lebih tinggi, sokongan domain tersuai (Custom Domain) serta pilihan menyunting teks lencana footer mengikut syarat pelan aktif masing-masing.",
      "Harga, ciri dan had penggunaan setiap pelan boleh dikemas kini dari semasa ke semasa dan akan dipaparkan secara telus pada halaman harga rasmi GOSME.",
    ],
  },
  {
    heading: "5. Subdomain dan Domain Tersuai",
    body: [
      "Laman web yang diterbitkan melalui GOSME diberikan alamat subdomain di bawah gosme.my. Pengguna bertanggungjawab memastikan nama subdomain tidak melanggar tanda dagangan, hak pihak ketiga atau undang-undang.",
      "Pelan berbayar yang layak membenarkan sambungan domain tersuai (Custom Domain) milik pengguna sendiri, sementara subdomain {slug}.gosme.my kekal sebagai alamat sandaran (fallback).",
    ],
  },
  {
    heading: "6. Penggunaan Kecerdasan Buatan (AI)",
    body: [
      "Hasil janaan AI (teks, susun atur dan imej) dihasilkan secara automatik dan mungkin mengandungi ketidaktepatan. Pengguna bertanggungjawab menyemak, mengesahkan dan menyunting semua kandungan sebelum menerbitkan laman web.",
      "Pengguna tidak dibenarkan menggunakan fungsi AI untuk menghasilkan kandungan yang menyalahi undang-undang, memfitnah, menipu atau melanggar hak cipta pihak lain.",
    ],
  },
  {
    heading: "7. Pembayaran, Pembaharuan dan Tempoh Ihsan",
    body: [
      "Langganan berbayar (seperti Pelan Grow) diproses melalui pembayaran berulang rasmi (PayPal Live). Harga, tempoh bil dan syarat pembaharuan dipaparkan sebelum pengesahan pembayaran.",
      "Sekiranya pembayaran gagal bagi langganan aktif, tempoh ihsan selama tujuh (7) hari kalendar akan diberikan sebelum akses ciri berbayar dihadkan. Penggantungan atau pembatalan tidak memadam data laman web pengguna secara automatik.",
    ],
  },
  {
    heading: "8. Kandungan Pengguna dan Harta Intelek",
    body: [
      "Pengguna mengekalkan hak milik terhadap Kandungan Pengguna yang dimiliki secara sah. Pengguna memberikan lesen terhad kepada Pengendali untuk menyimpan, memproses, memaparkan dan menerbitkan kandungan tersebut bagi tujuan mengendalikan perkhidmatan GOSME.",
      "Semua hak terhadap perisian, jenama, reka bentuk platform dan teknologi GOSME kekal milik Vividworks Systems.",
    ],
  },
  {
    heading: "9. Ketersediaan Perkhidmatan dan Had Liabiliti",
    body: [
      "Vividworks Systems berusaha memastikan platform stabil dan pantas, namun gangguan sementara mungkin berlaku akibat penyelenggaraan atau faktor pihak ketiga di luar kawalan munasabah.",
      "Setakat yang dibenarkan oleh undang-undang Malaysia, Pengendali tidak bertanggungjawab terhadap kerugian tidak langsung, kehilangan peluang perniagaan atau kehilangan keuntungan berpunca daripada penggunaan platform.",
    ],
  },
  {
    heading: "10. Hubungi Kami",
    body: [
      "Sebarang pertanyaan berkaitan Terma dan Syarat ini boleh diajukan melalui e-mel atau live chat:",
      "Vividworks Systems — Suite: 33-01, 33rd Floor, Menara Keck Seng, Kuala Lumpur.",
      "E-mel bantuan: support@gosme.my · Laman web: https://gosme.my (Tiada talian telefon rasmi; semua urusan dikendalikan melalui e-mel dan live chat).",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terma dan Syarat GOSME"
      description={description}
      path="/terms"
      sections={termsSections.map((section, idx) => ({
        id: `terma-${idx + 1}`,
        heading: section.heading,
        body: section.body.join("\n\n"),
      }))}
    />
  );
}
