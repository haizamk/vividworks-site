<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{{ $title ?? 'Pengesahan E-mel' }} — GOSME</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px;
      background: #F9F9F8;
      color: #18181B;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .wrap {
      max-width: 620px;
      margin: 24px auto;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: #051303;
      margin-bottom: 24px;
    }
    .brand-mark {
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: #0F6B54;
      color: #FFFFFF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 15px;
    }
    .brand-text {
      font-weight: 700;
      font-size: 17px;
      letter-spacing: -0.02em;
    }
    .card {
      background: #FFFFFF;
      border: 1px solid #E8EAE8;
      padding: 36px 32px;
    }
    .eyebrow {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: {{ $isError ? '#B91C1C' : '#0F6B54' }};
      margin: 0 0 10px;
    }
    h1 {
      font-size: 26px;
      line-height: 1.25;
      letter-spacing: -0.02em;
      color: #051303;
      margin: 0 0 12px;
    }
    .lead {
      font-size: 15px;
      line-height: 1.65;
      color: #52525B;
      margin: 0 0 24px;
    }
    .account-box {
      background: #F9F9F8;
      border: 1px solid #E8EAE8;
      padding: 16px 20px;
      margin-bottom: 24px;
    }
    .account-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      padding: 4px 0;
    }
    .account-label {
      color: #71717A;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .account-value {
      color: #051303;
      font-weight: 600;
      word-break: break-all;
      text-align: right;
    }
    .plans {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 28px;
    }
    @media (max-width: 560px) {
      .plans { grid-template-columns: 1fr; }
      .card { padding: 28px 20px; }
    }
    .plan {
      border: 1px solid #E8EAE8;
      padding: 18px;
      background: #FFFFFF;
    }
    .plan-grow {
      border-color: #0F6B54;
      background: #F4F9F7;
    }
    .plan h2 {
      font-size: 14px;
      font-weight: 700;
      margin: 0 0 4px;
      color: #051303;
    }
    .plan-tag {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0F6B54;
      margin: 0 0 10px;
      display: block;
    }
    .plan ul {
      margin: 0;
      padding-left: 16px;
      font-size: 12.5px;
      line-height: 1.65;
      color: #3F3F46;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    .btn {
      display: inline-block;
      padding: 12px 24px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      transition: opacity 0.15s ease;
    }
    .btn:hover { opacity: 0.9; }
    .btn-primary {
      background: #0F6B54;
      color: #FFFFFF;
    }
    .btn-secondary {
      background: #FFFFFF;
      color: #051303;
      border: 1px solid #E8EAE8;
    }
    .footer {
      text-align: center;
      font-size: 11px;
      color: #71717A;
      margin-top: 20px;
    }
    .footer a {
      color: #52525B;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <a href="https://gosme.my" class="brand">
      <span class="brand-mark">G</span>
      <span class="brand-text">GOSME</span>
    </a>

    <div class="card">
      <p class="eyebrow">{{ $eyebrow ?? 'Pengesahan Akaun' }}</p>
      <h1>{{ $heading ?? 'E-mel anda berjaya disahkan' }}</h1>
      <p class="lead">{{ $message }}</p>

      @if (!empty($email))
      <div class="account-box">
        <div class="account-row">
          <span class="account-label">E-mel Akaun</span>
          <span class="account-value">{{ $email }}</span>
        </div>
        <div class="account-row">
          <span class="account-label">Pelan Semasa</span>
          <span class="account-value">Starter (Percuma)</span>
        </div>
        <div class="account-row">
          <span class="account-label">Status</span>
          <span class="account-value" style="color:#0F6B54;">Aktif &amp; Disahkan</span>
        </div>
      </div>
      @endif

      @if (!$isError)
      <div class="plans">
        <div class="plan">
          <span class="plan-tag">Termasuk Sekarang</span>
          <h2>Pelan Starter (RM0)</h2>
          <ul>
            <li>1 laman web &amp; subdomain <strong>.gosme.my</strong></li>
            <li>Editor visual seret &amp; lepas (GrapesJS)</li>
            <li>Integrasi butang WhatsApp terus</li>
            <li>Penjanaan reka bentuk AI permulaan</li>
          </ul>
        </div>
        <div class="plan plan-grow">
          <span class="plan-tag">Disyorkan untuk Berkembang</span>
          <h2>Pelan Grow</h2>
          <ul>
            <li>Sambung <strong>custom domain</strong> sendiri</li>
            <li>Buang / ubah teks kredit footer GOSME</li>
            <li>Lebih banyak gambar AI &amp; kuota laman</li>
            <li>Sokongan keutamaan &amp; analitik lanjut</li>
          </ul>
        </div>
      </div>
      @endif

      <div class="actions">
        @if (!$isError)
          <a href="https://app.gosme.my/studio" class="btn btn-primary">Masuk ke GOSME Studio</a>
          <a href="https://gosme.my/harga" class="btn btn-secondary">Lihat Pelan Grow</a>
        @else
          <a href="https://app.gosme.my/login" class="btn btn-primary">Log Masuk Semula</a>
          <a href="https://gosme.my" class="btn btn-secondary">Kembali ke gosme.my</a>
        @endif
      </div>
    </div>

    <div class="footer">
      &copy; {{ date('Y') }} GOSME · <a href="https://gosme.my">gosme.my</a> · Bantuan: <a href="mailto:support@gosme.my">support@gosme.my</a>
    </div>
  </div>
</body>
</html>
