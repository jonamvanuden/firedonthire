import { getPayloadClient } from "@/lib/content";

const TYPES = new Set(["pageview", "engagement", "cta_click"]);
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|monitor|curl|wget|python/i;
const DEVICES = new Set(["mobile", "tablet", "desktop"]);

const str = (v: unknown, max = 200) => (typeof v === "string" && v ? v.slice(0, max) : undefined);
const num = (v: unknown, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0;

const empty = () => new Response(null, { status: 204 });

/**
 * Receives client analytics beacons. We do NOT store IP addresses or user agents;
 * the UA is only read here to drop bots.
 */
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return empty();

  let d: Record<string, unknown>;
  try {
    d = await req.json();
  } catch {
    return new Response("bad request", { status: 400 });
  }
  if (!TYPES.has(String(d.type))) return new Response("bad type", { status: 400 });

  const payload = await getPayloadClient();

  if (d.type === "engagement") {
    const pageviewId = str(d.pageviewId, 64);
    if (!pageviewId) return empty();
    const res = await payload.find({
      collection: "events",
      where: { pageviewId: { equals: pageviewId } },
      limit: 1,
      depth: 0,
    });
    const pv: any = res.docs[0];
    if (pv) {
      await payload.update({
        collection: "events",
        id: pv.id,
        data: {
          readSeconds: Math.max(pv.readSeconds ?? 0, num(d.readSeconds, 3600)),
          scrollDepth: Math.max(pv.scrollDepth ?? 0, num(d.scrollDepth, 100)),
        } as any,
      });
    }
    return empty();
  }

  const consented = d.consented === true;
  await payload.create({
    collection: "events",
    data: {
      type: d.type,
      path: str(d.path),
      post: str(d.post, 120),
      narrative: str(d.narrative, 80),
      variant: str(d.variant, 80),
      cta: str(d.cta, 80),
      utmSource: str(d.utmSource, 100),
      utmMedium: str(d.utmMedium, 100),
      utmCampaign: str(d.utmCampaign, 100),
      utmContent: str(d.utmContent, 100),
      referrer: str(d.referrer, 120),
      device: DEVICES.has(String(d.device)) ? d.device : undefined,
      consented,
      visitorId: consented ? str(d.visitorId, 64) : undefined,
      sessionId: consented ? str(d.sessionId, 64) : undefined,
      pageviewId: str(d.pageviewId, 64),
    } as any,
  });

  return empty();
}
