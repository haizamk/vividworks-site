@extends('emails.layout')

@section('title', ($subjectLine ?? 'Notifikasi') . ' — GOSME')

@section('content')
  @if (!empty($eyebrow))
    <p style="margin:0 0 8px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:#0F6B54;font-weight:600;">
      {{ $eyebrow }}
    </p>
  @endif

  <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:600;letter-spacing:-0.02em;color:#051303;">
    {{ $heading ?? 'Makluman daripada GOSME' }}
  </h1>

  @foreach (($lines ?? []) as $line)
    <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#52525B;">
      {{ $line }}
    </p>
  @endforeach

  @if (!empty($actionUrl) && !empty($actionText))
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0;">
      <tr>
        <td style="background-color:#0F6B54;border-radius:999px;">
          <a href="{{ $actionUrl }}" target="_blank" style="display:inline-block;padding:12px 28px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;letter-spacing:0.01em;">
            {{ $actionText }}
          </a>
        </td>
      </tr>
    </table>
  @endif
@endsection

@if (!empty($actionUrl))
@section('fallback')
  <p style="margin:0 0 6px;font-size:11px;line-height:1.5;color:#71717A;">
    Jika butang di atas tidak berfungsi, salin dan tampal pautan berikut ke dalam pelayar web anda:
  </p>
  <p style="margin:0;font-size:11px;line-height:1.5;word-break:break-all;color:#0F6B54;">
    <a href="{{ $actionUrl }}" style="color:#0F6B54;text-decoration:underline;">{{ $actionUrl }}</a>
  </p>
@endsection
@endif
