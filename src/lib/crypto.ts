import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "crypto";

function salt(): string {
  const value = process.env.AADHAAR_HASH_SALT;
  if (!value) throw new Error("Missing environment variable AADHAAR_HASH_SALT.");
  return value;
}

/** Strips spaces/dashes and returns the 12 digits, or null if invalid. */
export function normalizeAadhaar(input: unknown): string | null {
  if (typeof input !== "string" && typeof input !== "number") return null;
  const digits = String(input).replace(/[\s-]/g, "");
  return /^\d{12}$/.test(digits) ? digits : null;
}

/** SHA-256(aadhaar + salt). The plain Aadhaar number is never stored. */
export function hashAadhaar(aadhaar: string): string {
  return createHash("sha256").update(aadhaar + salt()).digest("hex");
}

export function aadhaarLast4(aadhaar: string): string {
  return aadhaar.slice(-4);
}

/** Constant-time comparison of two hex hashes. */
export function hashesMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  return bufA.length === bufB.length && bufA.length > 0 && timingSafeEqual(bufA, bufB);
}

/** e.g. "MS-2026-1042" */
export function generateUhid(): string {
  const year = new Date().getFullYear();
  const digits = String(randomInt(0, 10000)).padStart(4, "0");
  return `MS-${year}-${digits}`;
}

/** Cryptographically random URL-safe token for /referral/[token]. */
export function generateReferralToken(): string {
  return randomBytes(24).toString("base64url");
}

/** HMAC used to sign the short-lived patient-access cookie. */
export function signPayload(payload: string): string {
  return createHmac("sha256", salt()).update(payload).digest("base64url");
}
