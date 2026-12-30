<?php

namespace App\Services\Commerce;

use App\Models\Commerce\CommerceStore;

final class KedaiModenStorefrontRenderer
{
    public const TEMPLATE_ID = 'kedai-moden';
    public const TEMPLATE_VERSION = '1.0';

    public function renderHtml(CommerceStore $store, string $slug, string $apiBaseUrl): string
    {
        $apiBase = rtrim($apiBaseUrl, '/');
        $storeName = trim($store->store_name ?: 'Kedai Online');
        $primaryColor = preg_match('/^#[0-9A-Fa-f]{6}$/', (string) $store->primary_color)
            ? strtoupper((string) $store->primary_color)
            : '#0F6B54';
        $heroTitle = trim((string) ($store->hero_title ?: 'Barangan Runcit Segar, Terus ke Dapur Anda'));
        $heroSubtitle = trim((string) ($store->hero_subtitle ?: 'Keperluan dapur dan barangan harian berkualiti untuk seisi keluarga.'));
        $heroImage = trim((string) ($store->hero_image_url ?: ''));
        $logoUrl = trim((string) ($store->store_logo_url ?: ''));
        $operatingHours = trim((string) ($store->operating_hours ?: 'Isnin – Sabtu, 9.00 pagi – 6.00 petang'));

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
  <title>{$escapedName} — Kedai Online</title>
  <meta name="description" content="{$escapedSubtitle}">
  <meta name="gosme-template" content="kedai-moden">
  <meta name="gosme-template-version" content="1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  {$pixelHead}
  <style>
    :root {
      --km-primary: {$primaryColor};
      --km-primary-hover: color-mix(in srgb, var(--km-primary) 82%, #000);
      --km-primary-light: color-mix(in srgb, var(--km-primary) 11%, #fff);
      --km-bg: #FFFFFF;
      --km-surface: #F8F9FA;
      --km-text: #111827;
      --km-text-secondary: #64748B;
      --km-border: #E5E7EB;
      --km-danger: #DC2626;
      --km-warning: #F59E0B;
      --km-success: #16A34A;
      --km-muted: #9CA3AF;
      --km-r-sm: 6px;
      --km-r-md: 10px;
      --km-r-lg: 14px;
      --km-r-xl: 18px;
      --km-r-pill: 999px;
      --km-shadow-card: 0 2px 10px rgba(0, 0, 0, 0.05);
      --km-shadow-drawer: 0 8px 32px rgba(0, 0, 0, 0.12);
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
    }
    body {
      margin: 0;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      color: var(--km-text);
      background: var(--km-bg);
      -webkit-font-smoothing: antialiased;
      padding-bottom: 84px;
    }
    @media (min-width: 768px) { body { padding-bottom: 0; } }
    h1, h2, h3, .km-heading { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; margin: 0; }
    button, input, select, textarea { font-family: inherit; }
    button { cursor: pointer; }
    .km-container { width: 100%; max-width: 1280px; margin: 0 auto; padding: 0 16px; }
    @media (min-width: 1024px) { .km-container { padding: 0 24px; } }
    .km-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

    /* Header */
    .km-header { position: sticky; top: 0; z-index: 40; background: #fff; border-bottom: 1px solid var(--km-border); }
    .km-header-row { display: flex; align-items: center; gap: 12px; height: 64px; }
    .km-brand { display: flex; align-items: center; gap: 8px; background: none; border: 0; padding: 0; text-align: left; flex-shrink: 0; color: var(--km-text); }
    .km-brand-mark { width: 32px; height: 32px; border-radius: var(--km-r-md); background: var(--km-primary-light); color: var(--km-primary); display: grid; place-items: center; overflow: hidden; font-weight: 800; font-size: 14px; }
    .km-brand-mark img { width: 100%; height: 100%; object-fit: cover; }
    .km-brand-name { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; font-size: 16px; letter-spacing: -0.02em; text-transform: uppercase; max-width: 190px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .km-search { position: relative; flex: 1; max-width: 440px; margin: 0 auto; display: none; }
    @media (min-width: 768px) { .km-search { display: block; } }
    .km-search-mobile { padding: 0 16px 12px; }
    @media (min-width: 768px) { .km-search-mobile { display: none; } }
    .km-search input, .km-search-mobile input { width: 100%; height: 40px; border-radius: var(--km-r-pill); border: 1px solid var(--km-border); background: var(--km-surface); padding: 0 16px 0 38px; font-size: 14px; color: var(--km-text); outline: none; }
    .km-search input:focus, .km-search-mobile input:focus { border-color: var(--km-primary); background: #fff; }
    .km-search-icon { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: var(--km-text-secondary); pointer-events: none; font-size: 14px; }
    .km-header-actions { display: flex; align-items: center; gap: 8px; margin-left: auto; }
    .km-btn-ghost { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 12px; border-radius: var(--km-r-pill); border: 1px solid var(--km-border); background: #fff; color: var(--km-text); font-size: 13px; font-weight: 600; white-space: nowrap; }
    .km-btn-ghost:hover { border-color: var(--km-primary); color: var(--km-primary); }
    .km-btn-ghost span.lbl { display: none; }
    @media (min-width: 640px) { .km-btn-ghost span.lbl { display: inline; } }
    .km-cart-btn { position: relative; width: 40px; height: 40px; border-radius: var(--km-r-pill); border: 1px solid var(--km-border); background: #fff; display: grid; place-items: center; color: var(--km-text); }
    .km-cart-btn:hover { border-color: var(--km-primary); color: var(--km-primary); }
    .km-badge-count { position: absolute; top: -4px; right: -4px; min-width: 19px; height: 19px; padding: 0 5px; border-radius: 999px; background: var(--km-danger); color: #fff; font-size: 11px; font-weight: 700; display: grid; place-items: center; }
    .km-subnav { display: none; border-top: 1px solid #F1F5F9; background: #fff; }
    @media (min-width: 768px) { .km-subnav { display: block; } }
    .km-subnav-row { display: flex; align-items: center; gap: 24px; height: 40px; font-size: 13px; font-weight: 600; color: var(--km-text-secondary); }
    .km-subnav-row a, .km-subnav-row button { background: none; border: 0; color: inherit; text-decoration: none; padding: 0; font-size: 13px; font-weight: 600; }
    .km-subnav-row a:hover, .km-subnav-row button:hover { color: var(--km-primary); }

    /* Hero */
    .km-hero { margin-top: 16px; border-radius: var(--km-r-xl); overflow: hidden; background: linear-gradient(110deg, var(--km-primary-light) 0%, #FFFFFF 55%, var(--km-primary-light) 100%); border: 1px solid var(--km-border); display: grid; grid-template-columns: 1fr; min-height: 220px; }
    @media (min-width: 768px) { .km-hero { grid-template-columns: 1.05fr 1fr; min-height: 270px; margin-top: 20px; } }
    .km-hero-copy { padding: 28px 24px; display: flex; flex-direction: column; justify-content: center; gap: 12px; }
    @media (min-width: 768px) { .km-hero-copy { padding: 40px 44px; } }
    .km-hero h1 { font-size: clamp(27px, 4vw, 42px); font-weight: 800; line-height: 1.1; letter-spacing: -0.025em; color: var(--km-primary); }
    .km-hero p { margin: 0; font-size: 15px; line-height: 1.5; color: var(--km-text-secondary); max-width: 440px; }
    .km-btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 42px; padding: 0 22px; border-radius: var(--km-r-pill); border: 0; background: var(--km-primary); color: #fff; font-size: 14px; font-weight: 700; transition: background 0.15s; width: fit-content; }
    .km-btn-primary:hover { background: var(--km-primary-hover); }
    .km-btn-primary:disabled { background: var(--km-muted); cursor: not-allowed; }
    .km-hero-media { position: relative; min-height: 180px; background: var(--km-surface); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .km-hero-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .km-hero-fallback { width: 100%; height: 100%; display: grid; place-items: center; color: var(--km-primary); background: var(--km-primary-light); font-weight: 700; font-size: 14px; }

    /* Trust Bar */
    .km-trust { margin: 16px 0; padding: 12px 16px; background: var(--km-surface); border: 1px solid var(--km-border); border-radius: var(--km-r-lg); display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; text-align: center; }
    .km-trust-item { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: 11px; font-weight: 600; color: var(--km-text); }
    @media (min-width: 768px) { .km-trust-item { flex-direction: row; gap: 8px; font-size: 13px; } }
    .km-trust-ico { color: var(--km-primary); font-size: 16px; }

    /* Filters */
    .km-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin: 20px 0 16px; }
    .km-pills { display: flex; align-items: center; gap: 8px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; max-width: 100%; }
    .km-pills::-webkit-scrollbar { display: none; }
    .km-pill { flex-shrink: 0; height: 36px; padding: 0 14px; border-radius: var(--km-r-pill); border: 1px solid var(--km-border); background: #fff; color: var(--km-text); font-size: 13px; font-weight: 600; white-space: nowrap; }
    .km-pill.active { background: var(--km-primary); border-color: var(--km-primary); color: #fff; }
    .km-sort { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--km-text-secondary); }
    .km-sort select { height: 36px; border-radius: var(--km-r-md); border: 1px solid var(--km-border); background: #fff; padding: 0 10px; font-size: 13px; color: var(--km-text); }

    /* Product Grid: 4 desktop / 3 tablet / 2 mobile */
    .km-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    @media (min-width: 768px) { .km-grid { grid-template-columns: repeat(3, 1fr); gap: 16px; } }
    @media (min-width: 1024px) { .km-grid { grid-template-columns: repeat(4, 1fr); gap: 18px; } }
    .km-card { background: #fff; border: 1px solid var(--km-border); border-radius: var(--km-r-lg); overflow: hidden; box-shadow: var(--km-shadow-card); display: flex; flex-direction: column; transition: transform 0.15s, box-shadow 0.15s; }
    .km-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0, 0, 0, 0.07); }
    .km-card-media { position: relative; aspect-ratio: 4 / 3; background: var(--km-surface); overflow: hidden; border: 0; padding: 0; width: 100%; display: block; }
    .km-card-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .km-disc-badge { position: absolute; top: 8px; left: 8px; background: var(--km-danger); color: #fff; border-radius: var(--km-r-pill); padding: 3px 8px; font-size: 11px; font-weight: 800; }
    .km-stock-pill { position: absolute; bottom: 8px; right: 8px; background: rgba(17,24,39,0.78); color: #fff; border-radius: var(--km-r-pill); padding: 2px 8px; font-size: 10px; font-weight: 600; }
    .km-card-body { padding: 12px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .km-card-title { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 700; line-height: 1.3; color: var(--km-text); background: none; border: 0; padding: 0; text-align: left; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    @media (min-width: 768px) { .km-card-title { font-size: 15px; } }
    .km-card-foot { margin-top: auto; display: flex; flex-direction: column; gap: 8px; padding-top: 6px; }
    @media (min-width: 640px) { .km-card-foot { flex-direction: row; align-items: center; justify-content: space-between; } }
    .km-price-wrap { display: flex; flex-direction: column; }
    .km-price-old { font-size: 11px; color: var(--km-muted); text-decoration: line-through; }
    .km-price-now { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 16px; font-weight: 800; color: var(--km-primary); }
    .km-price-now.promo { color: var(--km-danger); }
    .km-add-btn { height: 34px; padding: 0 12px; border-radius: var(--km-r-pill); border: 0; background: var(--km-primary); color: #fff; font-size: 12px; font-weight: 700; white-space: nowrap; width: 100%; }
    @media (min-width: 640px) { .km-add-btn { width: auto; } }
    .km-add-btn:hover { background: var(--km-primary-hover); }
    .km-add-btn:disabled { background: var(--km-muted); cursor: not-allowed; }

    /* Footer */
    .km-footer { margin-top: 48px; background: var(--km-primary-light); border-top: 1px solid var(--km-border); padding: 32px 0; }
    .km-footer-grid { display: grid; grid-template-columns: 1fr; gap: 24px; }
    @media (min-width: 768px) { .km-footer-grid { grid-template-columns: 1.4fr 1fr 1fr 1fr; } }
    .km-footer h3 { font-size: 13px; font-weight: 800; margin-bottom: 8px; color: var(--km-text); }
    .km-footer p, .km-footer a, .km-footer button { font-size: 13px; color: var(--km-text-secondary); margin: 0 0 6px; line-height: 1.5; text-decoration: none; background: none; border: 0; padding: 0; text-align: left; }
    .km-footer a:hover, .km-footer button:hover { color: var(--km-primary); }
    .km-wa-btn { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: var(--km-r-pill); border: 1px solid var(--km-primary); background: #fff; color: var(--km-primary) !important; font-weight: 700; font-size: 12px; }

    /* Mobile Sticky Cart */
    .km-sticky-cart { position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 35; height: 52px; border-radius: var(--km-r-pill); border: 0; background: var(--km-primary); color: #fff; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; box-shadow: var(--km-shadow-drawer); font-size: 14px; font-weight: 700; }
    @media (min-width: 768px) { .km-sticky-cart { display: none !important; } }

    /* Native Dialogs (Modern Web Guidance) */
    dialog:modal { overscroll-behavior: contain; border: 0; padding: 0; color: var(--km-text); background: #fff; box-shadow: var(--km-shadow-drawer); max-height: 94dvh; overflow: auto; }
    dialog::backdrop { overflow: hidden; overscroll-behavior: contain; background: rgba(17, 24, 39, 0.52); backdrop-filter: blur(2px); }
    .km-modal-product { width: min(760px, 96vw); border-radius: var(--km-r-xl); }
    .km-modal-generic { width: min(560px, 96vw); border-radius: var(--km-r-xl); }
    .km-drawer { margin: 0 0 0 auto; width: min(420px, 100vw); height: 100dvh; max-height: 100dvh; border-radius: 0; }
    .km-drawer[open] { display: flex; flex-direction: column; }
    .km-checkout-dialog { width: min(960px, 96vw); border-radius: var(--km-r-xl); }
    .km-dlg-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--km-border); position: sticky; top: 0; background: #fff; z-index: 2; }
    .km-dlg-close { width: 34px; height: 34px; border-radius: 999px; border: 1px solid var(--km-border); background: #fff; font-size: 18px; line-height: 1; display: grid; place-items: center; color: var(--km-text); }
    .km-dlg-body { padding: 20px; }

    /* Form styles + :user-invalid */
    .km-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 12px; }
    .km-field label { font-size: 12px; font-weight: 700; color: var(--km-text); }
    .km-input, .km-textarea { width: 100%; border-radius: var(--km-r-md); border: 1px solid var(--km-border); background: #fff; padding: 10px 12px; font-size: 14px; color: var(--km-text); }
    .km-input:focus, .km-textarea:focus { outline: 2px solid var(--km-primary-light); border-color: var(--km-primary); }
    .km-input:user-invalid, .km-textarea:user-invalid { border-color: var(--km-danger); background: #FEF2F2; }
    .km-radio-card { display: flex; align-items: flex-start; gap: 10px; border: 1px solid var(--km-border); border-radius: var(--km-r-md); padding: 12px; cursor: pointer; margin-bottom: 8px; }
    .km-radio-card.selected { border-color: var(--km-primary); background: var(--km-primary-light); }
    .km-radio-card input { margin-top: 2px; accent-color: var(--km-primary); }
    .km-checkout-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
    @media (min-width: 768px) { .km-checkout-grid { grid-template-columns: 1.25fr 0.9fr; } }
    .km-summary-box { background: var(--km-surface); border: 1px solid var(--km-border); border-radius: var(--km-r-lg); padding: 16px; }
    .km-row { display: flex; justify-content: space-between; align-items: center; font-size: 13px; margin-bottom: 8px; }
    .km-row.total { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 17px; font-weight: 800; color: var(--km-text); border-top: 1px solid var(--km-border); padding-top: 10px; margin-top: 6px; }

    /* Product Detail Layout */
    .km-pd-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
    @media (min-width: 680px) { .km-pd-grid { grid-template-columns: 1fr 1fr; } }
    .km-pd-img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: var(--km-r-lg); background: var(--km-surface); }
    .km-var-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
    .km-var-pill { height: 34px; padding: 0 12px; border-radius: var(--km-r-md); border: 1px solid var(--km-border); background: #fff; font-size: 12px; font-weight: 600; color: var(--km-text); }
    .km-var-pill.active { border-color: var(--km-primary); background: var(--km-primary-light); color: var(--km-primary); }
    .km-qty { display: inline-flex; align-items: center; border: 1px solid var(--km-border); border-radius: var(--km-r-md); overflow: hidden; height: 34px; }
    .km-qty button { width: 32px; height: 100%; border: 0; background: var(--km-surface); font-weight: 700; font-size: 15px; }
    .km-qty span { min-width: 34px; text-align: center; font-size: 13px; font-weight: 700; }

    /* Progress bar */
    .km-steps { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin: 16px 0; }
    .km-step { text-align: center; font-size: 10px; color: var(--km-text-secondary); font-weight: 600; }
    .km-step-dot { width: 22px; height: 22px; border-radius: 999px; margin: 0 auto 4px; background: var(--km-border); color: #fff; font-size: 11px; font-weight: 700; display: grid; place-items: center; }
    .km-step.done .km-step-dot { background: var(--km-success); }
    .km-step.curr .km-step-dot { background: var(--km-primary); box-shadow: 0 0 0 3px var(--km-primary-light); }
    .km-alert { border-radius: var(--km-r-md); padding: 10px 12px; font-size: 13px; margin-bottom: 12px; }
    .km-alert.warn { background: #FEF3C7; color: #92400E; border: 1px solid #FDE68A; }
    .km-alert.ok { background: #DCFCE7; color: #166534; border: 1px solid #BBF7D0; }
    .km-alert.err { background: #FEE2E2; color: #991B1B; border: 1px solid #FECACA; }
    .km-toast { position: fixed; top: 76px; right: 16px; z-index: 90; background: #111827; color: #fff; padding: 10px 16px; border-radius: var(--km-r-md); font-size: 13px; font-weight: 600; box-shadow: var(--km-shadow-drawer); }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <header class="km-header">
    <div class="km-container km-header-row">
      <button type="button" class="km-brand" id="km-brand-btn">
        <span class="km-brand-mark" id="km-logo"></span>
        <span class="km-brand-name" id="km-store-name"></span>
      </button>
      <div class="km-search">
        <span class="km-search-icon" aria-hidden="true">⌕</span>
        <input type="search" id="km-search-desktop" placeholder="Cari produk…" aria-label="Cari produk">
      </div>
      <div class="km-header-actions">
        <button type="button" class="km-btn-ghost" id="km-open-track">
          <span aria-hidden="true">📦</span><span class="lbl">Semak Pesanan</span>
        </button>
        <button type="button" class="km-cart-btn" id="km-open-cart" aria-label="Buka troli">
          <span aria-hidden="true">🛒</span>
          <span class="km-badge-count hidden" id="km-cart-badge">0</span>
        </button>
      </div>
    </div>
    <div class="km-search-mobile">
      <div style="position:relative">
        <span class="km-search-icon" aria-hidden="true">⌕</span>
        <input type="search" id="km-search-mobile" placeholder="Cari produk…" aria-label="Cari produk">
      </div>
    </div>
    <div class="km-subnav">
      <div class="km-container km-subnav-row">
        <a href="#km-top">Utama</a>
        <a href="#km-katalog">Semua Produk</a>
        <a href="#km-katalog" id="km-nav-featured">Produk Pilihan</a>
        <button type="button" id="km-nav-track">Semak Pesanan</button>
        <a href="#km-footer">Hubungi Kami</a>
      </div>
    </div>
  </header>

  <main class="km-container" id="km-top">
    <section class="km-hero">
      <div class="km-hero-copy">
        <h1 id="km-hero-title"></h1>
        <p id="km-hero-subtitle"></p>
        <a href="#km-katalog" class="km-btn-primary" style="text-decoration:none">Lihat Produk →</a>
      </div>
      <div class="km-hero-media" id="km-hero-media"></div>
    </section>

    <section class="km-trust" aria-label="Kelebihan kedai">
      <div class="km-trust-item"><span class="km-trust-ico" aria-hidden="true">🚚</span><span>Penghantaran Seluruh Malaysia</span></div>
      <div class="km-trust-item"><span class="km-trust-ico" aria-hidden="true">🛡️</span><span>Bayaran FPX Selamat</span></div>
      <div class="km-trust-item"><span class="km-trust-ico" aria-hidden="true">💬</span><span>Sokongan WhatsApp</span></div>
    </section>

    <section id="km-katalog">
      <div class="km-controls">
        <div class="km-pills" id="km-category-pills" role="tablist" aria-label="Kategori produk"></div>
        <div class="km-sort">
          <label for="km-sort-select">Susun:</label>
          <select id="km-sort-select">
            <option value="featured">Pilihan</option>
            <option value="newest">Terkini</option>
            <option value="price_asc">Harga Rendah ke Tinggi</option>
            <option value="price_desc">Harga Tinggi ke Rendah</option>
          </select>
        </div>
      </div>
      <div class="km-grid" id="km-product-grid"></div>
      <div id="km-empty-products" class="hidden" style="text-align:center;padding:48px 16px;color:var(--km-text-secondary)">
        Tiada produk sepadan buat masa ini.
      </div>
    </section>
  </main>

  <footer class="km-footer" id="km-footer">
    <div class="km-container km-footer-grid">
      <div>
        <h3 id="km-foot-name"></h3>
        <p id="km-foot-sub"></p>
      </div>
      <div>
        <h3>Waktu Operasi</h3>
        <p id="km-foot-hours"></p>
      </div>
      <div>
        <h3>Bantuan &amp; Sokongan</h3>
        <a id="km-foot-wa" class="km-wa-btn hidden" target="_blank" rel="noreferrer">💬 WhatsApp Bantuan</a>
      </div>
      <div>
        <h3>Pautan Pantas</h3>
        <div style="display:flex;flex-direction:column;gap:4px">
          <button type="button" id="km-foot-track">Semak Pesanan</button>
          <a href="#km-katalog">Semua Produk</a>
          <p style="font-size:11px;margin-top:8px">Polisi pemulangan tertakluk kepada terma kedai.</p>
        </div>
      </div>
    </div>
  </footer>

  <button type="button" class="km-sticky-cart hidden" id="km-sticky-cart">
    <span id="km-sticky-cart-text">0 item · RM0.00</span>
    <span>Lihat Troli →</span>
  </button>

  <!-- Screen 02: Product Detail -->
  <dialog id="km-dlg-product" class="km-modal-product" closedby="any" aria-labelledby="km-pd-name">
    <div class="km-dlg-head">
      <strong style="font-size:14px">Butiran Produk</strong>
      <button type="button" class="km-dlg-close" data-close="km-dlg-product" aria-label="Tutup">×</button>
    </div>
    <div class="km-dlg-body" id="km-pd-body"></div>
  </dialog>

  <!-- Screen 03: Cart Drawer -->
  <dialog id="km-dlg-cart" class="km-drawer" closedby="any" aria-labelledby="km-cart-title">
    <div class="km-dlg-head">
      <h2 id="km-cart-title" style="font-size:17px;font-weight:800">Troli Anda</h2>
      <button type="button" class="km-dlg-close" data-close="km-dlg-cart" aria-label="Tutup troli">×</button>
    </div>
    <div class="km-dlg-body" id="km-cart-body" style="flex:1;overflow:auto"></div>
  </dialog>

  <!-- Screen 04: Guest Checkout -->
  <dialog id="km-dlg-checkout" class="km-checkout-dialog" closedby="any" aria-labelledby="km-co-title">
    <div class="km-dlg-head">
      <h2 id="km-co-title" style="font-size:17px;font-weight:800">Pembayaran</h2>
      <button type="button" class="km-dlg-close" data-close="km-dlg-checkout" aria-label="Tutup pembayaran">×</button>
    </div>
    <div class="km-dlg-body" id="km-checkout-body"></div>
  </dialog>

  <!-- Screen 05: Order Status & Semak Pesanan -->
  <dialog id="km-dlg-order" class="km-modal-generic" closedby="any" aria-labelledby="km-ord-title">
    <div class="km-dlg-head">
      <h2 id="km-ord-title" style="font-size:17px;font-weight:800">Semak Pesanan</h2>
      <button type="button" class="km-dlg-close" data-close="km-dlg-order" aria-label="Tutup">×</button>
    </div>
    <div class="km-dlg-body" id="km-order-body"></div>
  </dialog>

  <div id="km-toast" class="km-toast hidden" role="status" aria-live="polite"></div>

  <script id="km-bootstrap" type="application/json">{$bootstrapJson}</script>
  <script>
  (function () {
    const data = JSON.parse(document.getElementById('km-bootstrap').textContent);
    const API_BASE = data.apiBase;
    const SLUG = data.slug;
    let store = data.store;
    let categories = data.categories || [];
    let products = data.products || [];
    const cartKey = 'km_cart_' + SLUG;
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem(cartKey) || '[]') || []; } catch (_) { cart = []; }
    let activeCategory = '';
    let featuredOnly = false;
    let searchQuery = '';
    let sortBy = 'featured';
    let appliedCoupon = null; // { code, discount_sen }
    let toastTimer = null;

    // Fallback for browsers without <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
        let outside = false;
        const isOut = (e) => {
          const r = dlg.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        dlg.addEventListener('pointerdown', (e) => { outside = isOut(e); });
        dlg.addEventListener('pointerup', (e) => { if (outside && isOut(e)) dlg.close(); });
      });
    }

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = document.getElementById(btn.getAttribute('data-close'));
        if (d) d.close();
      });
    });

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    const fmt = (sen) => 'RM' + ((Number(sen) || 0) / 100).toFixed(2);
    const saveCart = () => { try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch (_) {} updateCartIndicators(); };
    const toast = (msg) => {
      const el = document.getElementById('km-toast');
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
    };

    const getUnitPrice = (p, variantLabel) => {
      if (variantLabel && Array.isArray(p.variants)) {
        const v = p.variants.find((x) => x && x.label === variantLabel);
        if (v && v.price_sen != null) return Number(v.price_sen);
      }
      return Number(p.price_sen) || 0;
    };

    const calcDiscountPct = (price, compareAt) => {
      if (!compareAt || compareAt <= price) return 0;
      return Math.round(((compareAt - price) / compareAt) * 100);
    };

    const getSubtotal = () => cart.reduce((sum, it) => sum + (it.unit_price_sen * it.quantity), 0);

    const calcShipping = (method, subtotal) => {
      const sh = store.shipping || {};
      const freeMin = sh.free_shipping_min_sen;
      const isFree = freeMin != null && freeMin > 0 && subtotal >= freeMin;
      if (method === 'pickup') return 0;
      if (method === 'cod') return Number(sh.cod_fee_sen || 0);
      if (isFree) return 0;
      return method === 'east_my' ? Number(sh.east_my_sen || 1500) : Number(sh.west_my_sen || 800);
    };

    function applyBrand() {
      const c = store.primary_color || '#0F6B54';
      document.documentElement.style.setProperty('--km-primary', c);
      document.getElementById('km-store-name').textContent = store.store_name || 'Kedai Online';
      document.getElementById('km-foot-name').textContent = store.store_name || 'Kedai Online';
      document.getElementById('km-hero-title').textContent = store.hero_title || 'Barangan Runcit Segar, Terus ke Dapur Anda';
      document.getElementById('km-hero-subtitle').textContent = store.hero_subtitle || 'Keperluan dapur dan barangan harian berkualiti untuk seisi keluarga.';
      document.getElementById('km-foot-sub').textContent = store.hero_subtitle || 'Keperluan dapur dan barangan harian berkualiti untuk seisi keluarga.';
      document.getElementById('km-foot-hours').textContent = store.operating_hours || 'Isnin – Sabtu, 9.00 pagi – 6.00 petang';

      const logo = document.getElementById('km-logo');
      logo.innerHTML = store.store_logo_url
        ? '<img src="' + esc(store.store_logo_url) + '" alt="' + esc(store.store_name) + '">'
        : esc((store.store_name || 'K').slice(0, 1).toUpperCase());

      const heroMedia = document.getElementById('km-hero-media');
      heroMedia.innerHTML = store.hero_image_url
        ? '<img src="' + esc(store.hero_image_url) + '" alt="' + esc(store.hero_title) + '">'
        : '<div class="km-hero-fallback">' + esc(store.store_name) + '</div>';

      const waBtn = document.getElementById('km-foot-wa');
      if (store.whatsapp_order_enabled && store.whatsapp_number) {
        const digits = String(store.whatsapp_number).replace(/\D+/g, '');
        waBtn.href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent('Hai ' + store.store_name + ', saya ingin bertanya mengenai produk.');
        waBtn.classList.remove('hidden');
      }
    }

    function renderCategories() {
      const wrap = document.getElementById('km-category-pills');
      const items = [
        { key: '__all', label: 'Semua', active: !activeCategory && !featuredOnly },
        { key: '__featured', label: '★ Produk Pilihan', active: featuredOnly },
        ...categories.map((c) => ({ key: c.slug, label: c.name, active: activeCategory === c.slug && !featuredOnly })),
      ];
      wrap.innerHTML = items.map((it) =>
        '<button type="button" class="km-pill' + (it.active ? ' active' : '') + '" data-cat="' + esc(it.key) + '">' + esc(it.label) + '</button>'
      ).join('');
      wrap.querySelectorAll('[data-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-cat');
          if (k === '__all') { activeCategory = ''; featuredOnly = false; }
          else if (k === '__featured') { activeCategory = ''; featuredOnly = true; }
          else { activeCategory = k; featuredOnly = false; }
          renderCategories();
          renderProducts();
        });
      });
    }

    function getFilteredProducts() {
      const q = searchQuery.trim().toLowerCase();
      let list = products.filter((p) => {
        if (featuredOnly && !p.is_featured) return false;
        if (activeCategory && (!p.category || p.category.slug !== activeCategory)) return false;
        if (q && !(String(p.name || '').toLowerCase().includes(q) || String(p.description || '').toLowerCase().includes(q))) return false;
        return true;
      });
      if (sortBy === 'price_asc') list = [...list].sort((a, b) => a.price_sen - b.price_sen);
      else if (sortBy === 'price_desc') list = [...list].sort((a, b) => b.price_sen - a.price_sen);
      return list;
    }

    function renderProducts() {
      const list = getFilteredProducts();
      const grid = document.getElementById('km-product-grid');
      const empty = document.getElementById('km-empty-products');
      if (!list.length) {
        grid.innerHTML = '';
        empty.classList.remove('hidden');
        return;
      }
      empty.classList.add('hidden');
      grid.innerHTML = list.map((p) => {
        const disc = calcDiscountPct(p.price_sen, p.compare_at_price_sen);
        const out = p.track_stock && (p.stock_qty == null || p.stock_qty <= 0);
        const imgHtml = p.image_url
          ? '<img src="' + esc(p.image_url) + '" alt="' + esc(p.name) + '" loading="lazy">'
          : '<div style="width:100%;height:100%;display:grid;place-items:center;color:var(--km-muted);font-size:12px">Tiada Gambar</div>';
        return '<article class="km-card">'
          + '<button type="button" class="km-card-media" data-open-pd="' + esc(p.id) + '">'
          + imgHtml
          + (disc > 0 ? '<span class="km-disc-badge">-' + disc + '%</span>' : '')
          + (out ? '<span class="km-stock-pill">Habis Stok</span>' : '')
          + '</button>'
          + '<div class="km-card-body">'
          + '<button type="button" class="km-card-title" data-open-pd="' + esc(p.id) + '">' + esc(p.name) + '</button>'
          + '<div class="km-card-foot">'
          + '<div class="km-price-wrap">'
          + (disc > 0 ? '<span class="km-price-old">' + fmt(p.compare_at_price_sen) + '</span>' : '')
          + '<span class="km-price-now' + (disc > 0 ? ' promo' : '') + '">' + fmt(p.price_sen) + '</span>'
          + '</div>'
          + '<button type="button" class="km-add-btn" data-quick-add="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' + (out ? 'Habis' : '+ Troli') + '</button>'
          + '</div></div></article>';
      }).join('');

      grid.querySelectorAll('[data-open-pd]').forEach((el) => el.addEventListener('click', () => openProductModal(el.getAttribute('data-open-pd'))));
      grid.querySelectorAll('[data-quick-add]').forEach((el) => el.addEventListener('click', () => {
        const p = products.find((x) => x.id === el.getAttribute('data-quick-add'));
        if (!p) return;
        if (Array.isArray(p.variants) && p.variants.length > 0) { openProductModal(p.id); return; }
        addToCart(p, null, 1);
      }));
    }

    function addToCart(p, variantLabel, qty) {
      const out = p.track_stock && (p.stock_qty == null || p.stock_qty <= 0);
      if (out) return;
      const unitPrice = getUnitPrice(p, variantLabel);
      const key = p.id + '::' + (variantLabel || '');
      const existing = cart.find((x) => x.key === key);
      const maxStock = p.track_stock ? (p.stock_qty || 0) : 999;
      if (existing) existing.quantity = Math.min(maxStock, existing.quantity + qty);
      else cart.push({ key, product_id: p.id, name: p.name, variant_label: variantLabel || null, unit_price_sen: unitPrice, quantity: Math.min(maxStock, qty), image_url: p.image_url || null, max_stock: maxStock });
      saveCart();
      toast('Ditambah ke troli: ' + p.name);
    }

    function updateCartIndicators() {
      const count = cart.reduce((s, it) => s + it.quantity, 0);
      const badge = document.getElementById('km-cart-badge');
      const sticky = document.getElementById('km-sticky-cart');
      if (count > 0) {
        badge.textContent = String(count);
        badge.classList.remove('hidden');
        document.getElementById('km-sticky-cart-text').textContent = count + ' item · ' + fmt(getSubtotal());
        sticky.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
        sticky.classList.add('hidden');
      }
    }

    function openProductModal(productId) {
      const p = products.find((x) => x.id === productId);
      if (!p) return;
      const variants = Array.isArray(p.variants) ? p.variants : [];
      let selectedVar = variants.length > 0 ? variants[0].label : null;
      let qty = 1;
      const out = p.track_stock && (p.stock_qty == null || p.stock_qty <= 0);
      const maxStock = p.track_stock ? Math.max(0, p.stock_qty || 0) : 99;
      const dlg = document.getElementById('km-dlg-product');
      const body = document.getElementById('km-pd-body');

      const render = () => {
        const price = getUnitPrice(p, selectedVar);
        const waDigits = store.whatsapp_number ? String(store.whatsapp_number).replace(/\D+/g, '') : '';
        const waLink = waDigits ? 'https://wa.me/' + waDigits + '?text=' + encodeURIComponent('Hai ' + store.store_name + ', saya berminat dengan ' + p.name + (selectedVar ? ' (' + selectedVar + ')' : '') + '.') : '';
        body.innerHTML = '<div class="km-pd-grid">'
          + '<div>' + (p.image_url ? '<img class="km-pd-img" src="' + esc(p.image_url) + '" alt="' + esc(p.name) + '">' : '<div class="km-pd-img" style="display:grid;place-items:center;color:var(--km-muted)">Tiada Gambar</div>') + '</div>'
          + '<div style="display:flex;flex-direction:column;gap:12px">'
          + '<h1 id="km-pd-name" style="font-size:22px;font-weight:800">' + esc(p.name) + '</h1>'
          + '<div style="display:flex;align-items:baseline;gap:8px">'
          + '<span class="km-price-now" style="font-size:22px">' + fmt(price) + '</span>'
          + (p.compare_at_price_sen && p.compare_at_price_sen > price ? '<span class="km-price-old" style="font-size:14px">' + fmt(p.compare_at_price_sen) + '</span>' : '')
          + '</div>'
          + '<p style="margin:0;font-size:12px;font-weight:700;color:' + (out ? 'var(--km-danger)' : 'var(--km-success)') + '">' + (out ? 'Habis Stok' : (p.track_stock ? 'Stok tersedia: ' + maxStock : 'Stok tersedia')) + '</p>'
          + (variants.length ? '<div><div style="font-size:12px;font-weight:700">Pilih Varian:</div><div class="km-var-pills">'
            + variants.map((v) => '<button type="button" class="km-var-pill' + (v.label === selectedVar ? ' active' : '') + '" data-var="' + esc(v.label) + '">' + esc(v.label) + '</button>').join('')
            + '</div></div>' : '')
          + '<div><div style="font-size:12px;font-weight:700;margin-bottom:4px">Kuantiti</div><div class="km-qty"><button type="button" id="km-pd-dec">-</button><span>' + qty + '</span><button type="button" id="km-pd-inc">+</button></div></div>'
          + (p.description ? '<p style="margin:0;font-size:13px;line-height:1.6;color:var(--km-text-secondary)">' + esc(p.description) + '</p>' : '')
          + '<button type="button" class="km-btn-primary" id="km-pd-add" style="width:100%"' + (out ? ' disabled' : '') + '>' + (out ? 'Habis Stok' : 'Tambah ke Troli — ' + fmt(price * qty)) + '</button>'
          + (waLink ? '<a href="' + esc(waLink) + '" target="_blank" rel="noreferrer" class="km-btn-ghost" style="width:100%;justify-content:center;text-decoration:none">💬 Tanya di WhatsApp</a>' : '')
          + '</div></div>';
        body.querySelectorAll('[data-var]').forEach((b) => b.addEventListener('click', () => { selectedVar = b.getAttribute('data-var'); render(); }));
        const dec = document.getElementById('km-pd-dec');
        const inc = document.getElementById('km-pd-inc');
        if (dec) dec.addEventListener('click', () => { if (qty > 1) { qty--; render(); } });
        if (inc) inc.addEventListener('click', () => { if (qty < maxStock) { qty++; render(); } });
        const add = document.getElementById('km-pd-add');
        if (add) add.addEventListener('click', () => { addToCart(p, selectedVar, qty); dlg.close(); });
      };
      render();
      dlg.showModal();
    }

    function openCartDrawer() {
      const dlg = document.getElementById('km-dlg-cart');
      const body = document.getElementById('km-cart-body');
      let couponMsg = '';
      let couponOk = false;

      const render = () => {
        if (!cart.length) {
          body.innerHTML = '<div style="text-align:center;padding:48px 16px"><p style="font-weight:700;font-size:16px">Troli Anda Kosong</p><p style="color:var(--km-text-secondary);font-size:13px">Pilih produk kegemaran anda untuk mula membeli.</p><button type="button" class="km-btn-primary" id="km-empty-go" style="margin:12px auto 0">Lihat Produk</button></div>';
          document.getElementById('km-empty-go').addEventListener('click', () => { dlg.close(); location.hash = '#km-katalog'; });
          return;
        }
        const subtotal = getSubtotal();
        const disc = appliedCoupon ? Math.min(subtotal, Number(appliedCoupon.discount_sen) || 0) : 0;
        const grand = Math.max(0, subtotal - disc);

        body.innerHTML = '<div style="display:flex;flex-direction:column;gap:12px">'
          + cart.map((it, idx) =>
            '<div style="display:flex;gap:10px;border:1px solid var(--km-border);border-radius:var(--km-r-md);padding:10px">'
            + '<div style="width:56px;height:56px;border-radius:8px;overflow:hidden;background:var(--km-surface);flex-shrink:0">'
            + (it.image_url ? '<img src="' + esc(it.image_url) + '" alt="' + esc(it.name) + '" style="width:100%;height:100%;object-fit:cover">' : '')
            + '</div><div style="flex:1;min-width:0">'
            + '<div style="font-weight:700;font-size:13px">' + esc(it.name) + '</div>'
            + (it.variant_label ? '<div style="font-size:11px;color:var(--km-text-secondary)">Varian: ' + esc(it.variant_label) + '</div>' : '')
            + '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px">'
            + '<div class="km-qty" style="height:28px"><button type="button" data-dec="' + idx + '">-</button><span>' + it.quantity + '</span><button type="button" data-inc="' + idx + '">+</button></div>'
            + '<strong style="font-size:13px;color:var(--km-primary)">' + fmt(it.unit_price_sen * it.quantity) + '</strong>'
            + '</div></div>'
            + '<button type="button" data-del="' + idx + '" aria-label="Padam item" style="background:none;border:0;color:var(--km-muted);font-size:18px;align-self:flex-start">×</button></div>'
          ).join('')
          + '<div style="display:flex;gap:8px;margin-top:4px">'
          + '<input id="km-coupon-input" class="km-input" placeholder="Kod kupon" value="' + esc(appliedCoupon ? appliedCoupon.code : '') + '" style="text-transform:uppercase;height:38px">'
          + '<button type="button" class="km-btn-primary" id="km-coupon-apply" style="height:38px;padding:0 16px;font-size:13px">Guna</button>'
          + '</div>'
          + (couponMsg ? '<div class="km-alert ' + (couponOk ? 'ok' : 'err') + '" style="margin:0">' + esc(couponMsg) + '</div>' : '')
          + '<div class="km-summary-box">'
          + '<div class="km-row"><span>Subtotal</span><span>' + fmt(subtotal) + '</span></div>'
          + (disc > 0 ? '<div class="km-row" style="color:var(--km-success)"><span>Diskaun (' + esc(appliedCoupon.code) + ')</span><span>-' + fmt(disc) + '</span></div>' : '')
          + '<div class="km-row total"><span>Jumlah</span><span>' + fmt(grand) + '</span></div>'
          + '</div>'
          + '<button type="button" class="km-btn-primary" id="km-go-checkout" style="width:100%;height:46px">Teruskan ke Pembayaran →</button>'
          + '</div>';

        body.querySelectorAll('[data-dec]').forEach((b) => b.addEventListener('click', () => {
          const i = Number(b.getAttribute('data-dec'));
          if (cart[i].quantity > 1) cart[i].quantity--; else cart.splice(i, 1);
          saveCart(); render();
        }));
        body.querySelectorAll('[data-inc]').forEach((b) => b.addEventListener('click', () => {
          const i = Number(b.getAttribute('data-inc'));
          if (cart[i].quantity < (cart[i].max_stock || 999)) cart[i].quantity++;
          saveCart(); render();
        }));
        body.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
          cart.splice(Number(b.getAttribute('data-del')), 1);
          saveCart(); render();
        }));
        document.getElementById('km-coupon-apply').addEventListener('click', async () => {
          const code = document.getElementById('km-coupon-input').value.trim().toUpperCase();
          if (!code) { appliedCoupon = null; couponMsg = ''; render(); return; }
          try {
            const res = await fetch(API_BASE + '/api/public/stores/' + encodeURIComponent(SLUG) + '/coupons/validate', {
              method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
              body: JSON.stringify({ code, subtotal_sen: subtotal }),
            });
            const j = await res.json();
            if (!res.ok || !j.valid) { appliedCoupon = null; couponOk = false; couponMsg = j.message || 'Kupon tidak sah.'; }
            else { appliedCoupon = { code: j.code, discount_sen: j.discount_sen }; couponOk = true; couponMsg = 'Kupon ' + j.code + ' digunakan (-' + fmt(j.discount_sen) + ').'; }
          } catch (_) { couponOk = false; couponMsg = 'Gagal menyemak kupon.'; }
          render();
        });
        document.getElementById('km-go-checkout').addEventListener('click', () => { dlg.close(); openCheckoutModal(); });
      };
      render();
      dlg.showModal();
    }

    function openCheckoutModal() {
      const dlg = document.getElementById('km-dlg-checkout');
      const body = document.getElementById('km-checkout-body');
      const sh = store.shipping || {};
      let shippingMethod = 'west_my';
      let paymentMethod = store.online_payment_enabled && store.payment_provider ? store.payment_provider : 'whatsapp';
      let formState = { name: '', phone: '', email: '', address: '' };
      let errMsg = '';
      let submitting = false;

      const render = () => {
        const subtotal = getSubtotal();
        const disc = appliedCoupon ? Math.min(subtotal, Number(appliedCoupon.discount_sen) || 0) : 0;
        const shipFee = calcShipping(shippingMethod, subtotal);
        const total = Math.max(0, subtotal - disc + shipFee);
        const freeMin = sh.free_shipping_min_sen;
        const freeQualified = freeMin != null && freeMin > 0 && subtotal >= freeMin;

        body.innerHTML = (errMsg ? '<div class="km-alert err">' + esc(errMsg) + '</div>' : '')
          + '<form id="km-co-form" class="km-checkout-grid">'
          + '<div>'
          + '<h3 style="font-size:15px;font-weight:800;margin-bottom:10px">1. Maklumat Pembeli</h3>'
          + '<div class="km-field"><label for="km-f-name">Nama penuh *</label><input id="km-f-name" class="km-input" required autocomplete="name" value="' + esc(formState.name) + '"></div>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
          + '<div class="km-field"><label for="km-f-phone">No. WhatsApp *</label><input id="km-f-phone" type="tel" class="km-input" required autocomplete="tel" placeholder="+60123456789" value="' + esc(formState.phone) + '"></div>'
          + '<div class="km-field"><label for="km-f-email">E-mel (pilihan)</label><input id="km-f-email" type="email" class="km-input" autocomplete="email" value="' + esc(formState.email) + '"></div>'
          + '</div>'
          + '<h3 style="font-size:15px;font-weight:800;margin:14px 0 10px">2. Pilihan Penghantaran</h3>'
          + '<label class="km-radio-card' + (shippingMethod==='west_my'?' selected':'') + '"><input type="radio" name="sm" value="west_my"' + (shippingMethod==='west_my'?' checked':'') + '><div style="flex:1"><strong>Pos Semenanjung</strong></div><span>' + (freeQualified ? 'Percuma' : fmt(sh.west_my_sen || 800)) + '</span></label>'
          + '<label class="km-radio-card' + (shippingMethod==='east_my'?' selected':'') + '"><input type="radio" name="sm" value="east_my"' + (shippingMethod==='east_my'?' checked':'') + '><div style="flex:1"><strong>Pos Sabah / Sarawak</strong></div><span>' + (freeQualified ? 'Percuma' : fmt(sh.east_my_sen || 1500)) + '</span></label>'
          + (sh.cod_enabled ? '<label class="km-radio-card' + (shippingMethod==='cod'?' selected':'') + '"><input type="radio" name="sm" value="cod"' + (shippingMethod==='cod'?' checked':'') + '><div style="flex:1"><strong>COD (Bayar Semasa Terima)</strong></div><span>' + (Number(sh.cod_fee_sen||0)>0 ? fmt(sh.cod_fee_sen) : 'Percuma') + '</span></label>' : '')
          + (sh.pickup_enabled ? '<label class="km-radio-card' + (shippingMethod==='pickup'?' selected':'') + '"><input type="radio" name="sm" value="pickup"' + (shippingMethod==='pickup'?' checked':'') + '><div style="flex:1"><strong>Ambil Sendiri (di kedai)</strong></div><span>Percuma</span></label>' : '')
          + (shippingMethod === 'pickup'
            ? '<div class="km-alert ok">Lokasi Pengambilan: ' + esc(sh.pickup_address || 'Akan dikongsi melalui WhatsApp selepas pengesahan.') + '</div>'
            : '<div class="km-field"><label for="km-f-addr">Alamat Penghantaran *</label><textarea id="km-f-addr" class="km-textarea" rows="3" required autocomplete="street-address">' + esc(formState.address) + '</textarea></div>')
          + (freeMin ? '<div class="km-alert ' + (freeQualified ? 'ok' : 'warn') + '">' + (freeQualified ? 'Tahniah! Anda layak mendapat penghantaran percuma.' : 'Penghantaran percuma untuk pembelian ' + fmt(freeMin) + ' dan ke atas.') + '</div>' : '')
          + '<h3 style="font-size:15px;font-weight:800;margin:14px 0 10px">3. Kaedah Pembayaran</h3>'
          + (store.online_payment_enabled && store.payment_provider ? '<label class="km-radio-card' + (paymentMethod===store.payment_provider?' selected':'') + '"><input type="radio" name="pm" value="' + esc(store.payment_provider) + '"' + (paymentMethod===store.payment_provider?' checked':'') + '><div><strong>Bayar Online (FPX / Kad)</strong><div style="font-size:12px;color:var(--km-text-secondary)">Perbankan internet melalui ' + (store.payment_provider==='billplz'?'Billplz':'ToyyibPay') + '</div></div></label>' : '')
          + (store.whatsapp_order_enabled ? '<label class="km-radio-card' + (paymentMethod==='whatsapp'?' selected':'') + '"><input type="radio" name="pm" value="whatsapp"' + (paymentMethod==='whatsapp'?' checked':'') + '><div><strong>Tempah via WhatsApp</strong><div style="font-size:12px;color:var(--km-text-secondary)">Hantar ringkasan pesanan terus ke WhatsApp kedai</div></div></label>' : '')
          + '</div>'
          + '<div class="km-summary-box" style="align-self:start">'
          + '<h3 style="font-size:15px;font-weight:800;margin-bottom:10px">Ringkasan Pesanan</h3>'
          + cart.map((it) => '<div class="km-row"><span>' + esc(it.name) + ' × ' + it.quantity + '</span><strong>' + fmt(it.unit_price_sen * it.quantity) + '</strong></div>').join('')
          + '<hr style="border:0;border-top:1px solid var(--km-border);margin:10px 0">'
          + '<div class="km-row"><span>Subtotal</span><span>' + fmt(subtotal) + '</span></div>'
          + (disc > 0 ? '<div class="km-row" style="color:var(--km-success)"><span>Diskaun (' + esc(appliedCoupon.code) + ')</span><span>-' + fmt(disc) + '</span></div>' : '')
          + '<div class="km-row"><span>Kos Penghantaran</span><span>' + (shipFee === 0 ? 'Percuma' : fmt(shipFee)) + '</span></div>'
          + '<div class="km-row total"><span>Jumlah Besar</span><span>' + fmt(total) + '</span></div>'
          + '<button type="submit" class="km-btn-primary" style="width:100%;height:46px;margin-top:10px"' + (submitting ? ' disabled' : '') + '>' + (submitting ? 'Memproses…' : 'Buat Pesanan Sekarang →') + '</button>'
          + '</div></form>';

        const sync = () => {
          formState.name = document.getElementById('km-f-name')?.value || formState.name;
          formState.phone = document.getElementById('km-f-phone')?.value || formState.phone;
          formState.email = document.getElementById('km-f-email')?.value || formState.email;
          const a = document.getElementById('km-f-addr');
          if (a) formState.address = a.value;
        };
        body.querySelectorAll('input[name="sm"]').forEach((r) => r.addEventListener('change', () => { sync(); shippingMethod = r.value; render(); }));
        body.querySelectorAll('input[name="pm"]').forEach((r) => r.addEventListener('change', () => { sync(); paymentMethod = r.value; render(); }));
        document.getElementById('km-co-form').addEventListener('submit', async (e) => {
          e.preventDefault(); sync(); errMsg = ''; submitting = true; render();
          try {
            const res = await fetch(API_BASE + '/api/public/stores/' + encodeURIComponent(SLUG) + '/orders', {
              method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
              body: JSON.stringify({
                items: cart.map((it) => ({ product_id: it.product_id, quantity: it.quantity, variant_label: it.variant_label })),
                customer_name: formState.name.trim(),
                customer_phone: formState.phone.trim(),
                customer_email: formState.email.trim() || null,
                shipping_method: shippingMethod,
                shipping_address: shippingMethod === 'pickup' ? null : formState.address.trim(),
                payment_method: paymentMethod,
                coupon_code: appliedCoupon ? appliedCoupon.code : null,
              }),
            });
            const j = await res.json();
            if (!res.ok) throw new Error(j.message || 'Gagal menghantar pesanan.');
            cart = []; appliedCoupon = null; saveCart();
            dlg.close();
            if (j.payment_url) { location.href = j.payment_url; return; }
            openOrderModal(j.order, Boolean(store.online_payment_enabled && store.payment_provider), j.whatsapp_url || null);
          } catch (ex) {
            errMsg = ex.message || 'Ralat berlaku.'; submitting = false; render();
          }
        });
      };
      render();
      dlg.showModal();
    }

    function openOrderModal(initialOrder, canRetry, whatsappUrl) {
      const dlg = document.getElementById('km-dlg-order');
      const body = document.getElementById('km-order-body');
      const steps = ['Menunggu Bayaran', 'Dibayar', 'Diproses', 'Dihantar', 'Selesai'];
      const mapIdx = { pending_payment: 0, paid: 1, processing: 2, shipped: 3, completed: 4, cancelled: -1 };

      const renderLookup = (msg) => {
        document.getElementById('km-ord-title').textContent = 'Semak Pesanan';
        body.innerHTML = (msg ? '<div class="km-alert err">' + esc(msg) + '</div>' : '')
          + '<p style="font-size:13px;color:var(--km-text-secondary);margin-top:0">Masukkan nombor pesanan dan nombor WhatsApp yang digunakan semasa pembelian.</p>'
          + '<form id="km-lk-form">'
          + '<div class="km-field"><label for="km-lk-no">Nombor Pesanan</label><input id="km-lk-no" class="km-input" required placeholder="cth. GS-XXXXXX"></div>'
          + '<div class="km-field"><label for="km-lk-ph">Nombor WhatsApp</label><input id="km-lk-ph" type="tel" class="km-input" required placeholder="+60123456789"></div>'
          + '<button type="submit" class="km-btn-primary" style="width:100%">Semak Status Pesanan</button></form>';
        document.getElementById('km-lk-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const no = document.getElementById('km-lk-no').value.trim();
          const ph = document.getElementById('km-lk-ph').value.trim();
          try {
            const res = await fetch(API_BASE + '/api/public/stores/' + encodeURIComponent(SLUG) + '/orders/lookup', {
              method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
              body: JSON.stringify({ order_number: no, customer_phone: ph }),
            });
            const j = await res.json();
            if (!res.ok) { renderLookup(j.message || 'Pesanan tidak dijumpai.'); return; }
            renderOrder(j.order, Boolean(j.can_retry_payment), null);
          } catch (_) { renderLookup('Gagal menghubungi pelayan.'); }
        });
      };

      const renderOrder = (ord, retryOk, waUrl) => {
        document.getElementById('km-ord-title').textContent = 'Status Pesanan · ' + ord.order_number;
        const idx = mapIdx[ord.status] ?? 0;
        const unpaid = ord.payment_status !== 'paid';
        body.innerHTML = (unpaid
          ? '<div class="km-alert warn"><strong>Pembayaran belum berjaya atau belum disahkan.</strong>' + (retryOk ? '<div style="margin-top:8px"><button type="button" class="km-btn-primary" id="km-retry-fpx" style="height:36px;font-size:12px">Cuba Bayar Semula (FPX)</button></div>' : '') + '</div>'
          : '<div class="km-alert ok"><strong>Bayaran Berjaya!</strong> Pesanan anda telah disahkan.</div>')
          + '<div class="km-steps">' + steps.map((lbl, i) => '<div class="km-step' + (i < idx ? ' done' : (i === idx ? ' curr' : '')) + '"><div class="km-step-dot">' + (i < idx ? '✓' : (i + 1)) + '</div>' + esc(lbl) + '</div>').join('') + '</div>'
          + (ord.shipping_tracking_number ? '<div class="km-summary-box" style="margin-bottom:12px"><div class="km-row"><span>Kurier</span><strong>' + esc(ord.shipping_courier || '-') + '</strong></div><div class="km-row"><span>No. Tracking</span><strong style="font-family:monospace">' + esc(ord.shipping_tracking_number) + ' <button type="button" id="km-copy-trk" class="km-btn-ghost" style="height:26px;font-size:11px;margin-left:6px">Salin</button></strong></div></div>' : '')
          + '<div class="km-summary-box">'
          + (ord.items || []).map((it) => '<div class="km-row"><span>' + esc(it.product_name) + (it.variant_label ? ' (' + esc(it.variant_label) + ')' : '') + ' × ' + it.quantity + '</span><strong>' + fmt(it.line_total_sen) + '</strong></div>').join('')
          + '<div class="km-row total"><span>Jumlah</span><span>' + fmt(ord.total_sen) + '</span></div></div>'
          + (waUrl ? '<a href="' + esc(waUrl) + '" target="_blank" rel="noreferrer" class="km-btn-primary" style="width:100%;margin-top:12px;text-decoration:none">Hantar Pesanan ke WhatsApp →</a>' : '');

        const copyBtn = document.getElementById('km-copy-trk');
        if (copyBtn) copyBtn.addEventListener('click', () => { navigator.clipboard?.writeText(ord.shipping_tracking_number); toast('No. tracking disalin.'); });
        const retryBtn = document.getElementById('km-retry-fpx');
        if (retryBtn) retryBtn.addEventListener('click', async () => {
          retryBtn.disabled = true; retryBtn.textContent = 'Menyediakan FPX…';
          try {
            const res = await fetch(API_BASE + '/api/public/stores/' + encodeURIComponent(SLUG) + '/orders/' + encodeURIComponent(ord.tracking_token) + '/retry-payment', { method: 'POST', headers: { 'Accept': 'application/json' } });
            const j = await res.json();
            if (j.payment_url) location.href = j.payment_url;
          } catch (_) { toast('Gagal memulakan pembayaran semula.'); retryBtn.disabled = false; }
        });
      };

      if (initialOrder) renderOrder(initialOrder, canRetry, whatsappUrl);
      else renderLookup('');
      dlg.showModal();
    }

    // Bind global controls
    const onSearch = (val) => { searchQuery = val; renderProducts(); };
    document.getElementById('km-search-desktop').addEventListener('input', (e) => onSearch(e.target.value));
    document.getElementById('km-search-mobile').addEventListener('input', (e) => onSearch(e.target.value));
    document.getElementById('km-sort-select').addEventListener('change', (e) => { sortBy = e.target.value; renderProducts(); });
    document.getElementById('km-open-cart').addEventListener('click', openCartDrawer);
    document.getElementById('km-sticky-cart').addEventListener('click', openCartDrawer);
    document.getElementById('km-open-track').addEventListener('click', () => openOrderModal(null, false, null));
    document.getElementById('km-nav-track').addEventListener('click', () => openOrderModal(null, false, null));
    document.getElementById('km-foot-track').addEventListener('click', () => openOrderModal(null, false, null));
    document.getElementById('km-nav-featured').addEventListener('click', () => { activeCategory = ''; featuredOnly = true; renderCategories(); renderProducts(); });
    document.getElementById('km-brand-btn').addEventListener('click', () => { activeCategory = ''; featuredOnly = false; searchQuery = ''; renderCategories(); renderProducts(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    applyBrand(); renderCategories(); renderProducts(); updateCartIndicators();

    // Hydrate latest live store data
    fetch(API_BASE + '/api/public/stores/' + encodeURIComponent(SLUG), { headers: { 'Accept': 'application/json' } })
      .then((r) => r.ok ? r.json() : null)
      .then((live) => {
        if (!live || !live.store) return;
        store = live.store;
        categories = live.categories || categories;
        products = live.products || products;
        applyBrand(); renderCategories(); renderProducts();
      })
      .catch(() => {});

    // Auto-open order receipt if returned from FPX (?order=<trackingToken>)
    const urlOrder = new URLSearchParams(location.search).get('order');
    if (urlOrder) {
      fetch(API_BASE + '/api/public/stores/' + encodeURIComponent(SLUG) + '/orders/' + encodeURIComponent(urlOrder), { headers: { 'Accept': 'application/json' } })
        .then((r) => r.ok ? r.json() : null)
        .then((j) => { if (j && j.order) openOrderModal(j.order, Boolean(j.can_retry_payment), null); })
        .catch(() => {});
    }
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
