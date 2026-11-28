import { lookup } from "node:dns/promises";
import net from "node:net";
import { getPayloadClient } from "./content";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["image/avif", "avif"],
]); // no SVG: it can carry scripts

function isPrivateIp(ip: string): boolean {
  if (ip.startsWith("::ffff:")) return isPrivateIp(ip.slice(7));
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  const v = ip.toLowerCase();
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
}

/** Blocks localhost / internal network targets (SSRF protection). */
async function assertPublicUrl(raw: string) {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("Image URL is not a valid URL.");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("Image URL must be http(s).");
  const addrs = await lookup(u.hostname, { all: true }).catch(() => []);
  if (!addrs.length) throw new Error(`Can't resolve image host ${u.hostname}.`);
  if (addrs.some((a) => isPrivateIp(a.address))) throw new Error("Image URL points to a private address.");
  return u;
}

function safeName(base: string, ext: string) {
  const stem = base
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${stem || "image"}-${Date.now().toString(36)}.${ext}`;
}

async function store(buf: Buffer, mimetype: string, nameHint: string, alt?: string) {
  const ext = ALLOWED.get(mimetype);
  if (!ext) throw new Error(`Unsupported image type ${mimetype}. Use JPG, PNG, WebP, GIF or AVIF.`);
  if (buf.length > MAX_BYTES) throw new Error("Image is larger than 10 MB.");
  if (buf.length < 100) throw new Error("Image is empty or invalid.");
  const payload = await getPayloadClient();
  const doc: any = await payload.create({
    collection: "media",
    data: { alt: alt || nameHint } as any,
    file: { data: buf, mimetype, name: safeName(nameHint, ext), size: buf.length },
  });
  return { id: doc.id as number | string, url: doc.url as string };
}

/** Downloads a public image and stores it in the Media library. */
export async function uploadImageFromUrl(url: string, alt?: string) {
  const u = await assertPublicUrl(url);
  const res = await fetch(u, {
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    headers: { "User-Agent": "FireDontHire-ImageFetcher/1.0", Accept: "image/*" },
  });
  if (!res.ok) throw new Error(`Image download failed (${res.status}).`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) throw new Error("Image is larger than 10 MB.");
  const mimetype = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const buf = Buffer.from(await res.arrayBuffer());
  const nameHint = decodeURIComponent(u.pathname.split("/").pop() || "cover");
  return store(buf, mimetype, nameHint, alt);
}

/** Stores a base64 image (raw base64 or a data: URL). */
export async function uploadImageFromBase64(data: string, alt?: string, filename = "cover") {
  const m = data.match(/^data:([^;]+);base64,(.*)$/s);
  const mimetype = (m?.[1] ?? guessMime(filename)).toLowerCase();
  const buf = Buffer.from((m?.[2] ?? data).replace(/\s+/g, ""), "base64");
  return store(buf, mimetype, filename, alt);
}

function guessMime(name: string) {
  const ext = name.toLowerCase().split(".").pop();
  return ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : ext === "avif" ? "image/avif" : "image/jpeg";
}

/** Resolves cover input to a media id (or undefined when none given). */
export async function resolveCover(input: { coverImageUrl?: string; coverImageBase64?: string; coverImageAlt?: string }) {
  if (input.coverImageUrl) return (await uploadImageFromUrl(input.coverImageUrl, input.coverImageAlt)).id;
  if (input.coverImageBase64) return (await uploadImageFromBase64(input.coverImageBase64, input.coverImageAlt)).id;
  return undefined;
}
