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

/** Detects the real image type from the file's first bytes. */
function sniff(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buf.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
  if (buf.subarray(4, 12).toString("ascii").startsWith("ftypavi")) return "image/avif";
  return null;
}

/** Downloads a public image (following up to 5 redirects, each re-checked) and stores it in Media. */
export async function uploadImageFromUrl(url: string, alt?: string, fileName?: string) {
  let current = url;
  let res: Response | null = null;
  for (let hop = 0; hop <= 5; hop++) {
    const u = await assertPublicUrl(current);
    res = await fetch(u, {
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; FireDontHire-ImageFetcher/1.0)",
        Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
      },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      current = new URL(res.headers.get("location")!, u).toString();
      continue;
    }
    break;
  }
  if (!res) throw new Error("Image download failed.");
  if (res.status >= 300 && res.status < 400) throw new Error("Too many redirects for image URL.");
  if (!res.ok) throw new Error(`Image download failed (HTTP ${res.status}).`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) throw new Error("Image is larger than 10 MB.");
  const buf = Buffer.from(await res.arrayBuffer());
  const declared = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const mimetype = sniff(buf) ?? declared;
  if (declared.startsWith("text/html") && !sniff(buf)) {
    throw new Error("That URL is a web page, not an image. Use the direct image link (right-click the image → Copy image address).");
  }
  const nameHint = fileName || decodeURIComponent(new URL(current).pathname.split("/").pop() || "cover");
  return store(buf, mimetype, nameHint, alt);
}

/** Stores a base64 image (raw base64 or a data: URL). */
export async function uploadImageFromBase64(data: string, alt?: string, filename = "cover") {
  const m = data.match(/^data:([^;]+);base64,(.*)$/s);
  const buf = Buffer.from((m?.[2] ?? data).replace(/\s+/g, ""), "base64");
  const mimetype = sniff(buf) ?? (m?.[1] ?? guessMime(filename)).toLowerCase();
  return store(buf, mimetype, filename, alt);
}

function guessMime(name: string) {
  const ext = name.toLowerCase().split(".").pop();
  return ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : ext === "avif" ? "image/avif" : "image/jpeg";
}

/** A file attached in ChatGPT, passed to the tool via `openai/fileParams`. */
export type ChatFileRef = { download_url?: string; file_id?: string; mime_type?: string; file_name?: string };

/** Resolves cover input to a media id (or undefined when none given). */
export async function resolveCover(input: {
  coverImageFile?: ChatFileRef | null;
  coverImageUrl?: string;
  coverImageBase64?: string;
  coverImageAlt?: string;
}) {
  const f = input.coverImageFile;
  if (f?.download_url) return (await uploadImageFromUrl(f.download_url, input.coverImageAlt, f.file_name || "cover")).id;
  if (f && !f.download_url) throw new Error("The attached file came without a download link — re-attach the image and try again.");
  if (input.coverImageUrl) return (await uploadImageFromUrl(input.coverImageUrl, input.coverImageAlt)).id;
  if (input.coverImageBase64) return (await uploadImageFromBase64(input.coverImageBase64, input.coverImageAlt)).id;
  return undefined;
}
