/** Matches backend `User::normalizeEmail()` — trim and lowercase for identity forms. */
export function normalizeIdentityEmailInput(value: string): string {
  return value.trim().toLowerCase();
}

export const IDENTITY_EMAIL_LOWERCASE_NOTE =
  "Nota: Alamat e-mel akan ditukar kepada huruf kecil secara automatik. Penggunaan huruf besar tidak dikekalkan.";