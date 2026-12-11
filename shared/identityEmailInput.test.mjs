import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  IDENTITY_EMAIL_LOWERCASE_NOTE,
  normalizeIdentityEmailInput,
} from "../src/lib/identityEmailInput.ts";

function readRepoFile(relativePath) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

describe("normalizeIdentityEmailInput", () => {
  it("lowercases typed uppercase characters", () => {
    assert.equal(normalizeIdentityEmailInput("Person@Example.com"), "person@example.com");
  });

  it("lowercases pasted mixed-case email and trims whitespace", () => {
    assert.equal(normalizeIdentityEmailInput("  Mixed.Case@Example.com  "), "mixed.case@example.com");
  });
});

describe("identity email UI standard", () => {
  const identityPages = [
    "src/pages/LoginPage.tsx",
    "src/pages/RegisterPage.tsx",
    "src/pages/ForgotPasswordPage.tsx",
    "src/pages/ResetPasswordPage.tsx",
  ];

  it("renders the lowercase warning note via IdentityEmailField on all four forms", () => {
    const fieldSource = readRepoFile("src/components/auth/IdentityEmailField.tsx");
    const noteSource = readRepoFile("src/lib/identityEmailInput.ts");
    assert.ok(noteSource.includes(IDENTITY_EMAIL_LOWERCASE_NOTE));
    assert.match(fieldSource, /IDENTITY_EMAIL_LOWERCASE_NOTE/);

    for (const page of identityPages) {
      const source = readRepoFile(page);
      assert.match(
        source,
        /IdentityEmailField/,
        `${page} must use IdentityEmailField for email normalization and note`,
      );
    }
  });
});