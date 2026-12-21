<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sahkan E-mel Anda — GOSME</title>
</head>
<body style="margin:0;padding:0;background-color:#F9F9F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#18181B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F9F9F8;padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;background-color:#FFFFFF;border:1px solid #E8EAE8;">
          <!-- Header -->
          <tr>
            <td style="padding:28px 32px;border-bottom:1px solid #E8EAE8;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="width:28px;height:28px;background-color:#0F6B54;border-radius:999px;text-align:center;vertical-align:middle;color:#FFFFFF;font-size:14px;font-weight:700;">
                    G
                  </td>
                  <td style="padding-left:10px;font-size:16px;font-weight:700;letter-spacing:-0.02em;color:#051303;">
                    GOSME
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:36px 32px 28px;">
              <p style="margin:0 0 8px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:#0F6B54;font-weight:600;">
                Pengesahan Akaun
              </p>
              <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:600;letter-spacing:-0.02em;color:#051303;">
                Selamat datang ke GOSME
              </h1>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#52525B;">
                Terima kasih kerana mendaftar bersama GOSME. Sila tekan butang di bawah untuk mengesahkan alamat e-mel anda dan mula membina laman web perniagaan anda.
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 28px;">
                <tr>
                  <td style="background-color:#0F6B54;border-radius:999px;">
                    <a href="{{ $url }}" target="_blank" style="display:inline-block;padding:12px 28px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;letter-spacing:0.01em;">
                      Sahkan Alamat E-mel
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 24px;font-size:13px;line-height:1.6;color:#71717A;">
                Jika anda tidak mendaftar akaun GOSME, anda boleh abaikan e-mel ini — tiada tindakan lanjut diperlukan.
              </p>

              <!-- Signature -->
              <div style="border-top:1px solid #E8EAE8;padding-top:20px;">
                <p style="margin:0;font-size:14px;line-height:1.5;color:#051303;">
                  Salam hormat,<br>
                  <strong>Khairul Haizam - CEO GO SME</strong>
                </p>
              </div>
            </td>
          </tr>

          <!-- Fallback URL -->
          <tr>
            <td style="padding:20px 32px;background-color:#F9F9F8;border-top:1px solid #E8EAE8;">
              <p style="margin:0 0 6px;font-size:11px;line-height:1.5;color:#71717A;">
                Jika butang di atas tidak berfungsi, salin dan tampal pautan berikut ke dalam pelayar web anda:
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;word-break:break-all;color:#0F6B54;">
                <a href="{{ $url }}" style="color:#0F6B54;text-decoration:underline;">{{ $url }}</a>
              </p>
            </td>
          </tr>
        </table>

        <!-- Footer -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;padding-top:16px;">
          <tr>
            <td align="center" style="font-size:11px;line-height:1.5;color:#A1A1AA;">
              &copy; {{ date('Y') }} GOSME · <a href="https://gosme.my" style="color:#71717A;text-decoration:none;">gosme.my</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
