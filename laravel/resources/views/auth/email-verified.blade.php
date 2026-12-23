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
      min-height: 100vh;
      padding: 32px 16px;
      background:
        radial-gradient(circle at 14% 18%, rgba(0, 201, 135, 0.22), transparent 44%),
        radial-gradient(circle at 86% 24%, rgba(135, 60, 245, 0.24), transparent 46%),
        radial-gradient(circle at 50% 90%, rgba(33, 200, 243, 0.14), transparent 50%),
        linear-gradient(155deg, #071426 0%, #0A192F 56%, #0D2444 100%);
      color: #FFFFFF;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .wrap {
      max-width: 620px;
      margin: 24px auto;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: #FFFFFF;
      margin-bottom: 28px;
    }
    .brand-mark {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: linear-gradient(135deg, #00C987 0%, #12D9C0 100%);
      color: #071426;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 16px;
      box-shadow: 0 0 20px rgba(0, 201, 135, 0.35);
    }
    .brand-text {
      font-weight: 800;
      font-size: 18px;
      letter-spacing: -0.02em;
    }
    .card {
      background: rgba(16, 36, 71, 0.75);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid {{ $isError ? 'rgba(244, 63, 94, 0.38)' : 'rgba(0, 201, 135, 0.28)' }};
      border-radius: 24px;
      padding: 38px 32px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }
    .eyebrow {
      display: inline-block;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: {{ $isError ? '#FDA4AF' : '#69F0CE' }};
      background: {{ $isError ? 'rgba(244, 63, 94, 0.15)' : 'rgba(0, 201, 135, 0.14)' }};
      border: 1px solid {{ $isError ? 'rgba(244, 63, 94, 0.35)' : 'rgba(0, 201, 135, 0.35)' }};
      margin: 0 0 16px;
    }
    h1 {
      font-size: 28px;
      line-height: 1.22;
      font-weight: 900;
      letter-spacing: -0.03em;
      color: #FFFFFF;
      margin: 0 0 12px;
    }
    .lead {
      font-size: 15px;
      line-height: 1.65;
      color: #C2D3E8;
      margin: 0 0 24px;
    }
    .account-box {
      background: rgba(11, 30, 56, 0.85);
      border: 1px solid rgba(143, 201, 255, 0.2);
      border-radius: 16px;
      padding: 16px 20px;
      margin-bottom: 24px;
    }
    .account-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      padding: 6px 0;
    }
    .account-label {
      color: #8EA9C8;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .account-value {
      color: #FFFFFF;
      font-weight: 700;
      word-break: break-all;
      text-align: right;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 13px 26px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 800;
      text-decoration: none;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .btn:hover { transform: translateY(-1px); }
    .btn-primary {
      background: linear-gradient(135deg, #00C987 0%, #12D9C0 100%);
      color: #071426;
      box-shadow: 0 10px 26px rgba(0, 201, 135, 0.28);
    }
    .btn-secondary {
      background: rgba(11, 30, 56, 0.65);
      color: #E2ECF8;
      border: 1px solid rgba(143, 201, 255, 0.3);
    }
    .footer {
      text-align: center;
      font-size: 12px;
      color: #8EA9C8;
      margin-top: 24px;
    }
    .footer a {
      color: #12D9C0;
      text-decoration: none;
      font-weight: 600;
    }
    @media (max-width: 560px) {
      .card { padding: 28px 20px; border-radius: 20px; }
      .actions { flex-direction: column; align-items: stretch; }
      .btn { text-align: center; }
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
          <span class="account-label">Status</span>
          <span class="account-value" style="color:#69F0CE;">Aktif &amp; Disahkan</span>
        </div>
      </div>
      @endif

      <div class="actions">
        @if (!$isError)
          <a href="https://app.gosme.my/studio" class="btn btn-primary">Masuk ke GOSME Studio</a>
          <a href="https://gosme.my/pricing" class="btn btn-secondary">Lihat Pakej GOSME</a>
        @else
          <a href="https://app.gosme.my/verify-email?status=expired" class="btn btn-primary">Hantar Semula Pautan</a>
          <a href="https://app.gosme.my/login" class="btn btn-secondary">Log Masuk ke Akaun</a>
        @endif
      </div>
    </div>

    <div class="footer">
      &copy; {{ date('Y') }} GOSME by VividWorks · <a href="https://gosme.my">gosme.my</a> · Bantuan: <a href="mailto:support@gosme.my">support@gosme.my</a>
    </div>
  </div>
</body>
</html>
