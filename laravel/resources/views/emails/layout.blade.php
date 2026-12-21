<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>@yield('title', 'GOSME')</title>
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
              @yield('content')

              <!-- Signature -->
              <div style="border-top:1px solid #E8EAE8;padding-top:20px;margin-top:24px;">
                <p style="margin:0;font-size:14px;line-height:1.5;color:#051303;">
                  Salam hormat,<br>
                  <strong>Khairul Haizam - CEO GO SME</strong>
                </p>
              </div>
            </td>
          </tr>

          @hasSection('fallback')
          <tr>
            <td style="padding:20px 32px;background-color:#F9F9F8;border-top:1px solid #E8EAE8;">
              @yield('fallback')
            </td>
          </tr>
          @endif
        </table>

        <!-- Footer -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;padding-top:16px;">
          <tr>
            <td align="center" style="font-size:11px;line-height:1.5;color:#A1A1AA;">
              &copy; {{ date('Y') }} GOSME · <a href="https://gosme.my" style="color:#71717A;text-decoration:none;">gosme.my</a> · Bantuan: <a href="mailto:support@gosme.my" style="color:#71717A;text-decoration:none;">support@gosme.my</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
