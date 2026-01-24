/**
 * Simple HMAC-SHA256 implementation using Web Crypto API.
 * This works in both modern Node.js (v15+) and modern Browsers.
 */
export async function hmacSha256(
  secret: string,
  message: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(message);

  const crypto =
    typeof window !== "undefined" ? window.crypto : (globalThis as any).crypto;

  if (!crypto || !crypto.subtle) {
    throw new Error("Web Crypto API not available");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signatureBuffer = await crypto.subtle.sign("HMAC", key, messageData);

  return Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signRequest(
  token: string,
  method: string,
  path: string,
  body: string,
) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const message = timestamp + method.toUpperCase() + path + body;
  const signature = await hmacSha256(token, message);
  return { signature, timestamp };
}
