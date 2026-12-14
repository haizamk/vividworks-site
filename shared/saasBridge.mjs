/**
 * Node test shim — keep aligned with `src/lib/saasBridge.ts`.
 * @typedef {{ loginUrl: string, registerUrl: string, editorUrl: string, live: boolean }} SaasBridge
 */

/**
 * @param {string} explicit
 * @param {string} baseUrl
 * @param {string} path
 * @returns {string}
 */
export function resolveSaasEndpoint(explicit, baseUrl, path) {
  const direct = typeof explicit === "string" ? explicit.trim() : "";
  if (direct) {
    try {
      const url = new URL(direct);
      if (url.protocol === "http:" || url.protocol === "https:") return direct;
    } catch {
      return "";
    }
  }

  const base = typeof baseUrl === "string" ? baseUrl.trim().replace(/\/$/, "") : "";
  if (!base) return "";

  const segment = path.startsWith("/") ? path : `/${path}`;
  try {
    return new URL(segment, `${base}/`).href;
  } catch {
    return "";
  }
}

/**
 * @param {Record<string, string | undefined>} env
 * @returns {SaasBridge}
 */
export function saasBridgeFromEnv(env) {
  const saasBase = typeof env.VITE_SAAS_APP_BASE_URL === "string" ? env.VITE_SAAS_APP_BASE_URL.trim() : "";
  const siteBase =
    typeof env.VITE_SITE_URL === "string" ? env.VITE_SITE_URL.trim().replace(/\/$/, "") : "";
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