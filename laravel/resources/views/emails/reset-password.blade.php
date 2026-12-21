@extends('emails.layout')

@section('title', 'Tetapkan Semula Kata Laluan — GOSME')

@section('content')
  <p style="margin:0 0 8px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:#0F6B54;font-weight:600;">
    Keselamatan Akaun
  </p>
  <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:600;letter-spacing:-0.02em;color:#051303;">
    Tetapkan semula kata laluan anda
  </h1>
  <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#52525B;">
    Kami menerima permintaan untuk menetapkan semula kata laluan akaun GOSME anda. Sila tekan butang di bawah untuk mencipta kata laluan baharu.
  </p>

  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
    <tr>
      <td style="background-color:#0F6B54;border-radius:999px;">
        <a href="{{ $url }}" target="_blank" style="display:inline-block;padding:12px 28px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;letter-spacing:0.01em;">
          Tetapkan Semula Kata Laluan
        </a>
      </td>
    </tr>
  </table>

  <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#71717A;">
    Pautan ini akan tamat tempoh dalam masa {{ $expireMinutes ?? 60 }} minit.
  </p>
  <p style="margin:0;font-size:13px;line-height:1.6;color:#71717A;">
    Jika anda tidak membuat permintaan ini, abaikan e-mel ini — kata laluan anda kekal selamat dan tidak berubah.
  </p>
@endsection

@section('fallback')
  <p style="margin:0 0 6px;font-size:11px;line-height:1.5;color:#71717A;">
    Jika butang di atas tidak berfungsi, salin dan tampal pautan berikut ke dalam pelayar web anda:
  </p>
  <p style="margin:0;font-size:11px;line-height:1.5;word-break:break-all;color:#0F6B54;">
    <a href="{{ $url }}" style="color:#0F6B54;text-decoration:underline;">{{ $url }}</a>
  </p>
@endsection
