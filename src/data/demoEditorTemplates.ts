export type DemoTemplateKey = "restoran" | "runcit" | "fesyen" | "servis";

export const DEMO_FONT_URLS: string[] = [
  "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
];

export const DEMO_STATIC_MEDIA = [
  { label: "Nasi Lemak (Hero)", url: "/templates/media/sajian-signature/hero-nasi-lemak.jpg" },
  { label: "Nasi Campur", url: "/templates/media/sajian-signature/menu-nasi-campur.jpg" },
  { label: "Teh Tarik & Suasana", url: "/templates/media/sajian-signature/gallery-teh-tarik.jpg" },
  { label: "Dapur & Cef", url: "/templates/media/sajian-signature/about-chef-kitchen.jpg" },
  { label: "Kafe Moden", url: "/templates/media/urban-bistro/hero-urban-cafe.jpg" },
  { label: "Latte Karamel", url: "/templates/media/urban-bistro/menu-latte-karamel.jpg" },
  { label: "Bakul Barangan Segar", url: "/templates/media/retail-avenue/hero-grocery-basket.jpg" },
  { label: "Lorong Kedai Runcit", url: "/templates/media/retail-avenue/about-store-aisle.jpg" },
  { label: "Fesyen Moden", url: "/templates/media/maison-elegance/hero-modest-fashion.jpg" },
  { label: "Ruang Butik", url: "/templates/media/maison-elegance/about-boutique-interior.jpg" },
  { label: "Perunding Korporat", url: "/templates/media/prestige-advisory/hero-consultant-portrait.jpg" },
  { label: "Meja Konsultasi", url: "/templates/media/apex-consulting/hero.jpg" },
] as const;

export type DemoTemplate = {
  key: DemoTemplateKey;
  label: string;
  html: string;
  css: string;
};

