<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>@yield('title', 'GOSME')</title>
</head>
<body style="margin:0;padding:0;background-color:#071426;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#E2ECF8;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#071426;padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#0A192F;border:1px solid #1E3A5F;border-radius:20px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:26px 32px;background-color:#0D2444;border-bottom:1px solid #1E3A5F;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="width:32px;height:32px;background-color:#00C987;border-radius:8px;text-align:center;vertical-align:middle;color:#071426;font-size:16px;font-weight:900;">
                    G
                  </td>
                  <td style="padding-left:10px;font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;">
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
              <div style="border-top:1px solid #1E3A5F;padding-top:20px;margin-top:28px;">
                <p style="margin:0;font-size:14px;line-height:1.5;color:#C2D3E8;">
                  Salam hormat,<br>
                  <strong style="color:#FFFFFF;">Khairul Haizam - CEO GOSME</strong>
                </p>
              </div>
            </td>
          </tr>

          @hasSection('fallback')
          <tr>
            <td style="padding:20px 32px;background-color:#071426;border-top:1px solid #1E3A5F;">
              @yield('fallback')
            </td>
          </tr>
          @endif
        </table>

        <!-- Footer -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;padding-top:18px;">
          <tr>
            <td align="center" style="font-size:11px;line-height:1.5;color:#8EA9C8;">
              &copy; {{ date('Y') }} GOSME by VividWorks · <a href="https://gosme.my" style="color:#12D9C0;text-decoration:none;">gosme.my</a> · Bantuan: <a href="mailto:support@gosme.my" style="color:#12D9C0;text-decoration:none;">support@gosme.my</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
