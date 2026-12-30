<?php

namespace App\Services\StayLoka;

use App\Models\StayLoka\StayLokaProperty;

final class StayLokaStorefrontRenderer
{
    public const TEMPLATE_ID = 'stayloka';
    public const TEMPLATE_VERSION = '1.0';

    public function renderHtml(StayLokaProperty $property, string $slug, string $apiBaseUrl): string
    {
        $apiBase = rtrim($apiBaseUrl, '/');
        $name = trim($property->property_name ?: 'StayLoka');
        $primary = preg_match('/^#[0-9A-Fa-f]{6}$/', (string) $property->primary_color)
            ? strtoupper((string) $property->primary_color)
            : '#075B46';
        $heroTitle = trim((string) ($property->hero_title ?: 'Percutian Tenang, Kenangan Indah'));
        $heroSubtitle = trim((string) ($property->hero_subtitle ?: 'Homestay & chalet selesa di tengah alam semula jadi Malaysia.'));
        $escapedName = htmlspecialchars($name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $escapedSubtitle = htmlspecialchars($heroSubtitle, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        $units = $property->units()
            ->where('is_active', true)
            ->with('seasonalRates:id,unit_id,label,start_date,end_date,nightly_rate_sen')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $bootstrap = [
            'template_id' => self::TEMPLATE_ID,
            'template_version' => self::TEMPLATE_VERSION,
            'apiBase' => $apiBase,
            'slug' => $slug,
            'property' => [
                'property_name' => $name,
                'primary_color' => $primary,
                'hero_title' => $heroTitle,
                'hero_subtitle' => $heroSubtitle,
                'hero_image_url' => $property->hero_image_url,
                'address' => $property->address,
                'operating_hours' => $property->operating_hours ?: '8.00 pagi – 10.00 malam',
                'whatsapp_number' => $property->whatsapp_number,
                'whatsapp_booking_enabled' => $property->whatsapp_booking_enabled && filled($property->whatsapp_number),
                'online_payment_enabled' => $property->online_payment_enabled && $property->hasPaymentCredentials(),
                'payment_provider' => $property->online_payment_enabled && $property->hasPaymentCredentials() ? $property->payment_provider : null,
                'deposit_percent' => (int) $property->deposit_percent,
                'weekend_days' => $property->weekendDays(),
                'check_in_time' => $property->check_in_time ?: '15:00',
                'check_out_time' => $property->check_out_time ?: '12:00',
                'cancellation_policy' => $property->cancellation_policy,
            ],
            'units' => $units->map(static fn ($u): array => [
                'id' => $u->id,
                'name' => $u->name,
                'unit_type' => $u->unit_type,
                'description' => $u->description,
                'bedrooms' => $u->bedrooms,
                'max_guests' => $u->max_guests,
                'amenities' => $u->amenities_json ?? [],
                'image_url' => $u->image_url,
                'gallery_urls' => $u->gallery_urls ?? [],
                'weekday_rate_sen' => (int) $u->weekday_rate_sen,
                'weekend_rate_sen' => (int) $u->weekend_rate_sen,
                'cleaning_fee_sen' => (int) $u->cleaning_fee_sen,
                'min_nights' => (int) $u->min_nights,
                'seasonal_rates' => $u->seasonalRates->map(static fn ($sr): array => [
                    'label' => $sr->label,
                    'start_date' => $sr->start_date->toDateString(),
                    'end_date' => $sr->end_date->toDateString(),
                    'nightly_rate_sen' => (int) $sr->nightly_rate_sen,
                ])->values()->all(),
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
  <title>{$escapedName} — Tempahan Homestay &amp; Chalet</title>
  <meta name="description" content="{$escapedSubtitle}">
  <meta name="gosme-template" content="stayloka">
  <meta name="gosme-template-version" content="1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root { --sl-primary: {$primary}; --sl-accent: #C94F24; --sl-cream: #FFF7ED; --sl-text: #17211D; --sl-muted: #66736D; --sl-border: #E5E7EB; }
    *, *::before, *::after { box-sizing: border-box; }
    body { margin:0; font-family:'Inter',system-ui,sans-serif; color:var(--sl-text); background:#fff; }
    h1,h2,h3 { font-family:'Plus Jakarta Sans','Inter',sans-serif; margin:0; }
    .c { max-width:1200px; margin:0 auto; padding:0 16px; }
    .hd { position:sticky; top:0; z-index:40; background:var(--sl-primary); color:#fff; padding:12px 0; }
    .hd-in { display:flex; align-items:center; justify-content:space-between; gap:12px; }
    .btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; border:0; border-radius:999px; height:40px; padding:0 18px; font-weight:700; font-size:13px; cursor:pointer; text-decoration:none; }
    .btn-a { background:var(--sl-accent); color:#fff; }
    .btn-p { background:var(--sl-primary); color:#fff; }
    .hero { position:relative; min-height:360px; display:flex; align-items:center; background:#073b2d; color:#fff; overflow:hidden; }
    .hero img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; opacity:.58; }
    .hero-c { position:relative; z-index:1; max-width:600px; padding:40px 0; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:18px; margin:24px 0 48px; }
    .card { border:1px solid var(--sl-border); border-radius:16px; overflow:hidden; background:#fff; box-shadow:0 4px 12px rgba(0,0,0,.06); display:flex; flex-direction:column; }
    .card img { width:100%; aspect-ratio:4/3; object-fit:cover; display:block; }
    .card-b { padding:14px; display:flex; flex-direction:column; gap:6px; flex:1; }
    .price { font-family:'Plus Jakarta Sans',sans-serif; font-weight:800; color:var(--sl-accent); font-size:18px; }
    dialog:modal { margin:auto; overscroll-behavior:contain; border:0; border-radius:16px; padding:0; width:min(760px,96vw); max-height:92dvh; overflow:auto; box-shadow:0 14px 40px rgba(0,0,0,.22); }
    dialog::backdrop { background:rgba(15,23,42,.55); }
    .dlg-h { display:flex; align-items:center; justify-content:space-between; padding:14px 18px; border-bottom:1px solid var(--sl-border); }
    .dlg-b { padding:18px; }
    .inp { width:100%; border:1px solid var(--sl-border); border-radius:8px; padding:9px 12px; font-size:14px; }
    .ft { background:var(--sl-primary); color:#ecfdf5; padding:28px 0; margin-top:40px; font-size:13px; }
    .wa-btn { display:inline-flex; align-items:center; gap:6px; background:#fff; color:var(--sl-primary); padding:8px 16px; border-radius:999px; font-weight:800; text-decoration:none; }
  </style>
</head>
<body>
  <header class="hd"><div class="c hd-in"><strong>{$escapedName}</strong><div style="display:flex;gap:8px"><button type="button" class="btn" style="background:rgba(255,255,255,.15);color:#fff" id="sl-trk">Semak Tempahan</button><a href="#units" class="btn btn-a">Tempah Sekarang</a></div></div></header>
  <section class="hero"><img id="sl-himg" alt=""><div class="c hero-c"><h1 style="font-size:clamp(28px,4vw,44px);font-weight:800;line-height:1.1" id="sl-ht"></h1><p style="margin:12px 0 0;font-size:15px;opacity:.92" id="sl-hs"></p></div></section>
  <main class="c" id="units"><h2 style="margin-top:32px;font-size:24px;font-weight:800">Pilihan Penginapan</h2><div class="grid" id="sl-grid"></div></main>
  <footer class="ft"><div class="c" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px"><div><strong>{$escapedName}</strong><p id="sl-addr" style="margin:6px 0 0;opacity:.85"></p></div><div><a class="wa-btn" id="sl-wa" target="_blank" rel="noreferrer">WhatsApp Sekarang</a></div></div></footer>
  <dialog id="sl-dlg" closedby="any"><div class="dlg-h"><strong id="sl-dlg-t">Tempah Unit</strong><button type="button" onclick="document.getElementById('sl-dlg').close()" style="border:0;background:none;font-size:20px;cursor:pointer">×</button></div><div class="dlg-b" id="sl-dlg-b"></div></dialog>
  <script id="sl-boot" type="application/json">{$bootJson}</script>
  <script>
  (function(){
    const B = JSON.parse(document.getElementById('sl-boot').textContent);
    const P = B.property, API = B.apiBase, SLUG = B.slug;
    const fmt = (s) => 'RM' + (Math.round(s||0)/100).toFixed(2);
    document.getElementById('sl-ht').textContent = P.hero_title;
    document.getElementById('sl-hs').textContent = P.hero_subtitle;
    document.getElementById('sl-addr').textContent = P.address || '';
    if (P.hero_image_url) document.getElementById('sl-himg').src = P.hero_image_url;
    const waDigits = String(P.whatsapp_number||'').replace(/\D+/g,'');
    if (waDigits) document.getElementById('sl-wa').href = 'https://wa.me/' + (waDigits.startsWith('0')?'6'+waDigits:waDigits);
    const grid = document.getElementById('sl-grid');
    grid.innerHTML = (B.units||[]).map((u) => '<article class="card">' + (u.image_url ? '<img src="'+u.image_url+'" alt="'+u.name+'">' : '') + '<div class="card-b"><small style="font-weight:700;color:var(--sl-primary)">'+u.unit_type+'</small><h3>'+u.name+'</h3><p style="margin:0;font-size:13px;color:var(--sl-muted)">'+(u.description||'')+'</p><div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;padding-top:10px"><div><small style="display:block;color:var(--sl-muted)">Daripada</small><span class="price">'+fmt(u.weekday_rate_sen)+'/malam</span></div><button type="button" class="btn btn-p" data-u="'+u.id+'">Semak Kekosongan →</button></div></div></article>').join('');
    const dlg = document.getElementById('sl-dlg'), dlgB = document.getElementById('sl-dlg-b'), dlgT = document.getElementById('sl-dlg-t');
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-u]'); if (!btn) return;
      const u = B.units.find(x => x.id === btn.dataset.u); if (!u) return;
      dlgT.textContent = u.name;
      dlgB.innerHTML = '<form id="sl-f" style="display:grid;gap:10px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label>Check-in<input class="inp" type="date" name="in" required></label><label>Check-out<input class="inp" type="date" name="out" required></label></div><label>Nama Penuh<input class="inp" name="name" required></label><label>No. WhatsApp<input class="inp" name="phone" required></label><label>Bil. Tetamu<input class="inp" type="number" name="guests" min="1" max="'+u.max_guests+'" value="2" required></label><div id="sl-q" style="background:var(--sl-cream);padding:12px;border-radius:10px;font-size:13px">Pilih tarikh untuk mengira harga & deposit ('+P.deposit_percent+'%).</div><label style="font-size:12px"><input type="checkbox" name="ok" required> Saya bersetuju dengan polisi tempahan.</label><button class="btn btn-a" type="submit">Buat Tempahan Sekarang →</button></form>';
      const f = document.getElementById('sl-f'), qBox = document.getElementById('sl-q');
      const recalc = async () => {
        if (!f.in.value || !f.out.value) return;
        const r = await fetch(API + '/api/public/stayloka/' + encodeURIComponent(SLUG) + '/quote', { method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body: JSON.stringify({ unit_id:u.id, check_in_date:f.in.value, check_out_date:f.out.value, guests_count:Number(f.guests.value||1) }) });
        const j = await r.json();
        qBox.textContent = r.ok ? (j.nights_count + ' malam · Jumlah ' + fmt(j.total_sen) + ' · Deposit (' + j.deposit_percent + '%) ' + fmt(j.deposit_sen)) : (j.message || 'Tarikh tidak sah.');
      };
      f.in.addEventListener('change', recalc); f.out.addEventListener('change', recalc); f.guests.addEventListener('change', recalc);
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const pm = P.online_payment_enabled && P.payment_provider ? P.payment_provider : 'whatsapp';
        const r = await fetch(API + '/api/public/stayloka/' + encodeURIComponent(SLUG) + '/bookings', { method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body: JSON.stringify({ unit_id:u.id, guest_name:f.name.value, guest_phone:f.phone.value, adults_count:Number(f.guests.value||1), children_count:0, check_in_date:f.in.value, check_out_date:f.out.value, payment_method:pm, policy_accepted:f.ok.checked, return_url:location.href.split('?')[0] }) });
        const j = await r.json();
        if (!r.ok) { alert(j.message || 'Gagal mencipta tempahan.'); return; }
        if (j.payment_url) { location.href = j.payment_url; return; }
        dlgB.innerHTML = '<div style="background:var(--sl-cream);padding:16px;border-radius:12px"><strong>Tempahan Diterima: ' + j.booking.booking_number + '</strong><p>Jumlah: '+fmt(j.booking.total_sen)+' · Deposit: '+fmt(j.booking.deposit_sen)+'</p>' + (j.whatsapp_url ? '<a class="btn btn-p" target="_blank" href="'+j.whatsapp_url+'">Dapatkan Lokasi Google Maps via WhatsApp →</a>' : '') + '</div>';
      });
      dlg.showModal();
    });
    document.getElementById('sl-trk').addEventListener('click', () => {
      dlgT.textContent = 'Semak Tempahan';
      dlgB.innerHTML = '<form id="sl-lf" style="display:grid;gap:10px"><input class="inp" name="no" placeholder="No. Tempahan (cth. STY-...)" required><input class="inp" name="ph" placeholder="No. WhatsApp" required><button class="btn btn-p" type="submit">Semak Sekarang</button></form><div id="sl-lr" style="margin-top:12px"></div>';
      document.getElementById('sl-lf').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const r = await fetch(API + '/api/public/stayloka/' + encodeURIComponent(SLUG) + '/lookup', { method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body: JSON.stringify({ booking_number:ev.target.no.value, guest_phone:ev.target.ph.value }) });
        const j = await r.json();
        document.getElementById('sl-lr').textContent = r.ok ? (j.booking.booking_number + ' · ' + j.booking.unit_name + ' · Status: ' + j.booking.status + ' · Deposit: ' + fmt(j.booking.deposit_sen)) : (j.message || 'Tidak ditemui.');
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
