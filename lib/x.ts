import crypto from "node:crypto";

/**
 * Minimal X (Twitter) API v2 client: create a post as the account that owns the tokens.
 * Uses OAuth 1.0a user context — set in .env (from developer.x.com → your app → Keys and tokens):
 *   X_API_KEY, X_API_SECRET           (Consumer Keys)
 *   X_ACCESS_TOKEN, X_ACCESS_SECRET   (Access Token and Secret — generate with Read and write permission)
 */

const enc = (s: string) =>
  encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

export function xConfigured() {
  return Boolean(
    process.env.X_API_KEY && process.env.X_API_SECRET && process.env.X_ACCESS_TOKEN && process.env.X_ACCESS_SECRET
  );
}

function authHeader(method: string, url: string) {
  const oauth: Record<string, string> = {
    oauth_consumer_key: process.env.X_API_KEY!,
    oauth_nonce: crypto.randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: process.env.X_ACCESS_TOKEN!,
    oauth_version: "1.0",
  };
  // JSON body is not part of the signature for OAuth 1.0a.
  const params = Object.keys(oauth)
    .sort()
    .map((k) => `${enc(k)}=${enc(oauth[k])}`)
    .join("&");
  const base = [method.toUpperCase(), enc(url), enc(params)].join("&");
  const key = `${enc(process.env.X_API_SECRET!)}&${enc(process.env.X_ACCESS_SECRET!)}`;
  oauth.oauth_signature = crypto.createHmac("sha1", key).update(base).digest("base64");
  return (
    "OAuth " +
    Object.keys(oauth)
      .sort()
      .map((k) => `${enc(k)}="${enc(oauth[k])}"`)
      .join(", ")
  );
}

/** Posts text to X. Returns the URL of the new post. */
export async function postToX(text: string): Promise<{ id: string; url: string }> {
  if (!xConfigured()) throw new Error("X API keys are not configured (X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET).");
  const url = "https://api.x.com/2/tweets";
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: authHeader("POST", url), "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(20000),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || !data?.data?.id) {
    const msg = data?.detail || data?.title || data?.errors?.[0]?.message || `HTTP ${res.status}`;
    throw new Error(`X post failed: ${msg}`);
  }
  const handle = process.env.X_HANDLE?.replace(/^@/, "") || "i/web";
  return { id: data.data.id, url: `https://x.com/${handle}/status/${data.data.id}` };
}

/** Fits tweet text + link into 280 chars (links count as 23). */
export function composeTweet(text: string, link: string) {
  const max = 280 - 23 - 2;
  const t = text.trim().length > max ? text.trim().slice(0, max - 1).replace(/\s+\S*$/, "") + "…" : text.trim();
  return `${t}\n\n${link}`;
}
