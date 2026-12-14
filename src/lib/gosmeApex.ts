export function isGosmeApexHost(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hostname.toLowerCase() === "gosme.my";
}