export type SaasBridge = {
  loginUrl: string;
  registerUrl: string;
  editorUrl: string;
  live: boolean;
};

export function resolveSaasEndpoint(explicit: string, baseUrl: string, path: string): string {
  const direct = explicit.trim();
  if (direct) {
    try {
      const url = new URL(direct);
      if (url.protocol === "http:" || url.protocol === "https:") return direct;
    } catch {
      return "";
    }
  }

  const base = baseUrl.trim().replace(/\/$/, "");
  if (!base) return "";

  const segment = path.startsWith("/") ? path : `/${path}`;
  try {
    return new URL(segment, `${base}/`).href;
  } catch {
    return "";
  }
}

export function saasBridgeFromEnv(env: {
  VITE_SAAS_APP_BASE_URL?: string;
  VITE_SITE_URL?: string;
  VITE_SAAS_LOGIN_URL?: string;
  VITE_SAAS_REGISTER_URL?: string;
  VITE_SAAS_EDITOR_URL?: string;
}): SaasBridge {
  const saasBase = (env.VITE_SAAS_APP_BASE_URL ?? "").trim();
  const siteBase = (env.VITE_SITE_URL ?? "").trim().replace(/\/$/, "");
  const base = saasBase || siteBase;
  const loginUrl = resolveSaasEndpoint(env.VITE_SAAS_LOGIN_URL ?? "", base, "/login");
  const registerUrl = resolveSaasEndpoint(env.VITE_SAAS_REGISTER_URL ?? "", base, "/register");
  const editorUrl = resolveSaasEndpoint(env.VITE_SAAS_EDITOR_URL ?? "", base, "/wizard");

  return {
    loginUrl,
    registerUrl,
    editorUrl,
    live: Boolean(loginUrl && registerUrl),
  };
}