// pragma: allowlist secret
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLATFORM_STAFF_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}