export const DEMO_TEMPLATES: readonly DemoTemplate[] = [
  // ===========================================================================
  // 1. RESTORAN & KAFE — SAJIAN SIGNATURE (Deep Forest Green + Warm Cream + Gold)
  // ===========================================================================
  {
    key: "restoran",
    label: "Restoran & Kafe (Sajian Signature)",
    css: `
      body { margin:0; font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif; color:#1b2620; background:#faf6ee; }
      .ss-wrap { max-width:1160px; margin:0 auto; padding:0 24px; box-sizing:border-box; }
      .ss-serif { font-family:'Playfair Display',Georgia,serif; }
      .ss-btn-gold { display:inline-block; padding:13px 28px; border-radius:999px; background:#c8a054; color:#0f2b1f; font-size:14px; font-weight:700; text-decoration:none; }
      .ss-btn-outline { display:inline-block; padding:12px 26px; border-radius:999px; border:1.5px solid rgba(250,246,238,0.55); color:#faf6ee; font-size:14px; font-weight:600; text-decoration:none; }
      .ss-split { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:40px; align-items:center; }
      .ss-grid-3 { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:22px; }
      .ss-card { background:#ffffff; border:1px solid #e6dcc8; border-radius:18px; overflow:hidden; box-shadow:0 12px 30px rgba(15,56,40,0.06); }
      .ss-card-img { width:100%; height:220px; object-fit:cover; display:block; }
    `.trim(),
    html: `
      <div style="background:#0a261b;color:#e4d6b5;font-size:12px;padding:8px 0;">
        <div class="ss-wrap" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <span>No. 18, Jalan Kristal 7/70, Seksyen 7, Shah Alam, Selangor</span>
          <span>Buka Setiap Hari · 10:00 pagi – 10:30 malam</span>
        </div>
      </div>

      <header style="background:#ffffff;border-bottom:1px solid #e6dcc8;padding:16px 0;">
        <div class="ss-wrap" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
          <a href="#utama" class="ss-serif" style="font-size:24px;font-weight:700;color:#0f3828;text-decoration:none;letter-spacing:-0.01em;">Sajian Signature</a>
          <nav style="display:flex;align-items:center;gap:22px;flex-wrap:wrap;font-size:14px;font-weight:600;">
            <a href="#utama" style="color:#0f3828;text-decoration:none;">Utama</a>
            <a href="#menu" style="color:#3e4d45;text-decoration:none;">Menu</a>
            <a href="#tentang" style="color:#3e4d45;text-decoration:none;">Tentang Kami</a>
            <a href="#galeri" style="color:#3e4d45;text-decoration:none;">Galeri</a>
            <a href="#hubungi" style="padding:10px 20px;border-radius:999px;background:#0f3828;color:#faf6ee;text-decoration:none;font-size:13px;">Tempah WhatsApp</a>
          </nav>
        </div>
      </header>

      <section id="utama" style="background:linear-gradient(135deg,#0f3828 0%,#144a35 60%,#0b291d 100%);color:#faf6ee;padding:64px 0 72px;">
        <div class="ss-wrap ss-split">
          <div>
            <p style="font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#d6b267;margin:0 0 14px;">MASAKAN WARISAN MALAYSIA</p>
            <h1 class="ss-serif" style="font-size:clamp(2.3rem,4.6vw,3.55rem);line-height:1.08;font-weight:700;margin:0 0 14px;color:#fffdf7;">Rasa Asli Kampung, Sentuhan Moden</h1>
            <div data-gosme-animated-text="1"
              data-messages='["Hidangan segar dimasak setiap pagi untuk keluarga anda","Tempahan meja pantas melalui WhatsApp dalam 5 minit"]'
              data-animation-type="typewriter-highlight"
              data-highlight-enabled="true"
              data-highlight-words="segar, WhatsApp, 5 minit"
              data-highlight-color="#d6b267"
              data-typing-speed="70"
              data-erasing-speed="35"
              data-pause-duration="1500"
              data-loop="true"
              data-alignment="left"
              data-cursor="true"
              style="font-size:1.12rem;font-weight:700;color:#e7f2ec;margin:0 0 16px;text-align:left;"></div>
            <p style="font-size:15px;line-height:1.7;color:#d4e2da;margin:0 0 28px;max-width:510px;">Sajian istimewa resepi turun-temurun yang disediakan daripada bahan tempatan pilihan dalam suasana restoran yang hangat dan selesa.</p>
            <div style="display:flex;flex-wrap:wrap;gap:12px;">
              <a href="#menu" class="ss-btn-gold">Teroka Menu</a>
              <a href="#hubungi" class="ss-btn-outline">Tempah Meja</a>
            </div>
          </div>
          <div style="position:relative;">
            <img src="/templates/media/sajian-signature/hero-nasi-lemak.jpg" alt="Hidangan Nasi Lemak istimewa Sajian Signature" style="width:100%;height:420px;object-fit:cover;border-radius:24px;border:4px solid rgba(214,178,103,0.45);box-shadow:0 28px 60px rgba(0,0,0,0.38);display:block;" />
          </div>
        </div>
      </section>

      <section style="background:#ffffff;border-bottom:1px solid #e6dcc8;padding:28px 0;">
        <div class="ss-wrap ss-grid-3" style="text-align:center;">
          <div style="padding:10px 14px;">
            <p style="margin:0;font-size:15px;font-weight:800;color:#0f3828;">Bahan Segar Harian</p>
            <p style="margin:4px 0 0;font-size:13px;color:#5d6b63;">Stok mentah dipilih setiap pagi dari pembekal tempatan.</p>
          </div>
          <div style="padding:10px 14px;">
            <p style="margin:0;font-size:15px;font-weight:800;color:#0f3828;">Resipi Asli Warisan</p>
            <p style="margin:4px 0 0;font-size:13px;color:#5d6b63;">Rempah ratus digiling sendiri mengikut sukatan tradisi.</p>
          </div>
          <div style="padding:10px 14px;">
            <p style="margin:0;font-size:15px;font-weight:800;color:#0f3828;">Dimasak Penuh Kasih</p>
            <p style="margin:4px 0 0;font-size:13px;color:#5d6b63;">Dihidang panas bersama layanan mesra untuk seisi keluarga.</p>
          </div>
        </div>
      </section>

      <section id="menu" style="padding:68px 0;">
        <div class="ss-wrap">
          <div style="text-align:center;max-width:620px;margin:0 auto 38px;">
            <p style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#a07c36;margin:0 0 8px;">MENU PILIHAN</p>
            <h2 class="ss-serif" style="font-size:clamp(1.9rem,3.5vw,2.6rem);color:#0f3828;margin:0 0 10px;">Hidangan Kegemaran Pelanggan</h2>
            <p style="font-size:14px;color:#526058;margin:0;line-height:1.6;">Klik mana-mana gambar di bawah dan gunakan tab <strong>Media</strong> di panel kiri untuk menukar foto dengan mudah.</p>
          </div>
          <div class="ss-grid-3">
            <article class="ss-card">
              <img src="/templates/media/sajian-signature/menu-nasi-lemak.jpg" alt="Nasi Lemak Rendang Ayam" class="ss-card-img" />
              <div style="padding:20px;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;">
                  <h3 class="ss-serif" style="margin:0;font-size:19px;color:#0f3828;">Nasi Lemak Rendang</h3>
                  <strong style="color:#a07c36;font-size:16px;">RM18.90</strong>
                </div>
                <p style="margin:0;font-size:13px;color:#55625b;line-height:1.6;">Beras wangi santan pekat bersama rendang ayam berempah, sambal tumis dan telur rebus.</p>
              </div>
            </article>
            <article class="ss-card">
              <img src="/templates/media/sajian-signature/menu-nasi-campur.jpg" alt="Set Nasi Campur Kampung" class="ss-card-img" />
              <div style="padding:20px;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;">
                  <h3 class="ss-serif" style="margin:0;font-size:19px;color:#0f3828;">Set Nasi Campur</h3>
                  <strong style="color:#a07c36;font-size:16px;">RM16.50</strong>
                </div>
                <p style="margin:0;font-size:13px;color:#55625b;line-height:1.6;">Pilihan lauk pauk kampung panas setiap hari bersama ulam segar dan sambal belacan.</p>
              </div>
            </article>
            <article class="ss-card">
              <img src="/templates/media/sajian-signature/menu-burger-special.jpg" alt="Burger Artisan Daging Bakar" class="ss-card-img" />
              <div style="padding:20px;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;">
                  <h3 class="ss-serif" style="margin:0;font-size:19px;color:#0f3828;">Burger Signature</h3>
                  <strong style="color:#a07c36;font-size:16px;">RM22.00</strong>
                </div>
                <p style="margin:0;font-size:13px;color:#55625b;line-height:1.6;">Patty daging panggang arang bersama keju leleh, sos lada hitam dan kentang rangup.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="tentang" style="background:#f2ebe0;padding:68px 0;">
        <div class="ss-wrap ss-split">
          <img src="/templates/media/sajian-signature/about-chef-kitchen.jpg" alt="Cef menyediakan hidangan di dapur Sajian Signature" style="width:100%;height:380px;object-fit:cover;border-radius:22px;box-shadow:0 20px 44px rgba(15,56,40,0.12);display:block;" />
          <div>
            <p style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#a07c36;margin:0 0 8px;">KISAH KAMI</p>
            <h2 class="ss-serif" style="font-size:clamp(1.85rem,3.4vw,2.5rem);color:#0f3828;margin:0 0 14px;line-height:1.15;">Dimasak Dengan Teliti Sejak 2012</h2>
            <p style="font-size:15px;color:#3f4d45;line-height:1.75;margin:0 0 18px;">Bermula daripada dapur kecil keluarga di Shah Alam, kami kini mengalu-alukan lebih 300 tetamu setiap hari untuk menikmati masakan tempatan yang autentik dalam suasana santai.</p>
            <a href="#hubungi" style="display:inline-block;padding:12px 26px;border-radius:999px;background:#0f3828;color:#faf6ee;font-weight:700;font-size:14px;text-decoration:none;">Hubungi Untuk Katering</a>
          </div>
        </div>
      </section>

      <section id="galeri" style="padding:68px 0;">
        <div class="ss-wrap">
          <div style="text-align:center;margin-bottom:32px;">
            <p style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#a07c36;margin:0 0 8px;">SUASANA RESTORAN</p>
            <h2 class="ss-serif" style="font-size:clamp(1.8rem,3.2vw,2.4rem);color:#0f3828;margin:0;">Galeri Sajian &amp; Ruang Makan</h2>
          </div>
          <div class="ss-grid-3">
            <img src="/templates/media/sajian-signature/gallery-dining-indoor.jpg" alt="Ruang makan dalaman Sajian Signature" style="width:100%;height:240px;object-fit:cover;border-radius:18px;display:block;box-shadow:0 10px 26px rgba(0,0,0,0.08);" />
            <img src="/templates/media/sajian-signature/gallery-dining-outdoor.jpg" alt="Ruang makan santai luar" style="width:100%;height:240px;object-fit:cover;border-radius:18px;display:block;box-shadow:0 10px 26px rgba(0,0,0,0.08);" />
            <img src="/templates/media/sajian-signature/gallery-teh-tarik.jpg" alt="Teh tarik buih klasik" style="width:100%;height:240px;object-fit:cover;border-radius:18px;display:block;box-shadow:0 10px 26px rgba(0,0,0,0.08);" />
          </div>
        </div>
      </section>

      <footer id="hubungi" style="background:#0f3828;color:#d8e6de;padding:48px 0 36px;text-align:center;">
        <div class="ss-wrap">
          <p class="ss-serif" style="font-size:24px;font-weight:700;color:#faf6ee;margin:0 0 8px;">Sajian Signature</p>
          <p style="margin:0 0 18px;font-size:14px;">No. 18, Jalan Kristal 7/70, Seksyen 7, Shah Alam · Tel: +60 12-345 6789</p>
          <a href="#utama" class="ss-btn-gold">Tempah Meja Sekarang</a>
          <p style="margin:26px 0 0;font-size:12px;color:#9eb5a8;">© 2026 Sajian Signature. Hak cipta terpelihara.</p>
        </div>
      </footer>
    `.trim(),
  },

  // ===========================================================================
  // 2. KEDAI & RUNCIT — RETAIL AVENUE (Fresh Emerald + Crisp White + Amber)
  // ===========================================================================
  {
    key: "runcit",
    label: "Kedai & Runcit (Retail Avenue)",
    css: `
      body { margin:0; font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif; color:#18211d; background:#f6faf8; }
      .ra-wrap { max-width:1160px; margin:0 auto; padding:0 24px; box-sizing:border-box; }
      .ra-split { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:36px; align-items:center; }
      .ra-grid-4 { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:18px; }
      .ra-card { background:#fff; border:1px solid #dce8e1; border-radius:18px; overflow:hidden; box-shadow:0 10px 26px rgba(11,107,77,0.06); }
      .ra-card-img { width:100%; height:190px; object-fit:cover; display:block; }
    `.trim(),
    html: `
      <header style="background:#ffffff;border-bottom:1px solid #dce8e1;padding:16px 0;">
        <div class="ra-wrap" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;">
          <a href="#utama" style="font-size:21px;font-weight:800;color:#0b6b4d;text-decoration:none;letter-spacing:-0.02em;">Retail Avenue</a>
          <nav style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;font-size:14px;font-weight:600;">
            <a href="#produk" style="color:#33413a;text-decoration:none;">Produk</a>
            <a href="#promosi" style="color:#33413a;text-decoration:none;">Promosi</a>
            <a href="#ulasan" style="color:#33413a;text-decoration:none;">Ulasan</a>
            <a href="#hubungi" style="padding:10px 20px;border-radius:999px;background:#0b6b4d;color:#fff;text-decoration:none;font-size:13px;">Pesan via WhatsApp</a>
          </nav>
        </div>
      </header>

      <section id="utama" style="background:linear-gradient(125deg,#e9f7f1 0%,#f8fcfa 55%,#fef7e8 100%);padding:60px 0;">
        <div class="ra-wrap ra-split">
          <div>
            <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:#0b6b4d;color:#fff;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:14px;">PENGHANTARAN HARI SAMA</span>
            <h1 style="font-size:clamp(2.2rem,4.5vw,3.3rem);line-height:1.08;font-weight:800;color:#052017;margin:0 0 14px;letter-spacing:-0.03em;">Keperluan Dapur Segar Terus Ke Rumah</h1>
            <div data-gosme-animated-text="1"
              data-messages='["Barangan runcit segar pada harga borong setiap hari","Pesan mudah melalui WhatsApp — hantar dalam 2 jam"]'
              data-animation-type="typewriter-highlight"
              data-highlight-enabled="true"
              data-highlight-words="segar, borong, WhatsApp"
              data-highlight-color="#0b6b4d"
              data-typing-speed="65"
              data-erasing-speed="30"
              data-pause-duration="1500"
              data-loop="true"
              data-alignment="left"
              data-cursor="true"
              style="font-size:1.08rem;font-weight:700;color:#143629;margin:0 0 16px;text-align:left;"></div>
            <p style="font-size:15px;line-height:1.68;color:#41544b;margin:0 0 26px;max-width:500px;">Stok beras, minyak masak, telur segar dan barangan rumah pilihan dengan jaminan kualiti serta harga mesra keluarga.</p>
            <a href="#produk" style="display:inline-block;padding:13px 28px;border-radius:999px;background:#052017;color:#fff;font-weight:700;font-size:14px;text-decoration:none;">Lihat Katalog Produk</a>
          </div>
          <img src="/templates/media/retail-avenue/hero-grocery-basket.jpg" alt="Bakul barangan dapur segar Retail Avenue" style="width:100%;height:400px;object-fit:cover;border-radius:24px;box-shadow:0 24px 52px rgba(11,107,77,0.16);display:block;" />
        </div>
      </section>

      <section id="produk" style="padding:64px 0;">
        <div class="ra-wrap">
          <div style="text-align:center;margin-bottom:34px;">
            <p style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#0b6b4d;margin:0 0 8px;">PRODUK TERLARIS</p>
            <h2 style="font-size:clamp(1.85rem,3.4vw,2.4rem);font-weight:800;color:#052017;margin:0;">Pilihan Utama Keluarga Malaysia</h2>
          </div>
          <div class="ra-grid-4">
            <article class="ra-card">
              <img src="/templates/media/retail-avenue/product-rice-bag.jpg" alt="Beras Super Spesial 10kg" class="ra-card-img" />
              <div style="padding:16px;">
                <h3 style="margin:0 0 4px;font-size:16px;font-weight:700;color:#052017;">Beras Super 10kg</h3>
                <p style="margin:0 0 10px;font-size:12px;color:#5a6b63;">Butiran lembut &amp; wangi harian.</p>
                <strong style="font-size:17px;color:#0b6b4d;">RM38.90</strong>
              </div>
            </article>
            <article class="ra-card">
              <img src="/templates/media/retail-avenue/product-cooking-oil.jpg" alt="Minyak Masak Botol 5kg" class="ra-card-img" />
              <div style="padding:16px;">
                <h3 style="margin:0 0 4px;font-size:16px;font-weight:700;color:#052017;">Minyak Masak 5kg</h3>
                <p style="margin:0 0 10px;font-size:12px;color:#5a6b63;">Tulen, jernih &amp; jimat sebulan.</p>
                <strong style="font-size:17px;color:#0b6b4d;">RM29.50</strong>
              </div>
            </article>
            <article class="ra-card">
              <img src="/templates/media/retail-avenue/product-fresh-eggs.jpg" alt="Telur Segar Gred A 30 biji" class="ra-card-img" />
              <div style="padding:16px;">
                <h3 style="margin:0 0 4px;font-size:16px;font-weight:700;color:#052017;">Telur Segar (30 Biji)</h3>
                <p style="margin:0 0 10px;font-size:12px;color:#5a6b63;">Terus dari ladang setiap pagi.</p>
                <strong style="font-size:17px;color:#0b6b4d;">RM14.50</strong>
              </div>
            </article>
            <article class="ra-card">
              <img src="/templates/media/retail-avenue/product-detergent.jpg" alt="Cecair Pencuci Pakaian 4L" class="ra-card-img" />
              <div style="padding:16px;">
                <h3 style="margin:0 0 4px;font-size:16px;font-weight:700;color:#052017;">Pencuci Pakaian 4L</h3>
                <p style="margin:0 0 10px;font-size:12px;color:#5a6b63;">Haruman segar tahan lama.</p>
                <strong style="font-size:17px;color:#0b6b4d;">RM21.90</strong>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="promosi" style="background:#0b6b4d;color:#fff;padding:56px 0;">
        <div class="ra-wrap ra-split">
          <div>
            <p style="font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fde68a;margin:0 0 8px;">PROMOSI MINGGUAN</p>
            <h2 style="font-size:clamp(1.8rem,3.3vw,2.5rem);font-weight:800;margin:0 0 12px;line-height:1.15;">Penghantaran Percuma Belian RM80 Ke Atas</h2>
            <p style="font-size:15px;color:#d6f1e6;line-height:1.68;margin:0 0 22px;">Tempah sebelum jam 4:00 petang untuk penghantaran hari yang sama di seluruh Lembah Klang.</p>
            <a href="#hubungi" style="display:inline-block;padding:12px 26px;border-radius:999px;background:#fbbf24;color:#052017;font-weight:800;font-size:14px;text-decoration:none;">Tuntut Tawaran</a>
          </div>
          <img src="/templates/media/retail-avenue/promo-grocery-cart.jpg" alt="Troli promosi barangan runcit" style="width:100%;height:300px;object-fit:cover;border-radius:20px;box-shadow:0 20px 44px rgba(0,0,0,0.25);display:block;" />
        </div>
      </section>

      <section id="ulasan" style="padding:64px 0;">
        <div class="ra-wrap ra-split">
          <img src="/templates/media/retail-avenue/about-store-aisle.jpg" alt="Lorong bersih dan tersusun Retail Avenue" style="width:100%;height:320px;object-fit:cover;border-radius:20px;display:block;box-shadow:0 16px 36px rgba(11,107,77,0.12);" />
          <div style="background:#fff;border:1px solid #dce8e1;border-radius:20px;padding:30px;">
            <p style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#0b6b4d;margin:0 0 10px;">ULASAN PELANGGAN</p>
            <p style="font-size:17px;line-height:1.65;color:#18211d;font-weight:500;margin:0 0 20px;">“Sangat mudah membeli barang dapur sekarang. Sayur dan telur sampai dalam keadaan segar, harga pun lebih jimat daripada pasar raya besar.”</p>
            <div style="display:flex;align-items:center;gap:12px;">
              <img src="/templates/media/retail-avenue/avatar-customer-aishah.jpg" alt="Puan Aishah" style="width:48px;height:48px;border-radius:999px;object-fit:cover;display:block;" />
              <div>
                <strong style="display:block;font-size:14px;color:#052017;">Puan Aishah</strong>
                <span style="font-size:12px;color:#5a6b63;">Pelanggan Tetap · Kajang</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer id="hubungi" style="background:#052017;color:#cde3da;padding:36px 0;text-align:center;font-size:13px;">
        <div class="ra-wrap">
          <strong style="color:#fff;font-size:16px;">Retail Avenue · Pasar Mini Harmoni</strong>
          <p style="margin:6px 0 0;">Buka 8:00 pagi – 10:00 malam · WhatsApp: +60 12-345 6789</p>
        </div>
      </footer>
    `.trim(),
  },

  // ===========================================================================
  // 3. FESYEN & KECANTIKAN — MAISON ÉLÉGANCE (Ivory + Espresso + Champagne Gold)
  // ===========================================================================
  {
    key: "fesyen",
    label: "Fesyen & Kecantikan (Maison Élégance)",
    css: `
      body { margin:0; font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif; color:#1f1a17; background:#faf7f3; }
      .me-wrap { max-width:1160px; margin:0 auto; padding:0 24px; box-sizing:border-box; }
      .me-serif { font-family:'Playfair Display',Georgia,serif; }
      .me-split { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:40px; align-items:center; }
      .me-grid-4 { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:20px; }
      .me-card { background:#fff; border:1px solid #e9e1d5; border-radius:16px; overflow:hidden; }
      .me-card-img { width:100%; height:260px; object-fit:cover; object-position:top; display:block; }
    `.trim(),
    html: `
      <header style="background:#faf7f3;border-bottom:1px solid #e9e1d5;padding:18px 0;">
        <div class="me-wrap" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
          <a href="#utama" class="me-serif" style="font-size:25px;font-weight:700;color:#1c1917;text-decoration:none;letter-spacing:0.02em;">Maison Élégance</a>
          <nav style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;font-size:13px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;">
            <a href="#koleksi" style="color:#44403c;text-decoration:none;">Koleksi</a>
            <a href="#butik" style="color:#44403c;text-decoration:none;">Butik</a>
            <a href="#ulasan" style="color:#44403c;text-decoration:none;">Testimoni</a>
            <a href="#hubungi" style="padding:10px 22px;border-radius:999px;background:#1c1917;color:#faf7f3;text-decoration:none;">Tempah Sekarang</a>
          </nav>
        </div>
      </header>

      <section id="utama" style="padding:60px 0 70px;background:linear-gradient(135deg,#f5efe6 0%,#faf7f3 60%,#efe5d8 100%);">
        <div class="me-wrap me-split">
          <div>
            <p style="font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#9b7a3f;margin:0 0 14px;">KOLEKSI MUSLIMAH EKSKLUSIF</p>
            <h1 class="me-serif" style="font-size:clamp(2.4rem,4.8vw,3.7rem);line-height:1.06;font-weight:700;color:#1c1917;margin:0 0 16px;">Keanggunan Abadi Dalam Setiap Gaya</h1>
            <div data-gosme-animated-text="1"
              data-messages='["Potongan eksklusif fabrik satin premium untuk wanita moden","Penghantaran percuma seluruh Malaysia untuk belian pertama"]'
              data-animation-type="typewriter-highlight"
              data-highlight-enabled="true"
              data-highlight-words="eksklusif, premium, percuma"
              data-highlight-color="#9b7a3f"
              data-typing-speed="70"
              data-erasing-speed="35"
              data-pause-duration="1500"
              data-loop="true"
              data-alignment="left"
              data-cursor="true"
              style="font-size:1.06rem;font-weight:600;color:#3d332a;margin:0 0 18px;text-align:left;"></div>
            <p style="font-size:15px;line-height:1.72;color:#57534e;margin:0 0 28px;max-width:480px;">Direka khas dengan fabrik ringan, selesa dipakai sepanjang hari dan jahitan kemas bertaraf butik mewah.</p>
            <a href="#koleksi" style="display:inline-block;padding:13px 30px;border-radius:999px;background:#1c1917;color:#faf7f3;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;">Teroka Koleksi</a>
          </div>
          <img src="/templates/media/maison-elegance/hero-modest-fashion.jpg" alt="Koleksi fesyen Muslimah Maison Élégance" style="width:100%;height:450px;object-fit:cover;object-position:top;border-radius:24px;box-shadow:0 28px 60px rgba(28,25,23,0.16);display:block;" />
        </div>
      </section>

      <section id="koleksi" style="padding:68px 0;">
        <div class="me-wrap">
          <div style="text-align:center;margin-bottom:38px;">
            <p style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9b7a3f;margin:0 0 8px;">PILIHAN TERBAIK</p>
            <h2 class="me-serif" style="font-size:clamp(1.9rem,3.4vw,2.6rem);color:#1c1917;margin:0;">Koleksi Musim Baharu</h2>
          </div>
          <div class="me-grid-4">
            <article class="me-card">
              <img src="/templates/media/maison-elegance/product-blouse-elegan.jpg" alt="Blouse Elegan Satin" class="me-card-img" />
              <div style="padding:18px;text-align:center;">
                <h3 class="me-serif" style="margin:0 0 6px;font-size:18px;color:#1c1917;">Blouse Satin Aurelia</h3>
                <strong style="color:#9b7a3f;font-size:15px;">RM189.00</strong>
              </div>
            </article>
            <article class="me-card">
              <img src="/templates/media/maison-elegance/product-tudung-satin.jpg" alt="Tudung Satin Lembut" class="me-card-img" />
              <div style="padding:18px;text-align:center;">
                <h3 class="me-serif" style="margin:0 0 6px;font-size:18px;color:#1c1917;">Shawl Silk Satin</h3>
                <strong style="color:#9b7a3f;font-size:15px;">RM79.00</strong>
              </div>
            </article>
            <article class="me-card">
              <img src="/templates/media/maison-elegance/product-beg-klasik.jpg" alt="Beg Tangan Klasik" class="me-card-img" />
              <div style="padding:18px;text-align:center;">
                <h3 class="me-serif" style="margin:0 0 6px;font-size:18px;color:#1c1917;">Beg Tangan Klasik</h3>
                <strong style="color:#9b7a3f;font-size:15px;">RM249.00</strong>
              </div>
            </article>
            <article class="me-card">
              <img src="/templates/media/maison-elegance/product-kasut-moden.jpg" alt="Kasut Moden Tumit Rendah" class="me-card-img" />
              <div style="padding:18px;text-align:center;">
                <h3 class="me-serif" style="margin:0 0 6px;font-size:18px;color:#1c1917;">Kasut Tumit Élan</h3>
                <strong style="color:#9b7a3f;font-size:15px;">RM159.00</strong>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="butik" style="background:#f2ebe0;padding:68px 0;">
        <div class="me-wrap me-split">
          <img src="/templates/media/maison-elegance/about-boutique-interior.jpg" alt="Suasana dalaman butik Maison Élégance" style="width:100%;height:360px;object-fit:cover;border-radius:20px;box-shadow:0 20px 44px rgba(28,25,23,0.12);display:block;" />
          <div>
            <p style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9b7a3f;margin:0 0 8px;">PENGALAMAN BUTIK</p>
            <h2 class="me-serif" style="font-size:clamp(1.85rem,3.3vw,2.5rem);color:#1c1917;margin:0 0 14px;">Kunjungi Butik Kami Di Bangsar</h2>
            <p style="font-size:15px;color:#4f463d;line-height:1.75;margin:0 0 24px;">Nikmati sesi penataan gaya peribadi bersama penasihat fesyen kami dalam ruang butik yang tenang dan eksklusif.</p>
            <img src="/templates/media/maison-elegance/promo-shopping-bag.jpg" alt="Pembungkusan eksklusif Maison Élégance" style="width:100%;height:170px;object-fit:cover;border-radius:16px;display:block;" />
          </div>
        </div>
      </section>

      <section id="ulasan" style="padding:60px 0;text-align:center;">
        <div class="me-wrap" style="max-width:680px;">
          <img src="/templates/media/maison-elegance/avatar-customer-nadia.jpg" alt="Puan Nadia" style="width:68px;height:68px;border-radius:999px;object-fit:cover;margin:0 auto 16px;display:block;border:3px solid #d6c3a5;" />
          <p class="me-serif" style="font-size:21px;line-height:1.55;color:#1c1917;margin:0 0 12px;">“Kain sangat sejuk dan terletak cantik. Pembungkusan pun eksklusif macam butik antarabangsa — memang repeat order!”</p>
          <p style="margin:0;font-size:13px;font-weight:700;color:#9b7a3f;">— Nadia Rahman, Kuala Lumpur</p>
        </div>
      </section>

      <footer id="hubungi" style="background:#1c1917;color:#e7e0d6;padding:40px 0;text-align:center;font-size:13px;">
        <div class="me-wrap">
          <p class="me-serif" style="font-size:22px;font-weight:700;color:#fff;margin:0 0 6px;">Maison Élégance</p>
          <p style="margin:0;">Bangsar Village · Buka 10:00 pagi – 9:00 malam · © 2026 Hak cipta terpelihara.</p>
        </div>
      </footer>
    `.trim(),
  },

  // ===========================================================================
  // 4. SERVIS PROFESIONAL — PRESTIGE ADVISORY (Deep Navy + Slate + Teal)
  // ===========================================================================
  {
    key: "servis",
    label: "Servis Profesional (Prestige Advisory)",
    css: `
      body { margin:0; font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif; color:#0f172a; background:#f8fafc; }
      .pa-wrap { max-width:1160px; margin:0 auto; padding:0 24px; box-sizing:border-box; }
      .pa-split { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:40px; align-items:center; }
      .pa-grid-3 { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:22px; }
      .pa-card { background:#fff; border:1px solid #e2e8f0; border-radius:18px; overflow:hidden; box-shadow:0 12px 28px rgba(15,23,42,0.06); }
      .pa-card-img { width:100%; height:200px; object-fit:cover; display:block; }
    `.trim(),
    html: `
      <header style="background:#0b192c;border-bottom:1px solid rgba(255,255,255,0.1);padding:16px 0;">
        <div class="pa-wrap" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;">
          <a href="#utama" style="font-size:19px;font-weight:800;color:#ffffff;text-decoration:none;letter-spacing:0.04em;">PRESTIGE ADVISORY</a>
          <nav style="display:flex;align-items:center;gap:22px;flex-wrap:wrap;font-size:14px;font-weight:600;">
            <a href="#servis" style="color:#cbd5e1;text-decoration:none;">Perkhidmatan</a>
            <a href="#firma" style="color:#cbd5e1;text-decoration:none;">Tentang Firma</a>
            <a href="#klien" style="color:#cbd5e1;text-decoration:none;">Testimoni</a>
            <a href="#hubungi" style="padding:10px 20px;border-radius:10px;background:#2dd4bf;color:#042f2e;font-weight:700;text-decoration:none;font-size:13px;">Tempah Konsultasi</a>
          </nav>
        </div>
      </header>

      <section id="utama" style="background:linear-gradient(135deg,#0b192c 0%,#122b49 65%,#0a1626 100%);color:#ffffff;padding:64px 0 72px;">
        <div class="pa-wrap pa-split">
          <div>
            <p style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#5eead4;margin:0 0 14px;">FIRMA PERUNDINGAN &amp; AKAUN MALAYSIA</p>
            <h1 style="font-size:clamp(2.2rem,4.5vw,3.35rem);line-height:1.1;font-weight:800;margin:0 0 14px;letter-spacing:-0.025em;">Strategi Tepat Untuk Pertumbuhan Mampan</h1>
            <div data-gosme-animated-text="1"
              data-messages='["Khidmat akaun, cukai & strategi bisnes bertaraf korporat","Sesi konsultasi awal percuma untuk pemilik PKS"]'
              data-animation-type="typewriter-highlight"
              data-highlight-enabled="true"
              data-highlight-words="korporat, percuma, PKS"
              data-highlight-color="#2dd4bf"
              data-typing-speed="65"
              data-erasing-speed="30"
              data-pause-duration="1500"
              data-loop="true"
              data-alignment="left"
              data-cursor="true"
              style="font-size:1.08rem;font-weight:700;color:#e2e8f0;margin:0 0 16px;text-align:left;"></div>
            <p style="font-size:15px;line-height:1.7;color:#cbd5e1;margin:0 0 28px;max-width:510px;">Kami membantu usahawan dan syarikat Sdn. Bhd. mengurus pematuhan cukai, laporan kewangan dan pelan penskalaan perniagaan dengan telus.</p>
            <a href="#hubungi" style="display:inline-block;padding:13px 28px;border-radius:10px;background:#2dd4bf;color:#042f2e;font-weight:800;font-size:14px;text-decoration:none;">Jadualkan Sesi Strategi</a>
          </div>
          <img src="/templates/media/prestige-advisory/hero-consultant-portrait.jpg" alt="Perunding kanan Prestige Advisory" style="width:100%;height:420px;object-fit:cover;object-position:top;border-radius:22px;border:3px solid rgba(45,212,191,0.35);box-shadow:0 28px 60px rgba(0,0,0,0.42);display:block;" />
        </div>
      </section>

      <section id="servis" style="padding:68px 0;">
        <div class="pa-wrap">
          <div style="text-align:center;margin-bottom:36px;">
            <p style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#0f766e;margin:0 0 8px;">KEPAKARAN KAMI</p>
            <h2 style="font-size:clamp(1.9rem,3.4vw,2.5rem);font-weight:800;color:#0f172a;margin:0;">Penyelesaian Korporat Menyeluruh</h2>
          </div>
          <div class="pa-grid-3">
            <article class="pa-card">
              <img src="/templates/media/apex-consulting/item-1.jpg" alt="Pengurusan Akaun Bulanan" class="pa-card-img" />
              <div style="padding:22px;">
                <h3 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0f172a;">Pengurusan Akaun</h3>
                <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">Penyata untung rugi bulanan tepat masa dan selaras piawaian perakaunan Malaysia.</p>
              </div>
            </article>
            <article class="pa-card">
              <img src="/templates/media/apex-consulting/item-2.jpg" alt="Perancangan Cukai Korporat" class="pa-card-img" />
              <div style="padding:22px;">
                <h3 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0f172a;">Perancangan Cukai</h3>
                <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">Optimumkan struktur cukai syarikat secara sah serta elak penalti kelewatan.</p>
              </div>
            </article>
            <article class="pa-card">
              <img src="/templates/media/prestige-advisory/cta-consultation-desk.jpg" alt="Konsultasi Pertumbuhan Syarikat" class="pa-card-img" />
              <div style="padding:22px;">
                <h3 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0f172a;">Nasihat Strategik</h3>
                <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">Pelan aliran tunai, penstrukturan semula kos dan pengembangan pasaran baharu.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="firma" style="background:#ffffff;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:64px 0;">
        <div class="pa-wrap pa-split">
          <img src="/templates/media/prestige-advisory/about-office-wall.jpg" alt="Pejabat korporat Prestige Advisory" style="width:100%;height:340px;object-fit:cover;border-radius:20px;box-shadow:0 18px 40px rgba(15,23,42,0.1);display:block;" />
          <div>
            <p style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#0f766e;margin:0 0 8px;">REKOD PENCAPAIAN</p>
            <h2 style="font-size:clamp(1.8rem,3.3vw,2.4rem);font-weight:800;color:#0f172a;margin:0 0 14px;">Dipercayai Lebih 180 Syarikat Malaysia</h2>
            <p style="font-size:15px;color:#475569;line-height:1.72;margin:0 0 22px;">Pasukan perunding berdaftar kami berpengalaman melebihi 15 tahun membantu syarikat tempatan mengukuhkan tadbir urus dan keuntungan.</p>
            <div style="display:flex;gap:28px;flex-wrap:wrap;">
              <div><strong style="display:block;font-size:28px;color:#0b192c;">180+</strong><span style="font-size:12px;color:#64748b;">Klien Aktif</span></div>
              <div><strong style="display:block;font-size:28px;color:#0b192c;">15 Thn</strong><span style="font-size:12px;color:#64748b;">Pengalaman</span></div>
              <div><strong style="display:block;font-size:28px;color:#0b192c;">98%</strong><span style="font-size:12px;color:#64748b;">Kadar Kepuasan</span></div>
            </div>
          </div>
        </div>
      </section>

      <section id="klien" style="padding:60px 0;">
        <div class="pa-wrap" style="max-width:760px;">
          <div style="background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:32px;display:flex;align-items:center;gap:22px;flex-wrap:wrap;box-shadow:0 12px 30px rgba(15,23,42,0.05);">
            <img src="/templates/media/prestige-advisory/avatar-client-rahman.jpg" alt="Encik Rahman" style="width:72px;height:72px;border-radius:999px;object-fit:cover;display:block;" />
            <div style="flex:1;min-width:220px;">
              <p style="font-size:16px;line-height:1.65;color:#0f172a;margin:0 0 10px;">“Laporan bulanan yang sangat jelas memudahkan kami membuat keputusan pelaburan dan mengurus aliran tunai dengan lebih yakin.”</p>
              <strong style="font-size:13px;color:#0f766e;">— Encik Rahman, Pengarah Urusan</strong>
            </div>
          </div>
        </div>
      </section>

      <footer id="hubungi" style="background:#0b192c;color:#cbd5e1;padding:40px 0;text-align:center;font-size:13px;">
        <div class="pa-wrap">
          <strong style="color:#fff;font-size:17px;letter-spacing:0.04em;">PRESTIGE ADVISORY</strong>
          <p style="margin:6px 0 0;">Menara Prestige, Kuala Lumpur · © 2026 Hak cipta terpelihara.</p>
        </div>
      </footer>
    `.trim(),
  },
];
