/**
 * Generates a cryptographically random salt (hex string).
 */
export function generateSalt(length = 16): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * Hashes a password with a per-user salt using SHA-256 via Web Crypto API.
 * Uses iterated stretching for basic offline resistance (with transparent local DB security notice in UI).
 */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}::elmasry::${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    let buffer = encoder.encode(input);
    for (let i = 0; i < 64; i++) {
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      buffer = new Uint8Array(digest);
    }
    return Array.from(buffer)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash only if Web Crypto is unavailable
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string
): Promise<boolean> {
  const computed = await hashPassword(password, salt);
  return computed === expectedHash;
}

/**
 * Computes a deterministic integrity checksum string for JSON backups.
 */
export async function computeChecksum(payloadString: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(payloadString));
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 5381;
  for (let i = 0; i < payloadString.length; i++) {
    hash = ((hash << 5) + hash + payloadString.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16);
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
