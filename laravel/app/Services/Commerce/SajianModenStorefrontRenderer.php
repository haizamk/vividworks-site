<?php

namespace App\Services\Commerce;

use App\Models\Commerce\CommerceStore;

final class SajianModenStorefrontRenderer
{
    public const TEMPLATE_ID = 'sajian-moden';
    public const TEMPLATE_VERSION = '1.0';

    public function renderHtml(CommerceStore $store, string $slug, string $apiBaseUrl): string
    {
        $apiBase = rtrim($apiBaseUrl, '/');
        $storeName = trim($store->store_name ?: 'Dapur Sajian');
        $primaryColor = preg_match('/^#[0-9A-Fa-f]{6}$/', (string) $store->primary_color)
            ? strtoupper((string) $store->primary_color)
            : '#0F6B54';
        $heroTitle = trim((string) ($store->hero_title ?: 'Hidangan Panas, Rasa Memang Padu'));
        $heroSubtitle = trim((string) ($store->hero_subtitle ?: 'Masakan tempatan kegemaran, dimasak segar setiap hari.'));
        $heroImage = trim((string) ($store->hero_image_url ?: ''));
        $logoUrl = trim((string) ($store->store_logo_url ?: ''));
        $operatingHours = trim((string) ($store->operating_hours ?: '9.00 pagi – 10.00 malam'));

        $categories = $store->categories()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->toArray();

        $products = $store->products()
            ->where('is_active', true)
            ->with('category:id,name,slug')
            ->orderByDesc('is_featured')
            ->orderBy('sort_order')
            ->orderByDesc('created_at')
            ->limit(200)
            ->get([
                'id', 'category_id', 'name', 'slug', 'sku', 'description',
                'price_sen', 'compare_at_price_sen', 'stock_qty', 'track_stock',
                'image_url', 'gallery_urls', 'variants', 'is_featured',
            ])
            ->toArray();

        $bootstrap = [
            'template_id' => self::TEMPLATE_ID,
            'template_version' => self::TEMPLATE_VERSION,
            'apiBase' => $apiBase,
            'slug' => $slug,
            'store' => [
                'store_name' => $storeName,
                'store_logo_url' => $logoUrl !== '' ? $logoUrl : null,
                'primary_color' => $primaryColor,
                'hero_title' => $heroTitle,
                'hero_subtitle' => $heroSubtitle,
                'hero_image_url' => $heroImage !== '' ? $heroImage : null,
                'operating_hours' => $operatingHours,
                'currency' => $store->currency ?: 'MYR',
                'whatsapp_number' => $store->whatsapp_number,
                'whatsapp_order_enabled' => $store->whatsapp_order_enabled && filled($store->whatsapp_number),
                'online_payment_enabled' => $store->online_payment_enabled && $store->hasPaymentCredentials(),
                'payment_provider' => $store->online_payment_enabled && $store->hasPaymentCredentials()
                    ? $store->payment_provider
                    : null,
                'shipping' => [
                    'west_my_sen' => (int) $store->shipping_west_my_sen,
                    'east_my_sen' => (int) $store->shipping_east_my_sen,
                    'free_shipping_min_sen' => $store->free_shipping_min_sen !== null ? (int) $store->free_shipping_min_sen : null,
                    'cod_enabled' => (bool) $store->cod_enabled,
                    'cod_fee_sen' => (int) ($store->cod_fee_sen ?? 0),
                    'pickup_enabled' => (bool) $store->pickup_enabled,
                    'pickup_address' => $store->pickup_address,
                ],
            ],
            'categories' => $categories,
            'products' => $products,
        ];

        $bootstrapJson = json_encode(
            $bootstrap,
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
        );

        $escapedName = htmlspecialchars($storeName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $escapedSubtitle = htmlspecialchars($heroSubtitle, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $pixelHead = $this->renderPixels($store);

        return <<<HTML
<!doctype html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{$escapedName} — Kedai Makan &amp; Restoran</title>
  <meta name="description" content="{$escapedSubtitle}">
  <meta name="gosme-template" content="sajian-moden">
  <meta name="gosme-template-version" content="1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  {$pixelHead}
  <style>
    :root {
      --sm-primary: {$primaryColor};
      --sm-primary-dark: color-mix(in srgb, var(--sm-primary) 78%, #000);
      --sm-primary-light: color-mix(in srgb, var(--sm-primary) 11%, #fff);
      --sm-accent: #C2410C;
      --sm-accent-hover: #9A3412;
      --sm-cream: #FEF7ED;
      --sm-bg: #FFFFFF;
      --sm-surface: #F8F9FA;
      --sm-text: #111827;
      --sm-muted-text: #6B7280;
      --sm-border: #E5E7EB;
      --sm-danger: #DC2626;
      --sm-success: #16A34A;
      --sm-muted: #9CA3AF;
    }
    *, *::before, *::after { box-sizing: border-box; }
    body { margin:0; font-family:'Inter',system-ui,sans-serif; color:var(--sm-text); background:var(--sm-bg); padding-bottom:84px; }
    @media(min-width:768px){ body { padding-bottom:0; } }
    h1,h2,h3 { font-family:'Plus Jakarta Sans','Inter',sans-serif; margin:0; }
    button,input,select,textarea { font-family:inherit; }
    .sm-container { width:100%; max-width:1280px; margin:0 auto; padding:0 16px; }
    @media(min-width:1024px){ .sm-container { padding:0 24px; } }
    .sm-header { position:sticky; top:0; z-index:40; background:var(--sm-primary); color:#fff; box-shadow:0 2px 10px rgba(0,0,0,.08); }
    .sm-header-top { display:flex; align-items:center; gap:12px; min-height:66px; padding:8px 0; }
    .sm-brand { display:flex; align-items:center; gap:10px; background:none; border:0; padding:0; color:#fff; cursor:pointer; }
    .sm-mark { width:38px; height:38px; border-radius:10px; background:rgba(255,255,255,.15); display:grid; place-items:center; overflow:hidden; font-weight:800; }
    .sm-mark img { width:100%; height:100%; object-fit:cover; }
    .sm-badge-open { display:inline-flex; align-items:center; gap:5px; background:#16A34A; color:#fff; padding:2px 9px; border-radius:999px; font-size:11px; font-weight:700; width:fit-content; }
    .sm-search { width:100%; height:38px; border-radius:999px; border:0; padding:0 14px; font-size:13px; background:#fff; color:#111827; }
    .sm-desktop-search { display:none; flex:1; max-width:340px; margin:0 auto; }
    @media(min-width:768px){ .sm-desktop-search { display:block; } .sm-mobile-strip { display:none !important; } }
    .sm-mobile-strip { padding:0 16px 12px; display:flex; flex-direction:column; gap:8px; }
    .sm-subnav { display:none; background:#fff; border-bottom:1px solid var(--sm-border); }
    @media(min-width:768px){ .sm-subnav { display:block; } }
    .sm-subnav-row { display:flex; align-items:center; justify-content:center; gap:30px; height:42px; font-size:13px; font-weight:700; }
    .sm-subnav a { color:#111827; text-decoration:none; }
    .sm-hero { margin-top:16px; border-radius:16px; overflow:hidden; background:var(--sm-cream); border:1px solid #F3E5D2; display:grid; grid-template-columns:1fr; }
    @media(min-width:768px){ .sm-hero { grid-template-columns:1fr 1.15fr; min-height:290px; } }
    .sm-hero-copy { padding:26px 22px; display:flex; flex-direction:column; justify-content:center; gap:12px; }
    .sm-hero h1 { font-size:clamp(27px,4vw,42px); font-weight:800; line-height:1.08; }
    .sm-hero-media { aspect-ratio:16/10; min-height:190px; background:#F5E6D3; overflow:hidden; }
    @media(min-width:768px){ .sm-hero-media { aspect-ratio:auto; min-height:290px; } }
    .sm-hero-media img { width:100%; height:100%; object-fit:cover; display:block; }
    .sm-btn-accent { display:inline-flex; align-items:center; justify-content:center; gap:6px; height:42px; padding:0 22px; border-radius:999px; border:0; background:var(--sm-accent); color:#fff; font-size:13.5px; font-weight:700; cursor:pointer; text-decoration:none; }
    .sm-btn-emerald { display:inline-flex; align-items:center; justify-content:center; gap:6px; height:38px; padding:0 16px; border-radius:999px; border:0; background:var(--sm-primary); color:#fff; font-size:13px; font-weight:700; cursor:pointer; text-decoration:none; }
    .sm-trust { margin:14px 0; padding:12px; border:1px solid var(--sm-border); border-radius:12px; display:grid; grid-template-columns:repeat(3,1fr); gap:8px; text-align:center; font-size:11.5px; font-weight:700; }
    .sm-pills { display:flex; gap:8px; overflow-x:auto; padding-bottom:4px; scrollbar-width:none; margin:16px 0; }
    .sm-pill { flex-shrink:0; height:35px; padding:0 14px; border-radius:999px; border:1px solid var(--sm-border); background:#fff; font-size:12.5px; font-weight:700; cursor:pointer; }
    .sm-pill.active { background:var(--sm-primary); border-color:var(--sm-primary); color:#fff; }
    .sm-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:12px; }
    @media(min-width:768px){ .sm-grid { grid-template-columns:repeat(3,1fr); gap:16px; } }
    @media(min-width:1024px){ .sm-grid { grid-template-columns:repeat(4,1fr); gap:18px; } }
    .sm-card { background:#fff; border:1px solid var(--sm-border); border-radius:12px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,.06); display:flex; flex-direction:column; }
    .sm-card-media { position:relative; aspect-ratio:4/3; background:var(--sm-cream); border:0; padding:0; cursor:pointer; display:block; width:100%; overflow:hidden; }
    .sm-card-media img { width:100%; height:100%; object-fit:cover; display:block; }
    .sm-badge { position:absolute; top:8px; left:8px; padding:3px 9px; border-radius:999px; font-size:10.5px; font-weight:800; color:#fff; background:var(--sm-accent); }
    .sm-badge.promo { background:#16A34A; }
    .sm-badge.out { background:#4B5563; }
    .sm-card-body { padding:12px; display:flex; flex-direction:column; gap:5px; flex:1; }
    .sm-card-title { font-family:'Plus Jakarta Sans',sans-serif; font-size:14.5px; font-weight:800; background:none; border:0; padding:0; text-align:left; cursor:pointer; color:#111827; }
    .sm-price { font-family:'Plus Jakarta Sans',sans-serif; font-size:16px; font-weight:800; color:var(--sm-accent); }
    .sm-add { height:32px; padding:0 12px; border-radius:999px; border:0; background:var(--sm-primary); color:#fff; font-size:12px; font-weight:700; cursor:pointer; }
    .sm-add:disabled { background:#D1D5DB; color:#4B5563; cursor:not-allowed; }
    .sm-footer { margin-top:44px; background:var(--sm-primary); color:#ECFDF5; padding:28px 0; font-size:12.5px; }
    .sm-sticky { position:fixed; left:12px; right:12px; bottom:12px; z-index:35; height:52px; border-radius:999px; border:0; background:var(--sm-accent); color:#fff; padding:0 12px 0 18px; display:flex; align-items:center; justify-content:space-between; font-weight:800; box-shadow:0 8px 24px rgba(0,0,0,.22); cursor:pointer; }
    @media(min-width:768px){ .sm-sticky { display:none !important; } }
    dialog:modal { margin:auto; overscroll-behavior:contain; border:0; padding:0; background:#fff; color:#111827; box-shadow:0 12px 40px rgba(0,0,0,.22); max-height:94dvh; overflow:auto; border-radius:14px; }
    dialog::backdrop { overflow:hidden; overscroll-behavior:contain; background:rgba(17,24,39,.56); }
    .sm-drawer:modal { margin:0 0 0 auto; width:min(420px,100vw); height:100dvh; max-height:100dvh; border-radius:0; }
    .sm-dlg-head { position:sticky; top:0; background:#fff; border-bottom:1px solid var(--sm-border); padding:14px 18px; display:flex; justify-content:space-between; align-items:center; }
    .sm-dlg-head.emerald { background:var(--sm-primary); color:#fff; border:0; }
    .sm-dlg-body { padding:18px; }
    .sm-input, .sm-textarea { width:100%; border:1px solid var(--sm-border); border-radius:8px; padding:9px 12px; font-size:14px; }
    .sm-radio { display:flex; gap:10px; border:1px solid var(--sm-border); border-radius:8px; padding:10px 12px; margin-bottom:8px; cursor:pointer; }
    .sm-radio.sel { border-color:var(--sm-primary); background:var(--sm-primary-light); }
    .sm-progress { display:grid; grid-template-columns:repeat(5,1fr); gap:4px; margin:14px 0; text-align:center; font-size:10px; }
    .sm-dot { width:24px; height:24px; border-radius:999px; margin:0 auto 4px; background:var(--sm-border); display:grid; place-items:center; font-weight:800; }
    .sm-done .sm-dot { background:#16A34A; color:#fff; }
    .sm-curr .sm-dot { background:var(--sm-accent); color:#fff; }
    .hidden { display:none !important; }
  </style>
</head>
<body>
  <header class="sm-header">
    <div class="sm-container sm-header-top">
      <button type="button" class="sm-brand" id="sm-home-btn">
        <span class="sm-mark" id="sm-logo"></span>
        <span>
          <strong style="display:block;font-size:17px" id="sm-name"></strong>
          <small style="font-size:11px;opacity:.85">Kedai Makan &amp; Restoran</small>
        </span>
      </button>
      <div class="sm-desktop-search"><input class="sm-search" id="sm-q-d" placeholder="Cari menu..."></div>
      <div style="display:flex;align-items:center;gap:8px;margin-left:auto">
        <button type="button" class="sm-btn-emerald" style="background:rgba(255,255,255,.15);height:36px" id="sm-open-track">Semak Pesanan</button>
        <button type="button" class="sm-btn-emerald" style="background:rgba(255,255,255,.18);height:36px" id="sm-open-cart">🛒 <span id="sm-cart-cnt">0</span></button>
      </div>
    </div>
    <div class="sm-mobile-strip">
      <div style="display:flex;gap:8px;align-items:center;font-size:11px"><span class="sm-badge-open">● Buka Sekarang</span><span id="sm-hours-m"></span></div>
      <input class="sm-search" id="sm-q-m" placeholder="Cari menu...">
    </div>
  </header>
  <nav class="sm-subnav"><div class="sm-container sm-subnav-row"><a href="#sm-top">Utama</a><a href="#sm-menu">Menu</a><a href="#sm-footer">Hubungi Kami</a></div></nav>
  <main class="sm-container" id="sm-top">
    <section class="sm-hero">
      <div class="sm-hero-copy">
        <h1 id="sm-hero-t"></h1>
        <p id="sm-hero-s" style="margin:0;color:#4B5563"></p>
        <div><a href="#sm-menu" class="sm-btn-accent">Lihat Menu →</a></div>
      </div>
      <div class="sm-hero-media" id="sm-hero-img"></div>
    </section>
    <section class="sm-trust">
      <div>Masak Panas Setiap Pesanan</div>
      <div>Order Pantas via WhatsApp</div>
      <div>Bayaran FPX / Tunai</div>
    </section>
    <section id="sm-menu">
      <div class="sm-pills" id="sm-cats"></div>
      <div class="sm-grid" id="sm-grid"></div>
    </section>
  </main>
  <footer class="sm-footer" id="sm-footer"><div class="sm-container" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px"><div><strong id="sm-f-name"></strong><p id="sm-f-addr" style="margin:4px 0"></p></div><div><strong>Waktu Operasi</strong><p id="sm-f-hours" style="margin:4px 0"></p></div><div><a id="sm-f-wa" class="sm-btn-emerald" style="background:#fff;color:var(--sm-primary)" target="_blank" rel="noreferrer">WhatsApp Kami</a></div></div></footer>
  <button type="button" class="sm-sticky hidden" id="sm-sticky"><span id="sm-sticky-t"></span><span style="background:#fff;color:var(--sm-accent);padding:6px 12px;border-radius:999px;font-size:12px">Lihat Pesanan →</span></button>
  <dialog id="sm-dlg-pd" style="width:min(680px,96vw)" closedby="any"><div class="sm-dlg-head"><strong>Butiran Hidangan</strong><button type="button" data-close="sm-dlg-pd">×</button></div><div class="sm-dlg-body" id="sm-pd-body"></div></dialog>
  <dialog id="sm-dlg-cart" class="sm-drawer" closedby="any"><div class="sm-dlg-head"><strong>Pesanan Anda</strong><button type="button" data-close="sm-dlg-cart">×</button></div><div class="sm-dlg-body" id="sm-cart-body"></div></dialog>
  <dialog id="sm-dlg-co" style="width:min(860px,96vw)" closedby="any"><div class="sm-dlg-head emerald"><strong>Butiran Pesanan · Pembayaran Selamat</strong><button type="button" data-close="sm-dlg-co" style="color:#fff;background:none;border:0;font-size:18px">×</button></div><div class="sm-dlg-body" id="sm-co-body"></div></dialog>
  <dialog id="sm-dlg-ord" style="width:min(540px,96vw)" closedby="any"><div class="sm-dlg-head"><strong id="sm-ord-h">Semak Pesanan</strong><button type="button" data-close="sm-dlg-ord">×</button></div><div class="sm-dlg-body" id="sm-ord-body"></div></dialog>
  <script id="sm-boot" type="application/json">{$bootstrapJson}</script>
  <script>
  (function(){
    const boot = JSON.parse(document.getElementById('sm-boot').textContent);
    const API = boot.apiBase, SLUG = boot.slug;
    let store = boot.store, cats = boot.categories || [], menu = boot.products || [];
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem('sm_cart_' + SLUG) || '[]') || []; } catch(_){}
    let cat = '', q = '', coupon = null;
    const esc = (s)=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const fmt = (s)=>'RM'+((Number(s)||0)/100).toFixed(2);
    const save = ()=>{ try{localStorage.setItem('sm_cart_'+SLUG,JSON.stringify(cart));}catch(_){} updBar(); };
    const unitOf = (p, v)=>{ if(v&&Array.isArray(p.variants)){ const m=p.variants.find(x=>x&&x.label===v); if(m&&m.price_sen!=null) return Number(m.price_sen);} return Number(p.price_sen)||0; };
    const sub = ()=>cart.reduce((a,b)=>a+b.unit*b.qty,0);
    const noteJoin = (v, n)=>{ const s=[v||'', n?'Nota: '+n:''].filter(Boolean).join(' · '); return s?s.slice(0,120):null; };
    document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>document.getElementById(b.getAttribute('data-close'))?.close());
    function updBar(){
      const c = cart.reduce((a,b)=>a+b.qty,0);
      document.getElementById('sm-cart-cnt').textContent = c;
      const st = document.getElementById('sm-sticky');
      if(c>0){ document.getElementById('sm-sticky-t').textContent = c+' Item · '+fmt(sub()); st.classList.remove('hidden'); }
      else st.classList.add('hidden');
    }
    function applyStore(){
      document.documentElement.style.setProperty('--sm-primary', store.primary_color || '#0F6B54');
      document.getElementById('sm-name').textContent = store.store_name;
      document.getElementById('sm-f-name').textContent = store.store_name;
      document.getElementById('sm-hero-t').textContent = store.hero_title || 'Hidangan Panas, Rasa Memang Padu';
      document.getElementById('sm-hero-s').textContent = store.hero_subtitle || '';
      document.getElementById('sm-hours-m').textContent = '| ' + (store.operating_hours || '9.00 pagi – 10.00 malam');
      document.getElementById('sm-f-hours').textContent = store.operating_hours || '9.00 pagi – 10.00 malam';
      document.getElementById('sm-f-addr').textContent = (store.shipping && store.shipping.pickup_address) || '';
      document.getElementById('sm-logo').innerHTML = store.store_logo_url ? '<img src="'+esc(store.store_logo_url)+'">' : '🍽';
      document.getElementById('sm-hero-img').innerHTML = store.hero_image_url ? '<img src="'+esc(store.hero_image_url)+'">' : '';
      const d = String(store.whatsapp_number||'').replace(/\D+/g,'');
      const wa = document.getElementById('sm-f-wa');
      if(d) wa.href = 'https://wa.me/'+d+'?text='+encodeURIComponent('Hai '+store.store_name+', saya ingin bertanya tentang menu.');
      else wa.classList.add('hidden');
    }
    function drawCats(){
      const el = document.getElementById('sm-cats');
      const items = [{s:'',n:'Semua'}, ...cats.map(c=>({s:c.slug,n:c.name}))];
      el.innerHTML = items.map(i=>'<button type="button" class="sm-pill'+(cat===i.s?' active':'')+'" data-c="'+esc(i.s)+'">'+esc(i.n)+'</button>').join('');
      el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cat=b.getAttribute('data-c');drawCats();drawMenu();});
    }
    function drawMenu(){
      const needle = q.trim().toLowerCase();
      const list = menu.filter(p=>(!cat || (p.category && p.category.slug===cat)) && (!needle || String(p.name||'').toLowerCase().includes(needle)));
      document.getElementById('sm-grid').innerHTML = list.map(p=>{
        const out = p.track_stock && (p.stock_qty==null || p.stock_qty<=0);
        const promo = p.compare_at_price_sen && p.compare_at_price_sen > p.price_sen;
        return '<article class="sm-card"><button type="button" class="sm-card-media" data-pd="'+esc(p.id)+'">'
          +(p.image_url?'<img src="'+esc(p.image_url)+'" loading="lazy">':'')
          +(out?'<span class="sm-badge out">Habis Hari Ini</span>':(promo?'<span class="sm-badge promo">Jimat</span>':''))
          +'</button><div class="sm-card-body"><button type="button" class="sm-card-title" data-pd="'+esc(p.id)+'">'+esc(p.name)+'</button>'
          +'<div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:6px;padding-top:6px"><span class="sm-price">'+fmt(p.price_sen)+'</span>'
          +'<button type="button" class="sm-add" data-add="'+esc(p.id)+'"'+(out?' disabled':'')+'>'+(out?'Habis':'+ Tambah')+'</button></div></div></article>';
      }).join('');
      document.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>openPd(b.getAttribute('data-pd')));
      document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{
        const p=menu.find(x=>x.id===b.getAttribute('data-add')); if(!p) return;
        if(Array.isArray(p.variants)&&p.variants.length) return openPd(p.id);
        cart.push({id:p.id,name:p.name,v:null,note:'',unit:unitOf(p,null),qty:1}); save();
      });
    }
    function openPd(id){
      const p=menu.find(x=>x.id===id); if(!p) return;
      const vars = Array.isArray(p.variants)?p.variants:[];
      let sel = vars.length?vars[0].label:null, qty=1, note='';
      const d=document.getElementById('sm-dlg-pd'), b=document.getElementById('sm-pd-body');
      const r=()=>{
        const u=unitOf(p,sel);
        b.innerHTML='<h2 style="font-size:20px;margin-bottom:8px">'+esc(p.name)+'</h2>'
          +'<div class="sm-price" style="font-size:20px;margin-bottom:8px">'+fmt(u)+'</div>'
          +(p.description?'<p style="font-size:13px;color:#6B7280">'+esc(p.description)+'</p>':'')
          +(vars.length?'<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0">'+vars.map(v=>'<button type="button" class="sm-pill'+(sel===v.label?' active':'')+'" data-v="'+esc(v.label)+'">'+esc(v.label)+'</button>').join('')+'</div>':'')
          +'<label style="font-size:12px;font-weight:700">Nota Masakan (pilihan)</label><input id="sm-n" class="sm-input" style="margin:4px 0 12px" placeholder="cth. Kurang pedas, asing kuah" value="'+esc(note)+'">'
          +'<button type="button" class="sm-btn-accent" style="width:100%" id="sm-pd-go">Tambah ke Pesanan — '+fmt(u*qty)+'</button>';
        b.querySelectorAll('[data-v]').forEach(x=>x.onclick=()=>{note=document.getElementById('sm-n').value;sel=x.getAttribute('data-v');r();});
        document.getElementById('sm-pd-go').onclick=()=>{note=document.getElementById('sm-n').value.trim();cart.push({id:p.id,name:p.name,v:sel,note,unit:u,qty});save();d.close();};
      };
      r(); d.showModal();
    }
    function openCart(){
      const d=document.getElementById('sm-dlg-cart'), b=document.getElementById('sm-cart-body');
      if(!cart.length){ b.innerHTML='<p style="text-align:center;padding:30px">Pesanan Anda Kosong.</p>'; d.showModal(); return; }
      const s=sub(), disc=coupon?Math.min(s,coupon.d):0;
      b.innerHTML=cart.map((it,i)=>'<div style="border:1px solid #E5E7EB;border-radius:10px;padding:10px;margin-bottom:8px;display:flex;justify-content:space-between;gap:8px"><div><strong>'+esc(it.name)+'</strong>'+(it.v?'<div style="font-size:11px;color:#6B7280">'+esc(it.v)+'</div>':'')+(it.note?'<div style="font-size:11px;color:#C2410C">Nota: '+esc(it.note)+'</div>':'')+'<div style="font-size:12px">× '+it.qty+'</div></div><div style="text-align:right"><strong>'+fmt(it.unit*it.qty)+'</strong><br><button type="button" data-del="'+i+'" style="background:none;border:0;color:#DC2626;cursor:pointer;font-size:11px">Padam</button></div></div>').join('')
        +'<div style="display:flex;gap:8px;margin:10px 0"><input id="sm-cp" class="sm-input" placeholder="Kod kupon" value="'+esc(coupon?coupon.c:'')+'"><button type="button" class="sm-btn-emerald" id="sm-cp-btn">Guna</button></div>'
        +'<div style="border-top:1px solid #E5E7EB;padding-top:10px;font-weight:800;display:flex;justify-content:space-between"><span>Jumlah Besar</span><span>'+fmt(Math.max(0,s-disc))+'</span></div>'
        +'<button type="button" class="sm-btn-accent" style="width:100%;margin-top:12px" id="sm-go-co">Teruskan ke Pesanan →</button>';
      b.querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>{cart.splice(Number(x.getAttribute('data-del')),1);save();openCart();});
      document.getElementById('sm-cp-btn').onclick=async()=>{
        const code=document.getElementById('sm-cp').value.trim().toUpperCase();
        const r=await fetch(API+'/api/public/stores/'+encodeURIComponent(SLUG)+'/coupons/validate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,subtotal_sen:s})});
        const j=await r.json(); coupon=(r.ok&&j.valid)?{c:j.code,d:j.discount_sen}:null; openCart();
      };
      document.getElementById('sm-go-co').onclick=()=>{d.close();openCo();};
      d.showModal();
    }
    function openCo(){
      const d=document.getElementById('sm-dlg-co'), b=document.getElementById('sm-co-body');
      let mode='takeaway', pay=store.whatsapp_order_enabled?'whatsapp':(store.payment_provider||'whatsapp');
      const r=()=>{
        const s=sub(), disc=coupon?Math.min(s,coupon.d):0, fee=(mode==='runner'?(store.shipping.west_my_sen||500):0);
        b.innerHTML='<form id="sm-co-f"><label style="font-size:12px;font-weight:700">Nama penuh *</label><input id="sm-nm" class="sm-input" required style="margin:4px 0 10px">'
          +'<label style="font-size:12px;font-weight:700">No. WhatsApp *</label><input id="sm-ph" class="sm-input" type="tel" required style="margin:4px 0 10px">'
          +'<div style="font-size:12px;font-weight:700;margin-bottom:6px">Cara Pesanan</div>'
          +'<label class="sm-radio'+(mode==='takeaway'?' sel':'')+'"><input type="radio" name="md" value="takeaway"'+(mode==='takeaway'?' checked':'')+'> Ambil Sendiri / Bungkus (Percuma)</label>'
          +'<label class="sm-radio'+(mode==='runner'?' sel':'')+'"><input type="radio" name="md" value="runner"'+(mode==='runner'?' checked':'')+'> Hantar ke Alamat / Runner ('+fmt(store.shipping.west_my_sen||500)+')</label>'
          +'<label class="sm-radio'+(mode==='dine_in'?' sel':'')+'"><input type="radio" name="md" value="dine_in"'+(mode==='dine_in'?' checked':'')+'> Makan di Kedai (No. Meja)</label>'
          +(mode==='runner'?'<textarea id="sm-ad" class="sm-textarea" placeholder="Alamat penghantaran" required style="margin-bottom:10px"></textarea>':(mode==='dine_in'?'<input id="sm-tb" class="sm-input" placeholder="No. Meja (cth. 08)" required style="margin-bottom:10px">':''))
          +'<div style="font-weight:800;margin:10px 0">Jumlah Besar: '+fmt(Math.max(0,s-disc+fee))+'</div>'
          +'<button type="submit" class="sm-btn-accent" style="width:100%">Hantar Pesanan Sekarang →</button></form>';
        b.querySelectorAll('input[name="md"]').forEach(x=>x.onchange=()=>{mode=x.value;r();});
        document.getElementById('sm-co-f').onsubmit=async(e)=>{
          e.preventDefault();
          const res=await fetch(API+'/api/public/stores/'+encodeURIComponent(SLUG)+'/orders',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({
            items:cart.map(it=>({product_id:it.id,quantity:it.qty,variant_label:noteJoin(it.v,it.note)})),
            customer_name:document.getElementById('sm-nm').value.trim(),
            customer_phone:document.getElementById('sm-ph').value.trim(),
            shipping_method:mode==='runner'?'west_my':'pickup',
            shipping_address:mode==='runner'?document.getElementById('sm-ad').value.trim():null,
            payment_method:pay,
            coupon_code:coupon?coupon.c:null,
            notes:mode==='dine_in'?'[Makan di Kedai · Meja '+(document.getElementById('sm-tb')?.value||'-')+']':(mode==='runner'?'[Runner]':'[Takeaway]')
          })});
          const j=await res.json();
          if(!res.ok){ alert(j.message||'Gagal menghantar pesanan.'); return; }
          cart=[]; coupon=null; save(); d.close();
          if(j.payment_url){ location.href=j.payment_url; return; }
          openOrd(j.order, j.whatsapp_url||null, Boolean(store.online_payment_enabled&&store.payment_provider));
        };
      };
      r(); d.showModal();
    }
    function openOrd(ord, waUrl, canRetry){
      const d=document.getElementById('sm-dlg-ord'), b=document.getElementById('sm-ord-body');
      if(!ord){
        document.getElementById('sm-ord-h').textContent='Semak Pesanan';
        b.innerHTML='<form id="sm-lk"><input id="sm-lo" class="sm-input" placeholder="No. Pesanan" required style="margin-bottom:8px"><input id="sm-lp" class="sm-input" placeholder="No. WhatsApp" required style="margin-bottom:10px"><button class="sm-btn-emerald" style="width:100%" type="submit">Semak Sekarang</button></form>';
        document.getElementById('sm-lk').onsubmit=async(e)=>{e.preventDefault();const r=await fetch(API+'/api/public/stores/'+encodeURIComponent(SLUG)+'/orders/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_number:document.getElementById('sm-lo').value,customer_phone:document.getElementById('sm-lp').value})});const j=await r.json();if(r.ok&&j.order) openOrd(j.order,null,Boolean(j.can_retry_payment)); else alert(j.message||'Tidak dijumpai');};
        d.showModal(); return;
      }
      const steps=['Menunggu Bayaran','Dibayar','Sedang Disediakan','Sedia Diambil / Dihantar','Selesai'];
      const map={pending_payment:0,paid:1,processing:2,shipped:3,completed:4}; const idx=map[ord.status]??0;
      document.getElementById('sm-ord-h').textContent='Status · #'+ord.order_number;
      b.innerHTML='<div class="sm-progress">'+steps.map((s,i)=>'<div class="'+(i<idx?'sm-done':(i===idx?'sm-curr':''))+'"><div class="sm-dot">'+(i<idx?'✓':(i+1))+'</div>'+esc(s)+'</div>').join('')+'</div>'
        +(ord.payment_status!=='paid'&&canRetry?'<button type="button" class="sm-btn-accent" style="width:100%;margin-bottom:10px" id="sm-rt">Cuba Bayar Semula (FPX) →</button>':'')
        +'<div style="font-weight:800;margin-bottom:10px">Jumlah Besar: '+fmt(ord.total_sen)+'</div>'
        +(waUrl?'<a href="'+esc(waUrl)+'" target="_blank" rel="noreferrer" class="sm-btn-emerald" style="width:100%">Hantar Pesanan ke WhatsApp →</a>':'');
      const rt=document.getElementById('sm-rt'); if(rt) rt.onclick=async()=>{const r=await fetch(API+'/api/public/stores/'+encodeURIComponent(SLUG)+'/orders/'+encodeURIComponent(ord.tracking_token)+'/retry-payment',{method:'POST'});const j=await r.json();if(j.payment_url) location.href=j.payment_url;};
      d.showModal();
    }
    document.getElementById('sm-q-d').oninput=(e)=>{q=e.target.value;drawMenu();};
    document.getElementById('sm-q-m').oninput=(e)=>{q=e.target.value;drawMenu();};
    document.getElementById('sm-open-cart').onclick=openCart;
    document.getElementById('sm-sticky').onclick=openCart;
    document.getElementById('sm-open-track').onclick=()=>openOrd(null,null,false);
    document.getElementById('sm-home-btn').onclick=()=>{cat='';q='';drawCats();drawMenu();window.scrollTo({top:0,behavior:'smooth'});};
    applyStore(); drawCats(); drawMenu(); updBar();
  })();
  </script>
</body>
</html>
HTML;
    }

    private function renderPixels(CommerceStore $store): string
    {
        $parts = [];
        $metaId = trim((string) ($store->meta_pixel_id ?? ''));
        if ($metaId !== '' && preg_match('/^[0-9]{6,25}$/', $metaId)) {
            $parts[] = "<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','{$metaId}');fbq('track','PageView');</script>";
        }
        $gaId = trim((string) ($store->ga4_measurement_id ?? ''));
        if ($gaId !== '' && preg_match('/^G-[A-Z0-9]{4,20}$/', $gaId)) {
            $parts[] = "<script async src=\"https://www.googletagmanager.com/gtag/js?id={$gaId}\"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','{$gaId}');</script>";
        }
        $ttId = trim((string) ($store->tiktok_pixel_id ?? ''));
        if ($ttId !== '' && preg_match('/^[A-Z0-9]{8,32}$/', $ttId)) {
            $parts[] = "<script>!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=['page','track','identify'];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var i='https://analytics.tiktok.com/i18n/pixel/events.js';var o=d.createElement('script');o.async=!0;o.src=i+'?sdkid='+e;var a=d.getElementsByTagName('script')[0];a.parentNode.insertBefore(o,a)};ttq.load('{$ttId}');ttq.page();}(window,document,'ttq');</script>";
        }

        return implode("\n  ", $parts);
    }
}
