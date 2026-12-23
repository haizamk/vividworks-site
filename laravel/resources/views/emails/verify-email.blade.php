@extends('emails.layout')

@section('title', 'Sahkan Alamat E-mel Anda — GOSME')

@section('content')
  <p style="margin:0 0 10px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#12D9C0;font-weight:700;">
    Pengesahan Akaun
  </p>
  <h1 style="margin:0 0 16px;font-size:24px;line-height:1.28;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;">
    Selamat datang ke GOSME
  </h1>
  <p style="margin:0 0 26px;font-size:15px;line-height:1.65;color:#C2D3E8;">
    Terima kasih kerana mendaftar bersama GOSME. Sila tekan butang di bawah untuk mengesahkan alamat e-mel anda dan mula membina laman web perniagaan anda dengan AI.
  </p>

  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 26px;">
    <tr>
      <td style="background-color:#00C987;border-radius:999px;">
        <a href="{{ $url }}" target="_blank" style="display:inline-block;padding:13px 30px;font-size:14px;font-weight:800;color:#071426;text-decoration:none;letter-spacing:0.01em;">
          Sahkan Alamat E-mel
        </a>
      </td>
    </tr>
  </table>

  <p style="margin:0;font-size:13px;line-height:1.6;color:#8EA9C8;">
    Jika anda tidak mendaftar akaun GOSME, anda boleh abaikan e-mel ini — tiada tindakan lanjut diperlukan.
  </p>
@endsection

@section('fallback')
  <p style="margin:0 0 6px;font-size:11px;line-height:1.5;color:#8EA9C8;">
    Jika butang di atas tidak berfungsi, salin dan tampal pautan berikut ke dalam pelayar web anda:
  </p>
  <p style="margin:0;font-size:11px;line-height:1.5;word-break:break-all;color:#12D9C0;">
    <a href="{{ $url }}" style="color:#12D9C0;text-decoration:underline;">{{ $url }}</a>
  </p>
@endsection
