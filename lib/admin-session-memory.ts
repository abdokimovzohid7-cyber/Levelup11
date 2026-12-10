// Holds the server-issued admin/instructor session token in JS memory only
// (never persisted to localStorage or sessionStorage).
// Complements the HttpOnly session cookie so SPA navigation works reliably
// across Vercel serverless instances and strict mobile/iframe browsers.

let memoryAdminToken: string | null = null;

export function setMemoryAdminToken(token: string | null): void {
  memoryAdminToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function getMemoryAdminToken(): string | null {
  return memoryAdminToken;
}

export function clearMemoryAdminToken(): void {
  memoryAdminToken = null;
}

export function buildAdminAuthHeaders(
  extra: Record<string, string> = {},
): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (memoryAdminToken) {
    headers.Authorization = `Bearer ${memoryAdminToken}`;
  }
  return headers;
}
