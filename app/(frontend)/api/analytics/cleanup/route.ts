import { getPayloadClient } from "@/lib/content";

/**
 * Deletes analytics events older than ANALYTICS_RETENTION_DAYS (default 395 ≈ 13 months).
 * Call daily from cron:  curl -H "Authorization: Bearer $CRON_SECRET" https://yoursite/api/analytics/cleanup
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  const days = Number(process.env.ANALYTICS_RETENTION_DAYS ?? 395);
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();
  const payload = await getPayloadClient();
  const res = await payload.delete({ collection: "events", where: { createdAt: { less_than: cutoff } } });
  return Response.json({ deleted: res.docs.length, cutoff });
}
