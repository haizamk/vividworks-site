<?php

namespace App\Services\ServisLoka;

use App\Models\ServisLoka\ServisLokaBusiness;

final class ServisLokaStorefrontRenderer
{
    public const TEMPLATE_ID = 'servisloka-aircond';
    public const TEMPLATE_VERSION = '1.0';

    public function renderHtml(ServisLokaBusiness $business, string $slug, string $apiBaseUrl): string
    {
        $apiBase = rtrim($apiBaseUrl, '/');
        $name = trim($business->business_name ?: 'ServisLoka Aircond');
        $primary = preg_match('/^#[0-9A-Fa-f]{6}$/', (string) $business->primary_color)
            ? strtoupper((string) $business->primary_color)
            : '#0E746D';
        $heroTitle = trim((string) ($business->hero_title ?: 'Servis Aircond Tanpa Pening Kepala'));
        $heroSubtitle = trim((string) ($business->hero_subtitle ?: 'Tempah servis dan pembaikan aircond dengan mudah. Kami uruskan selebihnya.'));
        $escapedName = htmlspecialchars($name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $escapedSubtitle = htmlspecialchars($heroSubtitle, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        $packages = $business->packages()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $slots = $business->timeSlots()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('start_time')
            ->get();

        $bootstrap = [
            'template_id' => self::TEMPLATE_ID,
            'template_version' => self::TEMPLATE_VERSION,
            'apiBase' => $apiBase,
            'slug' => $slug,
            'business' => [
                'business_name' => $name,
                'primary_color' => $primary,
                'hero_title' => $heroTitle,
                'hero_subtitle' => $heroSubtitle,
                'hero_image_url' => $business->hero_image_url,
                'phone' => $business->phone ?: $business->whatsapp_number,
                'email' => $business->email,
                'whatsapp_number' => $business->whatsapp_number,
                'operating_days' => $business->operating_days ?: 'Isnin – Sabtu',
                'operating_hours' => $business->operating_hours ?: '9.00 pagi – 6.00 petang',
                'service_areas' => $business->service_areas ?: 'Kajang, Bangi, Putrajaya, Semenyih dan kawasan sekitar',
                'online_payment_enabled' => $business->online_payment_enabled && $business->hasPaymentCredentials(),
                'payment_provider' => $business->online_payment_enabled && $business->hasPaymentCredentials() ? $business->payment_provider : null,
            ],
            'packages' => $packages->map(static fn ($p): array => [
                'id' => $p->id,
                'category' => $p->category,
                'name' => $p->name,
                'description' => $p->description,
                'image_url' => $p->image_url,
                'price_type' => $p->price_type,
                'base_price_sen' => (int) $p->base_price_sen,
                'price_unit_label' => $p->price_unit_label ?: '/unit',
                'included_items' => $p->included_items_json ?? [],
                'confirmation_mode' => $p->confirmation_mode,
                'payment_mode' => $p->payment_mode,
                'is_popular' => (bool) $p->is_popular,
            ])->values()->all(),
            'slots' => $slots->map(static fn ($s): array => [
                'id' => $s->id,
                'label' => $s->label,
                'capacity' => (int) $s->capacity,
            ])->values()->all(),
        ];

        $bootJson = json_encode(
            $bootstrap,
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
        );

        return <<<HTML
<!doctype html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{$escapedName} — Tempahan Servis &amp; Pembaikan Aircond</title>
  <meta name="description" content="{$escapedSubtitle}">
  <meta name="gosme-template" content="servisloka-aircond">
  <meta name="gosme-template-version" content="1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root { --sv-p: {$primary}; --sv-navy: #0F2D3A; --sv-ice: #E6F4F3; --sv-muted: #52656D; --sv-border: #D9E6E5; }
    *, *::before, *::after { box-sizing: border-box; }
    body { margin:0; font-family:'Inter',system-ui,sans-serif; color:var(--sv-navy); background:#fff; }
    h1,h2,h3 { font-family:'Plus Jakarta Sans','Inter',sans-serif; margin:0; }
    .c { max-width:1180px; margin:0 auto; padding:0 16px; }
    .hd { position:sticky; top:0; z-index:40; background:#fff; border-bottom:1px solid var(--sv-border); }
    .hd-in { display:flex; align-items:center; justify-content:space-between; height:64px; gap:12px; }
    .btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; border:0; border-radius:10px; height:42px; padding:0 18px; font-weight:700; font-size:13px; cursor:pointer; text-decoration:none; }
    .btn-p { background:var(--sv-p); color:#fff; }
    .btn-o { background:#fff; color:var(--sv-navy); border:1px solid var(--sv-border); }
    .hero { background:linear-gradient(110deg, #F2F9F9 0%, #E6F4F3 100%); padding:48px 0; }
    .hero-g { display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:28px; align-items:center; }
    .hero img { width:100%; border-radius:16px; aspect-ratio:16/10; object-fit:cover; display:block; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:16px; margin:20px 0 40px; }
    .card { border:1px solid var(--sv-border); border-radius:14px; padding:18px; background:#fff; display:flex; flex-direction:column; gap:10px; }
    .price { font-family:'Plus Jakarta Sans',sans-serif; font-weight:800; font-size:28px; color:var(--sv-navy); }
    dialog:modal { margin:auto; overscroll-behavior:contain; border:0; border-radius:16px; padding:0; width:min(640px,96vw); max-height:92dvh; overflow:auto; box-shadow:0 16px 40px rgba(15,45,58,.24); }
    dialog::backdrop { background:rgba(15,45,58,.55); }
    .inp { width:100%; border:1px solid var(--sv-border); border-radius:8px; padding:9px 12px; font-size:14px; }
    .ft { background:var(--sv-navy); color:#E6F4F3; padding:32px 0; margin-top:44px; font-size:13px; }
  </style>
</head>
<body>
  <header class="hd"><div class="c hd-in"><strong>{$escapedName}</strong><div style="display:flex;gap:8px"><button type="button" class="btn btn-o" id="sv-trk">Semak Status</button><button type="button" class="btn btn-p" id="sv-book">Tempah Servis →</button></div></div></header>
  <section class="hero"><div class="c hero-g"><div><h1 style="font-size:clamp(30px,4vw,46px);font-weight:800;line-height:1.1" id="sv-ht"></h1><p style="margin:12px 0 20px;font-size:15px;color:var(--sv-muted)" id="sv-hs"></p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn btn-p" id="sv-book2">Tempah Servis →</button><a href="#pakej" class="btn btn-o">Lihat Pakej</a></div></div><div><img id="sv-himg" alt="{$escapedName}"></div></div></section>
  <main class="c" id="pakej"><h2 style="margin-top:34px;font-size:26px;font-weight:800">Pakej Servis Pilihan</h2><div class="grid" id="sv-grid"></div></main>
  <footer class="ft"><div class="c" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px"><div><strong>{$escapedName}</strong><p id="sv-area" style="margin:6px 0 0;opacity:.85"></p></div><div><p id="sv-hrs" style="margin:0;opacity:.85"></p></div></div></footer>
  <dialog id="sv-dlg" closedby="any"><div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid var(--sv-border)"><strong id="sv-dt">Tempah Servis</strong><button type="button" onclick="document.getElementById('sv-dlg').close()" style="border:0;background:none;font-size:20px;cursor:pointer">×</button></div><div style="padding:18px" id="sv-db"></div></dialog>
  <script id="sv-boot" type="application/json">{$bootJson}</script>
  <script>
  (function(){
    const B = JSON.parse(document.getElementById('sv-boot').textContent);
    const Z = B.business, API = B.apiBase, SLUG = B.slug;
    const fmt = (s) => 'RM' + (Math.round(s||0)/100).toFixed(2);
    document.getElementById('sv-ht').textContent = Z.hero_title;
    document.getElementById('sv-hs').textContent = Z.hero_subtitle;
    document.getElementById('sv-area').textContent = Z.service_areas;
    document.getElementById('sv-hrs').textContent = Z.operating_days + ' · ' + Z.operating_hours;
    if (Z.hero_image_url) document.getElementById('sv-himg').src = Z.hero_image_url;
    document.getElementById('sv-grid').innerHTML = (B.packages||[]).map(p => '<article class="card"><h3>'+p.name+'</h3><p style="margin:0;font-size:13px;color:var(--sv-muted)">'+(p.description||'')+'</p><div class="price">'+fmt(p.base_price_sen)+'<small style="font-size:13px;color:var(--sv-muted)"> '+(p.price_unit_label||'/unit')+'</small></div><button type="button" class="btn btn-p" data-p="'+p.id+'" style="margin-top:auto">Pilih Pakej</button></article>').join('');
    const dlg = document.getElementById('sv-dlg'), dt = document.getElementById('sv-dt'), db = document.getElementById('sv-db');
    const openBook = (pkgId) => {
      dt.textContent = 'Tempah Servis Aircond';
      const opts = (B.packages||[]).map(p => '<option value="'+p.id+'"'+(p.id===pkgId?' selected':'')+'>'+p.name+' ('+fmt(p.base_price_sen)+')</option>').join('');
      const sopts = (B.slots||[]).map(s => '<option value="'+s.id+'">'+s.label+'</option>').join('');
      db.innerHTML = '<form id="sv-f" style="display:grid;gap:10px"><label>Pakej<select class="inp" name="package_id">'+opts+'</select></label><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label>Tarikh<input class="inp" type="date" name="preferred_date" required></label><label>Slot Masa<select class="inp" name="time_slot_id">'+sopts+'</select></label></div><label>Nama<input class="inp" name="customer_name" required></label><label>No. WhatsApp<input class="inp" name="customer_phone" required></label><label>Alamat Servis<textarea class="inp" name="service_address" rows="2" required></textarea></label><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label>Poskod<input class="inp" name="postcode"></label><label>Kawasan<input class="inp" name="area"></label></div><label>Bil. Unit<input class="inp" type="number" name="unit_count" min="1" max="20" value="1"></label><button class="btn btn-p" type="submit">Hantar Tempahan →</button></form>';
      document.getElementById('sv-f').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const fd = Object.fromEntries(new FormData(ev.target).entries());
        fd.unit_count = Number(fd.unit_count||1);
        const r = await fetch(API + '/api/public/servisloka/' + encodeURIComponent(SLUG) + '/bookings', { method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body: JSON.stringify(fd) });
        const j = await r.json();
        if (!r.ok) { alert(j.message || 'Gagal menghantar tempahan.'); return; }
        if (j.payment_url) { location.href = j.payment_url; return; }
        db.innerHTML = '<div style="background:var(--sv-ice);padding:16px;border-radius:12px"><strong>Tempahan Diterima: '+j.booking.booking_number+'</strong><p>Status: '+j.booking.status_label+'</p>'+(j.whatsapp_url ? '<a class="btn btn-p" target="_blank" href="'+j.whatsapp_url+'">Hantar via WhatsApp →</a>' : '')+'</div>';
      });
      dlg.showModal();
    };
    document.getElementById('sv-book').addEventListener('click', () => openBook());
    document.getElementById('sv-book2').addEventListener('click', () => openBook());
    document.getElementById('sv-grid').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) openBook(b.dataset.p); });
    document.getElementById('sv-trk').addEventListener('click', () => {
      dt.textContent = 'Semak Status Tempahan';
      db.innerHTML = '<form id="sv-lf" style="display:grid;gap:10px"><input class="inp" name="booking_number" placeholder="No. Rujukan (cth. SLK-...)" required><input class="inp" name="customer_phone" placeholder="No. WhatsApp" required><button class="btn btn-p" type="submit">Semak Sekarang</button></form><div id="sv-lr" style="margin-top:12px"></div>';
      document.getElementById('sv-lf').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const fd = Object.fromEntries(new FormData(ev.target).entries());
        const r = await fetch(API + '/api/public/servisloka/' + encodeURIComponent(SLUG) + '/lookup', { method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body: JSON.stringify(fd) });
        const j = await r.json();
        document.getElementById('sv-lr').textContent = r.ok ? (j.booking.booking_number + ' · ' + j.booking.status_label + ' · ' + j.booking.masked_address) : (j.message || 'Tidak ditemui.');
      });
      dlg.showModal();
    });
  })();
  </script>
</body>
</html>
HTML;
    }
}
