interface ImportMetaEnv {
  readonly VITE_APP_SURFACE?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_GOSME_MARKETING_URL?: string;
  readonly VITE_SAAS_APP_BASE_URL?: string;
  readonly VITE_SAAS_LOGIN_URL?: string;
  readonly VITE_SAAS_REGISTER_URL?: string;
  readonly VITE_SAAS_EDITOR_URL?: string;
  readonly VITE_CONTACT_EMAIL?: string;
  readonly VITE_LARAVEL_API_URL?: string;
  readonly VITE_PROD_W1_ENABLED?: string;
  readonly VITE_GRAPES_SPIKE_ENABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
