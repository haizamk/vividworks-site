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
  shortLabel: string;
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
    shortLabel: "Restoran · Sajian Signature",
    css: `
      *, *::before, *::after { box-sizing: border-box; }
      body { margin: 0; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; color: #1b2620; background: #faf6ee; line-height: 1.5; }
      img { max-width: 100%; display: block; }
      .ss-wrap { max-width: 1140px; margin: 0 auto; padding: 0 24px; }
      .ss-serif { font-family: 'Playfair Display', Georgia, serif; }
      .ss-topbar { background: #0a261b; color: #e8d8b5; font-size: 12px; padding: 9px 0; }
      .ss-topbar-inner { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
      .ss-header { background: #ffffff; border-bottom: 1px solid #e6dcc8; padding: 15px 0; }
      .ss-header-inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
      .ss-logo { font-family: 'Playfair Display', Georgia, serif; font-size: 24px; font-weight: 700; color: #0f3828; text-decoration: none; letter-spacing: -0.01em; }
      .ss-nav { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; }
      .ss-nav-link { font-size: 14px; font-weight: 600; color: #2f3e36; text-decoration: none; }
      .ss-nav-cta { display: inline-flex; align-items: center; padding: 10px 20px; border-radius: 999px; background: #0f3828; color: #faf6ee; font-size: 13px; font-weight: 700; text-decoration: none; }
      .ss-hero { background: linear-gradient(135deg, #0f3828 0%, #154e37 58%, #0a261b 100%); color: #faf6ee; padding: 58px 0 64px; }
      .ss-hero-grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: 40px; align-items: center; }
      .ss-kicker { font-size: 11px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #d6b267; margin: 0 0 12px; }
      .ss-hero-title { font-family: 'Playfair Display', Georgia, serif; font-size: clamp(2.15rem, 4.4vw, 3.45rem); line-height: 1.08; font-weight: 700; margin: 0 0 14px; color: #fffdf7; }
      .ss-hero-anim { font-size: 1.08rem; font-weight: 700; color: #e8f5ee; margin: 0 0 16px; text-align: left; }
      .ss-hero-desc { font-size: 15px; line-height: 1.7; color: #d6e4dc; margin: 0 0 26px; max-width: 500px; }
      .ss-cta-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
      .ss-btn-gold { display: inline-block; padding: 13px 28px; border-radius: 999px; background: #c8a054; color: #0f2b1f; font-size: 14px; font-weight: 700; text-decoration: none; }
      .ss-btn-outline { display: inline-block; padding: 12px 26px; border-radius: 999px; border: 1.5px solid rgba(250,246,238,0.6); color: #faf6ee; font-size: 14px; font-weight: 600; text-decoration: none; }
      .ss-hero-media { overflow: hidden; border-radius: 22px; border: 3px solid rgba(214,178,103,0.5); box-shadow: 0 24px 52px rgba(0,0,0,0.38); background: #143e2d; }
      .ss-hero-img { width: 100%; height: 390px; object-fit: cover; object-position: 84% center; display: block; }
      .ss-highlights { background: #ffffff; border-bottom: 1px solid #e6dcc8; padding: 28px 0; }
      .ss-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; }
      .ss-hl-box { text-align: center; padding: 8px 12px; }
      .ss-hl-title { margin: 0; font-size: 15px; font-weight: 800; color: #0f3828; }
      .ss-hl-text { margin: 4px 0 0; font-size: 13px; color: #526058; }
      .ss-section { padding: 64px 0; }
      .ss-section-cream { background: #f1e9dc; padding: 64px 0; border-top: 1px solid #e6dcc8; border-bottom: 1px solid #e6dcc8; }
      .ss-sec-head { text-align: center; max-width: 620px; margin: 0 auto 36px; }
      .ss-sec-kicker { font-size: 11px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #9c762e; margin: 0 0 8px; }
      .ss-sec-title { font-family: 'Playfair Display', Georgia, serif; font-size: clamp(1.85rem, 3.2vw, 2.5rem); color: #0f3828; margin: 0 0 10px; line-height: 1.15; }
      .ss-sec-sub { font-size: 14px; color: #4c5a52; margin: 0; line-height: 1.6; }
      .ss-card { background: #ffffff; border: 1px solid #e6dcc8; border-radius: 18px; overflow: hidden; box-shadow: 0 10px 26px rgba(15,56,40,0.06); }
      .ss-card-img { width: 100%; height: 215px; object-fit: cover; display: block; }
      .ss-card-body { padding: 20px; }
      .ss-card-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 8px; }
      .ss-card-title { font-family: 'Playfair Display', Georgia, serif; margin: 0; font-size: 19px; color: #0f3828; }
      .ss-price { color: #9c762e; font-size: 16px; font-weight: 800; }
      .ss-card-text { margin: 0; font-size: 13px; color: #526058; line-height: 1.6; }
      .ss-about-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 38px; align-items: center; }
      .ss-about-media { overflow: hidden; border-radius: 20px; box-shadow: 0 18px 40px rgba(15,56,40,0.14); background: #0f3828; }
      .ss-about-img { width: 100%; height: 340px; object-fit: cover; object-position: center 20%; display: block; }
      .ss-about-panel { background: #ffffff; border: 1px solid #e6dcc8; border-radius: 20px; padding: 32px; }
      .ss-btn-dark { display: inline-block; padding: 12px 26px; border-radius: 999px; background: #0f3828; color: #faf6ee; font-weight: 700; font-size: 14px; text-decoration: none; }
      .ss-gallery-img { width: 100%; height: 230px; object-fit: cover; border-radius: 18px; display: block; box-shadow: 0 10px 24px rgba(15,56,40,0.08); }
      .ss-footer { background: #0f3828; color: #d8e6de; padding: 48px 0 36px; text-align: center; }
      .ss-footer-logo { font-family: 'Playfair Display', Georgia, serif; font-size: 24px; font-weight: 700; color: #faf6ee; margin: 0 0 8px; }
      .ss-footer-meta { margin: 0 0 18px; font-size: 14px; color: #d8e6de; }
      .ss-footer-copy { margin: 24px 0 0; font-size: 12px; color: #a7beb1; }
      @media (max-width: 767px) {
        .ss-hero-grid, .ss-about-grid, .ss-grid-3 { grid-template-columns: 1fr; }
        .ss-hero-img { height: 270px; }
        .ss-about-img { height: 250px; }
      }
    `.trim(),
    html: `
      <div class="ss-topbar">
        <div class="ss-wrap ss-topbar-inner">
          <span>No. 18, Jalan Kristal 7/70, Seksyen 7, Shah Alam, Selangor</span>
          <span>Buka Setiap Hari · 10:00 pagi – 10:30 malam</span>
        </div>
      </div>

      <header class="ss-header">
        <div class="ss-wrap ss-header-inner">
          <a href="#utama" class="ss-logo">Sajian Signature</a>
          <nav class="ss-nav">
            <a href="#utama" class="ss-nav-link">Utama</a>
            <a href="#menu" class="ss-nav-link">Menu</a>
            <a href="#tentang" class="ss-nav-link">Tentang Kami</a>
            <a href="#galeri" class="ss-nav-link">Galeri</a>
            <a href="#hubungi" class="ss-nav-cta">Tempah WhatsApp</a>
          </nav>
        </div>
      </header>

      <section id="utama" class="ss-hero">
        <div class="ss-wrap ss-hero-grid">
          <div>
            <p class="ss-kicker">MASAKAN WARISAN MALAYSIA</p>
            <h1 class="ss-hero-title">Rasa Asli Kampung, Sentuhan Moden</h1>
            <div class="ss-hero-anim"
              data-gosme-animated-text="1"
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
              data-cursor="true"></div>
            <p class="ss-hero-desc">Sajian istimewa resipi turun-temurun yang disediakan daripada bahan tempatan pilihan dalam suasana restoran yang hangat dan selesa.</p>
            <div class="ss-cta-row">
              <a href="#menu" class="ss-btn-gold">Teroka Menu</a>
              <a href="#hubungi" class="ss-btn-outline">Tempah Meja</a>
            </div>
          </div>
          <div class="ss-hero-media">
            <img src="/templates/media/sajian-signature/hero-nasi-lemak.jpg" alt="Hidangan Nasi Lemak istimewa Sajian Signature" class="ss-hero-img" />
          </div>
        </div>
      </section>

      <section class="ss-highlights">
        <div class="ss-wrap ss-grid-3">
          <div class="ss-hl-box">
            <p class="ss-hl-title">Bahan Segar Harian</p>
            <p class="ss-hl-text">Stok mentah dipilih setiap pagi daripada pembekal tempatan.</p>
          </div>
          <div class="ss-hl-box">
            <p class="ss-hl-title">Resipi Asli Warisan</p>
            <p class="ss-hl-text">Rempah ratus digiling sendiri mengikut sukatan tradisi.</p>
          </div>
          <div class="ss-hl-box">
            <p class="ss-hl-title">Dimasak Penuh Kasih</p>
            <p class="ss-hl-text">Dihidang panas bersama layanan mesra untuk seisi keluarga.</p>
          </div>
        </div>
      </section>

      <section id="menu" class="ss-section">
        <div class="ss-wrap">
          <div class="ss-sec-head">
            <p class="ss-sec-kicker">MENU PILIHAN</p>
            <h2 class="ss-sec-title">Hidangan Kegemaran Pelanggan</h2>
            <p class="ss-sec-sub">Klik mana-mana gambar di bawah dan pilih foto di tab <strong>Media</strong> untuk menukar imej secara terus.</p>
          </div>
          <div class="ss-grid-3">
            <article class="ss-card">
              <img src="/templates/media/sajian-signature/menu-nasi-lemak.jpg" alt="Nasi Lemak Rendang Ayam" class="ss-card-img" />
              <div class="ss-card-body">
                <div class="ss-card-top">
                  <h3 class="ss-card-title">Nasi Lemak Rendang</h3>
                  <strong class="ss-price">RM18.90</strong>
                </div>
                <p class="ss-card-text">Beras wangi santan pekat bersama rendang ayam berempah, sambal tumis dan telur rebus.</p>
              </div>
            </article>
            <article class="ss-card">
              <img src="/templates/media/sajian-signature/menu-nasi-campur.jpg" alt="Set Nasi Campur Kampung" class="ss-card-img" />
              <div class="ss-card-body">
                <div class="ss-card-top">
                  <h3 class="ss-card-title">Set Nasi Campur</h3>
                  <strong class="ss-price">RM16.50</strong>
                </div>
                <p class="ss-card-text">Pilihan lauk pauk kampung panas setiap hari bersama ulam segar dan sambal belacan.</p>
              </div>
            </article>
            <article class="ss-card">
              <img src="/templates/media/sajian-signature/menu-burger-special.jpg" alt="Burger Artisan Daging Bakar" class="ss-card-img" />
              <div class="ss-card-body">
                <div class="ss-card-top">
                  <h3 class="ss-card-title">Burger Signature</h3>
                  <strong class="ss-price">RM22.00</strong>
                </div>
                <p class="ss-card-text">Patty daging panggang arang bersama keju leleh, sos lada hitam dan kentang rangup.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="tentang" class="ss-section-cream">
        <div class="ss-wrap ss-about-grid">
          <div class="ss-about-media">
            <img src="/templates/media/sajian-signature/about-chef-kitchen.jpg" alt="Cef menyediakan hidangan di dapur Sajian Signature" class="ss-about-img" />
          </div>
          <div class="ss-about-panel">
            <p class="ss-sec-kicker">KISAH KAMI</p>
            <h2 class="ss-sec-title">Dimasak Dengan Teliti Sejak 2012</h2>
            <p class="ss-sec-sub" style="margin-bottom:22px;">Bermula daripada dapur kecil keluarga di Shah Alam, kami kini mengalu-alukan lebih 300 tetamu setiap hari untuk menikmati masakan tempatan yang autentik dalam suasana santai.</p>
            <a href="#hubungi" class="ss-btn-dark">Hubungi Untuk Katering</a>
          </div>
        </div>
      </section>

      <section id="galeri" class="ss-section">
        <div class="ss-wrap">
          <div class="ss-sec-head">
            <p class="ss-sec-kicker">SUASANA RESTORAN</p>
            <h2 class="ss-sec-title">Galeri Sajian &amp; Ruang Makan</h2>
          </div>
          <div class="ss-grid-3">
            <img src="/templates/media/sajian-signature/gallery-dining-indoor.jpg" alt="Ruang makan dalaman Sajian Signature" class="ss-gallery-img" />
            <img src="/templates/media/sajian-signature/gallery-dining-outdoor.jpg" alt="Ruang makan santai luar" class="ss-gallery-img" />
            <img src="/templates/media/sajian-signature/gallery-teh-tarik.jpg" alt="Teh tarik buih klasik" class="ss-gallery-img" />
          </div>
        </div>
      </section>

      <footer id="hubungi" class="ss-footer">
        <div class="ss-wrap">
          <p class="ss-footer-logo">Sajian Signature</p>
          <p class="ss-footer-meta">No. 18, Jalan Kristal 7/70, Seksyen 7, Shah Alam · Tel: +60 12-345 6789</p>
          <a href="#utama" class="ss-btn-gold">Tempah Meja Sekarang</a>
          <p class="ss-footer-copy">© 2026 Sajian Signature. Hak cipta terpelihara.</p>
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
    shortLabel: "Kedai Runcit · Retail Avenue",
    css: `
      *, *::before, *::after { box-sizing: border-box; }
      body { margin: 0; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; color: #18211d; background: #f6faf8; line-height: 1.5; }
      img { max-width: 100%; display: block; }
      .ra-wrap { max-width: 1140px; margin: 0 auto; padding: 0 24px; }
      .ra-header { background: #ffffff; border-bottom: 1px solid #dce8e1; padding: 15px 0; }
      .ra-header-inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; }
      .ra-logo { font-size: 21px; font-weight: 800; color: #0b6b4d; text-decoration: none; letter-spacing: -0.02em; }
      .ra-nav { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
      .ra-nav-link { font-size: 14px; font-weight: 600; color: #2b3a33; text-decoration: none; }
      .ra-nav-cta { display: inline-flex; padding: 10px 20px; border-radius: 999px; background: #0b6b4d; color: #fff; font-size: 13px; font-weight: 700; text-decoration: none; }
      .ra-hero { background: linear-gradient(125deg, #e5f5ee 0%, #f8fcfa 55%, #fef5e2 100%); padding: 56px 0; }
      .ra-split { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: 36px; align-items: center; }
      .ra-badge { display: inline-block; padding: 6px 14px; border-radius: 999px; background: #0b6b4d; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 14px; }
      .ra-hero-title { font-size: clamp(2.1rem, 4.3vw, 3.2rem); line-height: 1.08; font-weight: 800; color: #052017; margin: 0 0 14px; letter-spacing: -0.03em; }
      .ra-hero-anim { font-size: 1.05rem; font-weight: 700; color: #143629; margin: 0 0 16px; text-align: left; }
      .ra-hero-desc { font-size: 15px; line-height: 1.68; color: #3a4e44; margin: 0 0 26px; max-width: 500px; }
      .ra-btn-dark { display: inline-block; padding: 13px 28px; border-radius: 999px; background: #052017; color: #fff; font-weight: 700; font-size: 14px; text-decoration: none; }
      .ra-hero-media { overflow: hidden; border-radius: 22px; box-shadow: 0 24px 52px rgba(11,107,77,0.18); background: #d6ede2; }
      .ra-hero-img { width: 100%; height: 390px; object-fit: cover; object-position: 82% center; display: block; }
      .ra-section { padding: 62px 0; }
      .ra-head { text-align: center; margin-bottom: 34px; }
      .ra-kicker { font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #0b6b4d; margin: 0 0 8px; }
      .ra-title { font-size: clamp(1.8rem, 3.2vw, 2.35rem); font-weight: 800; color: #052017; margin: 0; }
      .ra-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
      .ra-card { background: #fff; border: 1px solid #dce8e1; border-radius: 18px; overflow: hidden; box-shadow: 0 10px 26px rgba(11,107,77,0.06); }
      .ra-card-img { width: 100%; height: 185px; object-fit: cover; display: block; }
      .ra-card-body { padding: 16px; }
      .ra-card-title { margin: 0 0 4px; font-size: 16px; font-weight: 700; color: #052017; }
      .ra-card-text { margin: 0 0 10px; font-size: 12px; color: #52635b; }
      .ra-price { font-size: 17px; font-weight: 800; color: #0b6b4d; }
      .ra-promo { background: #0b6b4d; color: #fff; padding: 54px 0; }
      .ra-promo-title { font-size: clamp(1.8rem, 3.2vw, 2.45rem); font-weight: 800; margin: 0 0 12px; line-height: 1.15; color: #fff; }
      .ra-promo-desc { font-size: 15px; color: #d6f1e6; line-height: 1.68; margin: 0 0 22px; }
      .ra-btn-amber { display: inline-block; padding: 12px 26px; border-radius: 999px; background: #fbbf24; color: #052017; font-weight: 800; font-size: 14px; text-decoration: none; }
      .ra-promo-img { width: 100%; height: 290px; object-fit: cover; border-radius: 20px; box-shadow: 0 20px 44px rgba(0,0,0,0.25); display: block; }
      .ra-store-img { width: 100%; height: 320px; object-fit: cover; border-radius: 20px; display: block; box-shadow: 0 16px 36px rgba(11,107,77,0.12); }
      .ra-review { background: #fff; border: 1px solid #dce8e1; border-radius: 20px; padding: 30px; }
      .ra-review-row { display: flex; align-items: center; gap: 12px; }
      .ra-avatar { width: 48px; height: 48px; border-radius: 999px; object-fit: cover; display: block; flex: none; }
      .ra-footer { background: #052017; color: #cde3da; padding: 36px 0; text-align: center; font-size: 13px; }
      @media (max-width: 900px) { .ra-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (max-width: 767px) { .ra-split { grid-template-columns: 1fr; } .ra-hero-img { height: 260px; } }
    `.trim(),
    html: `
      <header class="ra-header">
        <div class="ra-wrap ra-header-inner">
          <a href="#utama" class="ra-logo">Retail Avenue</a>
          <nav class="ra-nav">
            <a href="#produk" class="ra-nav-link">Produk</a>
            <a href="#promosi" class="ra-nav-link">Promosi</a>
            <a href="#ulasan" class="ra-nav-link">Ulasan</a>
            <a href="#hubungi" class="ra-nav-cta">Pesan via WhatsApp</a>
          </nav>
        </div>
      </header>

      <section id="utama" class="ra-hero">
        <div class="ra-wrap ra-split">
          <div>
            <span class="ra-badge">PENGHANTARAN HARI SAMA</span>
            <h1 class="ra-hero-title">Keperluan Dapur Segar Terus Ke Rumah</h1>
            <div class="ra-hero-anim"
              data-gosme-animated-text="1"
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
              data-cursor="true"></div>
            <p class="ra-hero-desc">Stok beras, minyak masak, telur segar dan barangan rumah pilihan dengan jaminan kualiti serta harga mesra keluarga.</p>
            <a href="#produk" class="ra-btn-dark">Lihat Katalog Produk</a>
          </div>
          <div class="ra-hero-media">
            <img src="/templates/media/retail-avenue/hero-grocery-basket.jpg" alt="Bakul barangan dapur segar Retail Avenue" class="ra-hero-img" />
          </div>
        </div>
      </section>

      <section id="produk" class="ra-section">
        <div class="ra-wrap">
          <div class="ra-head">
            <p class="ra-kicker">PRODUK TERLARIS</p>
            <h2 class="ra-title">Pilihan Utama Keluarga Malaysia</h2>
          </div>
          <div class="ra-grid-4">
            <article class="ra-card">
              <img src="/templates/media/retail-avenue/product-rice-bag.jpg" alt="Beras Super Spesial 10kg" class="ra-card-img" />
              <div class="ra-card-body">
                <h3 class="ra-card-title">Beras Super 10kg</h3>
                <p class="ra-card-text">Butiran lembut &amp; wangi harian.</p>
                <strong class="ra-price">RM38.90</strong>
              </div>
            </article>
            <article class="ra-card">
              <img src="/templates/media/retail-avenue/product-cooking-oil.jpg" alt="Minyak Masak Botol 5kg" class="ra-card-img" />
              <div class="ra-card-body">
                <h3 class="ra-card-title">Minyak Masak 5kg</h3>
                <p class="ra-card-text">Tulen, jernih &amp; jimat sebulan.</p>
                <strong class="ra-price">RM29.50</strong>
              </div>
            </article>
            <article class="ra-card">
              <img src="/templates/media/retail-avenue/product-fresh-eggs.jpg" alt="Telur Segar Gred A 30 biji" class="ra-card-img" />
              <div class="ra-card-body">
                <h3 class="ra-card-title">Telur Segar (30 Biji)</h3>
                <p class="ra-card-text">Terus dari ladang setiap pagi.</p>
                <strong class="ra-price">RM14.50</strong>
              </div>
            </article>
            <article class="ra-card">
              <img src="/templates/media/retail-avenue/product-detergent.jpg" alt="Cecair Pencuci Pakaian 4L" class="ra-card-img" />
              <div class="ra-card-body">
                <h3 class="ra-card-title">Pencuci Pakaian 4L</h3>
                <p class="ra-card-text">Haruman segar tahan lama.</p>
                <strong class="ra-price">RM21.90</strong>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="promosi" class="ra-promo">
        <div class="ra-wrap ra-split">
          <div>
            <p style="font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fde68a;margin:0 0 8px;">PROMOSI MINGGUAN</p>
            <h2 class="ra-promo-title">Penghantaran Percuma Belian RM80 Ke Atas</h2>
            <p class="ra-promo-desc">Tempah sebelum jam 4:00 petang untuk penghantaran hari yang sama di seluruh Lembah Klang.</p>
            <a href="#hubungi" class="ra-btn-amber">Tuntut Tawaran</a>
          </div>
          <img src="/templates/media/retail-avenue/promo-grocery-cart.jpg" alt="Troli promosi barangan runcit" class="ra-promo-img" />
        </div>
      </section>

      <section id="ulasan" class="ra-section">
        <div class="ra-wrap ra-split">
          <img src="/templates/media/retail-avenue/about-store-aisle.jpg" alt="Lorong bersih dan tersusun Retail Avenue" class="ra-store-img" />
          <div class="ra-review">
            <p class="ra-kicker">ULASAN PELANGGAN</p>
            <p style="font-size:17px;line-height:1.65;color:#18211d;font-weight:500;margin:0 0 20px;">“Sangat mudah membeli barang dapur sekarang. Sayur dan telur sampai dalam keadaan segar, harga pun lebih jimat daripada pasar raya besar.”</p>
            <div class="ra-review-row">
              <img src="/templates/media/retail-avenue/avatar-customer-aishah.jpg" alt="Puan Aishah" class="ra-avatar" />
              <div>
                <strong style="display:block;font-size:14px;color:#052017;">Puan Aishah</strong>
                <span style="font-size:12px;color:#5a6b63;">Pelanggan Tetap · Kajang</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer id="hubungi" class="ra-footer">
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
    shortLabel: "Fesyen · Maison Élégance",
    css: `
      *, *::before, *::after { box-sizing: border-box; }
      body { margin: 0; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; color: #1f1a17; background: #faf7f3; line-height: 1.5; }
      img { max-width: 100%; display: block; }
      .me-wrap { max-width: 1140px; margin: 0 auto; padding: 0 24px; }
      .me-serif { font-family: 'Playfair Display', Georgia, serif; }
      .me-header { background: #faf7f3; border-bottom: 1px solid #e9e1d5; padding: 17px 0; }
      .me-header-inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
      .me-logo { font-family: 'Playfair Display', Georgia, serif; font-size: 25px; font-weight: 700; color: #1c1917; text-decoration: none; }
      .me-nav { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; }
      .me-nav-link { font-size: 13px; font-weight: 600; color: #44403c; text-decoration: none; letter-spacing: 0.04em; text-transform: uppercase; }
      .me-nav-cta { display: inline-flex; padding: 10px 22px; border-radius: 999px; background: #1c1917; color: #faf7f3; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; text-decoration: none; }
      .me-hero { padding: 56px 0 64px; background: linear-gradient(135deg, #f5efe6 0%, #faf7f3 60%, #efe5d8 100%); }
      .me-split { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: 40px; align-items: center; }
      .me-kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #9b7a3f; margin: 0 0 12px; }
      .me-hero-title { font-family: 'Playfair Display', Georgia, serif; font-size: clamp(2.25rem, 4.6vw, 3.6rem); line-height: 1.06; font-weight: 700; color: #1c1917; margin: 0 0 14px; }
      .me-hero-anim { font-size: 1.05rem; font-weight: 600; color: #3d332a; margin: 0 0 16px; text-align: left; }
      .me-hero-desc { font-size: 15px; line-height: 1.72; color: #57534e; margin: 0 0 26px; max-width: 480px; }
      .me-btn-dark { display: inline-block; padding: 13px 30px; border-radius: 999px; background: #1c1917; color: #faf7f3; font-size: 13px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; text-decoration: none; }
      .me-hero-media { overflow: hidden; border-radius: 22px; box-shadow: 0 24px 54px rgba(28,25,23,0.16); background: #e8dfd2; }
      .me-hero-img { width: 100%; height: 430px; object-fit: cover; object-position: 80% 15%; display: block; }
      .me-section { padding: 64px 0; }
      .me-section-warm { background: #f2ebe0; padding: 64px 0; border-top: 1px solid #e9e1d5; border-bottom: 1px solid #e9e1d5; }
      .me-head { text-align: center; margin-bottom: 36px; }
      .me-title { font-family: 'Playfair Display', Georgia, serif; font-size: clamp(1.85rem, 3.2vw, 2.5rem); color: #1c1917; margin: 0 0 12px; }
      .me-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
      .me-card { background: #fff; border: 1px solid #e9e1d5; border-radius: 16px; overflow: hidden; }
      .me-card-img { width: 100%; height: 245px; object-fit: cover; object-position: top; display: block; }
      .me-card-body { padding: 16px; text-align: center; }
      .me-card-title { font-family: 'Playfair Display', Georgia, serif; margin: 0 0 6px; font-size: 17px; color: #1c1917; }
      .me-price { color: #9b7a3f; font-size: 15px; font-weight: 700; }
      .me-boutique-img { width: 100%; height: 340px; object-fit: cover; border-radius: 20px; box-shadow: 0 18px 40px rgba(28,25,23,0.12); display: block; }
      .me-panel { background: #fff; border: 1px solid #e9e1d5; border-radius: 20px; padding: 28px; }
      .me-bag-img { width: 100%; height: 155px; object-fit: cover; border-radius: 14px; display: block; margin-top: 18px; }
      .me-avatar { width: 68px; height: 68px; border-radius: 999px; object-fit: cover; margin: 0 auto 14px; display: block; border: 3px solid #d6c3a5; }
      .me-footer { background: #1c1917; color: #e7e0d6; padding: 40px 0; text-align: center; font-size: 13px; }
      @media (max-width: 900px) { .me-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (max-width: 767px) { .me-split { grid-template-columns: 1fr; } .me-hero-img { height: 300px; } }
    `.trim(),
    html: `
      <header class="me-header">
        <div class="me-wrap me-header-inner">
          <a href="#utama" class="me-logo">Maison Élégance</a>
          <nav class="me-nav">
            <a href="#koleksi" class="me-nav-link">Koleksi</a>
            <a href="#butik" class="me-nav-link">Butik</a>
            <a href="#ulasan" class="me-nav-link">Testimoni</a>
            <a href="#hubungi" class="me-nav-cta">Tempah Sekarang</a>
          </nav>
        </div>
      </header>

      <section id="utama" class="me-hero">
        <div class="me-wrap me-split">
          <div>
            <p class="me-kicker">KOLEKSI MUSLIMAH EKSKLUSIF</p>
            <h1 class="me-hero-title">Keanggunan Abadi Dalam Setiap Gaya</h1>
            <div class="me-hero-anim"
              data-gosme-animated-text="1"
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
              data-cursor="true"></div>
            <p class="me-hero-desc">Direka khas dengan fabrik ringan, selesa dipakai sepanjang hari dan jahitan kemas bertaraf butik mewah.</p>
            <a href="#koleksi" class="me-btn-dark">Teroka Koleksi</a>
          </div>
          <div class="me-hero-media">
            <img src="/templates/media/maison-elegance/hero-modest-fashion.jpg" alt="Koleksi fesyen Muslimah Maison Élégance" class="me-hero-img" />
          </div>
        </div>
      </section>

      <section id="koleksi" class="me-section">
        <div class="me-wrap">
          <div class="me-head">
            <p class="me-kicker">PILIHAN TERBAIK</p>
            <h2 class="me-title">Koleksi Musim Baharu</h2>
          </div>
          <div class="me-grid-4">
            <article class="me-card">
              <img src="/templates/media/maison-elegance/product-blouse-elegan.jpg" alt="Blouse Elegan Satin" class="me-card-img" />
              <div class="me-card-body">
                <h3 class="me-card-title">Blouse Satin Aurelia</h3>
                <strong class="me-price">RM189.00</strong>
              </div>
            </article>
            <article class="me-card">
              <img src="/templates/media/maison-elegance/product-tudung-satin.jpg" alt="Tudung Satin Lembut" class="me-card-img" />
              <div class="me-card-body">
                <h3 class="me-card-title">Shawl Silk Satin</h3>
                <strong class="me-price">RM79.00</strong>
              </div>
            </article>
            <article class="me-card">
              <img src="/templates/media/maison-elegance/product-beg-klasik.jpg" alt="Beg Tangan Klasik" class="me-card-img" />
              <div class="me-card-body">
                <h3 class="me-card-title">Beg Tangan Klasik</h3>
                <strong class="me-price">RM249.00</strong>
              </div>
            </article>
            <article class="me-card">
              <img src="/templates/media/maison-elegance/product-kasut-moden.jpg" alt="Kasut Moden Tumit Rendah" class="me-card-img" />
              <div class="me-card-body">
                <h3 class="me-card-title">Kasut Tumit Élan</h3>
                <strong class="me-price">RM159.00</strong>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="butik" class="me-section-warm">
        <div class="me-wrap me-split">
          <img src="/templates/media/maison-elegance/about-boutique-interior.jpg" alt="Suasana dalaman butik Maison Élégance" class="me-boutique-img" />
          <div class="me-panel">
            <p class="me-kicker">PENGALAMAN BUTIK</p>
            <h2 class="me-title">Kunjungi Butik Kami Di Bangsar</h2>
            <p style="font-size:15px;color:#4f463d;line-height:1.72;margin:0;">Nikmati sesi penataan gaya peribadi bersama penasihat fesyen kami dalam ruang butik yang tenang dan eksklusif.</p>
            <img src="/templates/media/maison-elegance/promo-shopping-bag.jpg" alt="Pembungkusan eksklusif Maison Élégance" class="me-bag-img" />
          </div>
        </div>
      </section>

      <section id="ulasan" class="me-section" style="text-align:center;">
        <div class="me-wrap" style="max-width:680px;">
          <img src="/templates/media/maison-elegance/avatar-customer-nadia.jpg" alt="Puan Nadia" class="me-avatar" />
          <p class="me-serif" style="font-size:21px;line-height:1.55;color:#1c1917;margin:0 0 12px;">“Kain sangat sejuk dan terletak cantik. Pembungkusan pun eksklusif macam butik antarabangsa — memang repeat order!”</p>
          <p style="margin:0;font-size:13px;font-weight:700;color:#9b7a3f;">— Nadia Rahman, Kuala Lumpur</p>
        </div>
      </section>

      <footer id="hubungi" class="me-footer">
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
    shortLabel: "Servis · Prestige Advisory",
    css: `
      *, *::before, *::after { box-sizing: border-box; }
      body { margin: 0; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; color: #0f172a; background: #f8fafc; line-height: 1.5; }
      img { max-width: 100%; display: block; }
      .pa-wrap { max-width: 1140px; margin: 0 auto; padding: 0 24px; }
      .pa-header { background: #0b192c; border-bottom: 1px solid rgba(255,255,255,0.12); padding: 15px 0; }
      .pa-header-inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; }
      .pa-logo { font-size: 19px; font-weight: 800; color: #ffffff; text-decoration: none; letter-spacing: 0.04em; }
      .pa-nav { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; }
      .pa-nav-link { font-size: 14px; font-weight: 600; color: #cbd5e1; text-decoration: none; }
      .pa-nav-cta { display: inline-flex; padding: 10px 20px; border-radius: 10px; background: #2dd4bf; color: #042f2e; font-size: 13px; font-weight: 700; text-decoration: none; }
      .pa-hero { background: linear-gradient(135deg, #0b192c 0%, #122b49 65%, #0a1626 100%); color: #ffffff; padding: 60px 0 66px; }
      .pa-split { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: 40px; align-items: center; }
      .pa-kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #5eead4; margin: 0 0 12px; }
      .pa-hero-title { font-size: clamp(2.15rem, 4.3vw, 3.25rem); line-height: 1.1; font-weight: 800; margin: 0 0 14px; letter-spacing: -0.025em; color: #fff; }
      .pa-hero-anim { font-size: 1.05rem; font-weight: 700; color: #e2e8f0; margin: 0 0 16px; text-align: left; }
      .pa-hero-desc { font-size: 15px; line-height: 1.7; color: #cbd5e1; margin: 0 0 26px; max-width: 500px; }
      .pa-btn-teal { display: inline-block; padding: 13px 28px; border-radius: 10px; background: #2dd4bf; color: #042f2e; font-weight: 800; font-size: 14px; text-decoration: none; }
      .pa-hero-media { overflow: hidden; border-radius: 22px; border: 3px solid rgba(45,212,191,0.4); box-shadow: 0 24px 52px rgba(0,0,0,0.42); background: #0f253f; }
      .pa-hero-img { width: 100%; height: 410px; object-fit: cover; object-position: 78% 15%; display: block; }
      .pa-section { padding: 64px 0; }
      .pa-section-white { background: #ffffff; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 64px 0; }
      .pa-head { text-align: center; margin-bottom: 36px; }
      .pa-sec-kicker { font-size: 11px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #0f766e; margin: 0 0 8px; }
      .pa-title { font-size: clamp(1.8rem, 3.2vw, 2.4rem); font-weight: 800; color: #0f172a; margin: 0 0 12px; }
      .pa-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; }
      .pa-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 18px; overflow: hidden; box-shadow: 0 12px 28px rgba(15,23,42,0.06); }
      .pa-card-img { width: 100%; height: 200px; object-fit: cover; display: block; }
      .pa-card-body { padding: 22px; }
      .pa-office-img { width: 100%; height: 320px; object-fit: cover; border-radius: 20px; box-shadow: 0 18px 40px rgba(15,23,42,0.1); display: block; }
      .pa-stats { display: flex; gap: 28px; flex-wrap: wrap; margin-top: 20px; }
      .pa-quote { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 30px; display: flex; align-items: center; gap: 22px; flex-wrap: wrap; box-shadow: 0 12px 28px rgba(15,23,42,0.05); }
      .pa-avatar { width: 72px; height: 72px; border-radius: 999px; object-fit: cover; display: block; flex: none; }
      .pa-footer { background: #0b192c; color: #cbd5e1; padding: 40px 0; text-align: center; font-size: 13px; }
      @media (max-width: 767px) { .pa-split, .pa-grid-3 { grid-template-columns: 1fr; } .pa-hero-img { height: 280px; } }
    `.trim(),
    html: `
      <header class="pa-header">
        <div class="pa-wrap pa-header-inner">
          <a href="#utama" class="pa-logo">PRESTIGE ADVISORY</a>
          <nav class="pa-nav">
            <a href="#servis" class="pa-nav-link">Perkhidmatan</a>
            <a href="#firma" class="pa-nav-link">Tentang Firma</a>
            <a href="#klien" class="pa-nav-link">Testimoni</a>
            <a href="#hubungi" class="pa-nav-cta">Tempah Konsultasi</a>
          </nav>
        </div>
      </header>

      <section id="utama" class="pa-hero">
        <div class="pa-wrap pa-split">
          <div>
            <p class="pa-kicker">FIRMA PERUNDINGAN &amp; AKAUN MALAYSIA</p>
            <h1 class="pa-hero-title">Strategi Tepat Untuk Pertumbuhan Mampan</h1>
            <div class="pa-hero-anim"
              data-gosme-animated-text="1"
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
              data-cursor="true"></div>
            <p class="pa-hero-desc">Kami membantu usahawan dan syarikat Sdn. Bhd. mengurus pematuhan cukai, laporan kewangan dan pelan penskalaan perniagaan dengan telus.</p>
            <a href="#hubungi" class="pa-btn-teal">Jadualkan Sesi Strategi</a>
          </div>
          <div class="pa-hero-media">
            <img src="/templates/media/prestige-advisory/hero-consultant-portrait.jpg" alt="Perunding kanan Prestige Advisory" class="pa-hero-img" />
          </div>
        </div>
      </section>

      <section id="servis" class="pa-section">
        <div class="pa-wrap">
          <div class="pa-head">
            <p class="pa-sec-kicker">KEPAKARAN KAMI</p>
            <h2 class="pa-title">Penyelesaian Korporat Menyeluruh</h2>
          </div>
          <div class="pa-grid-3">
            <article class="pa-card">
              <img src="/templates/media/apex-consulting/item-1.jpg" alt="Pengurusan Akaun Bulanan" class="pa-card-img" />
              <div class="pa-card-body">
                <h3 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0f172a;">Pengurusan Akaun</h3>
                <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">Penyata untung rugi bulanan tepat masa dan selaras piawaian perakaunan Malaysia.</p>
              </div>
            </article>
            <article class="pa-card">
              <img src="/templates/media/apex-consulting/item-2.jpg" alt="Perancangan Cukai Korporat" class="pa-card-img" />
              <div class="pa-card-body">
                <h3 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0f172a;">Perancangan Cukai</h3>
                <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">Optimumkan struktur cukai syarikat secara sah serta elak penalti kelewatan.</p>
              </div>
            </article>
            <article class="pa-card">
              <img src="/templates/media/prestige-advisory/cta-consultation-desk.jpg" alt="Konsultasi Pertumbuhan Syarikat" class="pa-card-img" />
              <div class="pa-card-body">
                <h3 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0f172a;">Nasihat Strategik</h3>
                <p style="margin:0;font-size:14px;color:#475569;line-height:1.65;">Pelan aliran tunai, penstrukturan semula kos dan pengembangan pasaran baharu.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="firma" class="pa-section-white">
        <div class="pa-wrap pa-split">
          <img src="/templates/media/prestige-advisory/about-office-wall.jpg" alt="Pejabat korporat Prestige Advisory" class="pa-office-img" />
          <div>
            <p class="pa-sec-kicker">REKOD PENCAPAIAN</p>
            <h2 class="pa-title">Dipercayai Lebih 180 Syarikat Malaysia</h2>
            <p style="font-size:15px;color:#475569;line-height:1.72;margin:0;">Pasukan perunding berdaftar kami berpengalaman melebihi 15 tahun membantu syarikat tempatan mengukuhkan tadbir urus dan keuntungan.</p>
            <div class="pa-stats">
              <div><strong style="display:block;font-size:28px;color:#0b192c;">180+</strong><span style="font-size:12px;color:#64748b;">Klien Aktif</span></div>
              <div><strong style="display:block;font-size:28px;color:#0b192c;">15 Thn</strong><span style="font-size:12px;color:#64748b;">Pengalaman</span></div>
              <div><strong style="display:block;font-size:28px;color:#0b192c;">98%</strong><span style="font-size:12px;color:#64748b;">Kadar Kepuasan</span></div>
            </div>
          </div>
        </div>
      </section>

      <section id="klien" class="pa-section">
        <div class="pa-wrap" style="max-width:760px;">
          <div class="pa-quote">
            <img src="/templates/media/prestige-advisory/avatar-client-rahman.jpg" alt="Encik Rahman" class="pa-avatar" />
            <div style="flex:1;min-width:220px;">
              <p style="font-size:16px;line-height:1.65;color:#0f172a;margin:0 0 10px;">“Laporan bulanan yang sangat jelas memudahkan kami membuat keputusan pelaburan dan mengurus aliran tunai dengan lebih yakin.”</p>
              <strong style="font-size:13px;color:#0f766e;">— Encik Rahman, Pengarah Urusan</strong>
            </div>
          </div>
        </div>
      </section>

      <footer id="hubungi" class="pa-footer">
        <div class="pa-wrap">
          <strong style="color:#fff;font-size:17px;letter-spacing:0.04em;">PRESTIGE ADVISORY</strong>
          <p style="margin:6px 0 0;">Menara Prestige, Kuala Lumpur · © 2026 Hak cipta terpelihara.</p>
        </div>
      </footer>
    `.trim(),
  },
];
