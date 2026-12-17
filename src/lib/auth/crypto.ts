import { argon2idAsync } from "@noble/hashes/argon2.js";

const ARGON2_M = 16384; // 16 MiB — compatible with Cloudflare Workers 128 MiB isolate limit
const ARGON2_T = 2;
const ARGON2_P = 1;
const ARGON2_DK_LEN = 32;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Hash a password with Argon2id and return a standard PHC-formatted string.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);

  const derived = await argon2idAsync(password, salt, {
    t: ARGON2_T,
    m: ARGON2_M,
    p: ARGON2_P,
    dkLen: ARGON2_DK_LEN,
  });

  return `$argon2id$v=19$m=${ARGON2_M},t=${ARGON2_T},p=${ARGON2_P}$${toBase64(salt)}$${toBase64(derived)}`;
}

/**
 * Verify a plaintext password against a PHC-formatted Argon2id hash.
 */
export async function verifyPassword(password: string, phcHash: string): Promise<boolean> {
  const parts = phcHash.split("$");
  // Expected: ["", "argon2id", "v=19", "m=...,t=...,p=...", "<salt>", "<hash>"]
  if (parts.length !== 6 || parts[1] !== "argon2id") {
    return false;
  }

  const paramPart = parts[3] ?? "";
  const saltPart = parts[4] ?? "";
  const hashPart = parts[5] ?? "";

  const params = Object.fromEntries(
    paramPart.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k, Number(v)];
    })
  );

  const m = params.m;
  const t = params.t;
  const p = params.p;
  if (!m || !t || !p || !Number.isFinite(m) || !Number.isFinite(t) || !Number.isFinite(p)) {
    return false;
  }

  try {
    const salt = fromBase64(saltPart);
    const expected = fromBase64(hashPart);
    const derived = await argon2idAsync(password, salt, {
      t,
      m,
      p,
      dkLen: expected.length,
    });
    return constantTimeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Generate a high-entropy 32-byte random session token (base64url).
 */
export function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Hash a session token with HMAC-SHA-256 (when secret is configured) or SHA-256
 * before storing or looking up in D1.
 */
export async function hashSessionToken(rawToken: string, secret?: string): Promise<string> {
  const encoded = new TextEncoder().encode(rawToken);
  let bytes: Uint8Array;

  if (secret && secret.length > 0) {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sig = await crypto.subtle.sign("HMAC", key, encoded);
    bytes = new Uint8Array(sig);
  } else {
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    bytes = new Uint8Array(digest);
  }

  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
