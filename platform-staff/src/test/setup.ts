// pragma: allowlist secret
import { afterEach } from "vitest";

const STUDIO_KEY = "vividworks.auth.session";

afterEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

export function seedStudioSession() {
  localStorage.setItem(STUDIO_KEY, JSON.stringify({ token: "studio-token", email: "c@x.com", emailVerified: true }));
}

export { STUDIO_KEY };