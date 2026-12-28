export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function isHtmlNavigationRequest(request: Request, relativePath: string): boolean {
  if (!relativePath.endsWith(".html")) {
    return false;
  }
  const accept = (request.headers.get("Accept") ?? "").toLowerCase();
  return accept.includes("text/html");
}

export function renderUnpublishedHtml(host: string, parentHost: string): string {
  const safeHost = escapeHtml(host);
  const safeParentHost = escapeHtml(parentHost);
  const studioUrl = `https://app.${safeParentHost}/studio`;
  const homeUrl = `https://${safeParentHost}`;

  return `<!doctype html>
<html lang="ms">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Laman web ini belum diterbitkan — ${safeHost}</title>
    <style>
      :root {
        color-scheme: light;
        --brand: #0b7a5c;
        --brand-hover: #059669;
        --bg: #faf9f6;
        --surface: #ffffff;
        --ink: #18181b;
        --muted: #52525b;
        --border: #e5e3dc;
        --badge-bg: #fef3c7;
        --badge-ink: #78350f;
        --callout-bg: #edf7f2;
        --callout-border: #cfe5da;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px 16px;
        background: var(--bg);
        color: var(--ink);
        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        line-height: 1.55;
      }
      main {
        width: 100%;
        max-width: 520px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 20px;
        padding: 32px 28px;
        box-shadow: 0 10px 30px rgba(24, 24, 27, 0.05);
      }
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 999px;
        background: var(--badge-bg);
        color: var(--badge-ink);
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.01em;
      }
      .dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: #d97706;
      }
      h1 {
        margin: 18px 0 10px;
        font-size: 24px;
        line-height: 1.25;
        letter-spacing: -0.02em;
      }
      p {
        margin: 0;
        color: var(--muted);
        font-size: 14px;
      }
      p strong {
        color: var(--ink);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 13px;
        word-break: break-word;
      }
      .callout {
        margin-top: 20px;
        padding: 14px 16px;
        border-radius: 12px;
        background: var(--callout-bg);
        border: 1px solid var(--callout-border);
        font-size: 13px;
        color: #134e3e;
      }
      .actions {
        margin-top: 24px;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
      }
      .btn-primary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 10px 18px;
        border-radius: 10px;
        background: var(--brand);
        color: #ffffff;
        font-size: 14px;
        font-weight: 700;
        text-decoration: none;
        transition: background-color 0.15s ease;
      }
      .btn-primary:hover { background: var(--brand-hover); }
      .link-secondary {
        display: inline-flex;
        align-items: center;
        padding: 10px 12px;
        color: var(--brand);
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
      }
      .link-secondary:hover { text-decoration: underline; }
      footer {
        margin-top: 24px;
        padding-top: 16px;
        border-top: 1px solid var(--border);
        font-size: 12px;
        color: #71717a;
      }
      footer a {
        color: var(--ink);
        font-weight: 600;
        text-decoration: none;
      }
      footer a:hover { text-decoration: underline; }
    </style>
  </head>
  <body>
    <main>
      <span class="badge"><span class="dot" aria-hidden="true"></span>Draf · Belum Diterbitkan</span>
      <h1>Laman web ini belum diterbitkan</h1>
      <p>
        Alamat <strong>${safeHost}</strong> telah ditempah di GOSME, tetapi pemiliknya masih menyunting draf laman web ini.
      </p>
      <div class="callout">
        Adakah anda pemilik laman ini? Log masuk ke GOSME Studio, buka Editor GrapesJS, dan klik &ldquo;Terbitkan&rdquo; untuk mengaktifkan laman web anda.
      </div>
      <div class="actions">
        <a class="btn-primary" href="${studioUrl}">Buka GOSME Studio</a>
        <a class="link-secondary" href="${homeUrl}">Ketahui lebih lanjut di ${safeParentHost}</a>
      </div>
      <footer>
        Dikuasakan oleh <a href="${homeUrl}">${safeParentHost}</a>
      </footer>
    </main>
  </body>
</html>`;
}

export function unpublishedHtmlResponse(request: Request, host: string, parentHost: string): Response {
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
  });

  if (request.method === "HEAD") {
    return new Response(null, { status: 404, headers });
  }

  return new Response(renderUnpublishedHtml(host, parentHost), {
    status: 404,
    headers,
  });
}
