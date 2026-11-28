import { agentAuthorized, unauthorized } from "@/lib/agent-auth";
import { getPayloadClient } from "@/lib/content";

/**
 * GET /api/agent/status?posts=1,2,3  (read-only)
 * Backlog size, drafts waiting for approval, and the live status of given post ids.
 */
export async function GET(req: Request) {
  if (!agentAuthorized(req)) return unauthorized();
  const payload = await getPayloadClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://firedonthire.com";
  const ids = (new URL(req.url).searchParams.get("posts") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 100);

  const [shaping, inbox, drafts, posts] = await Promise.all([
    payload.count({ collection: "ideas", where: { stage: { equals: "shaping" } } }),
    payload.count({ collection: "ideas", where: { stage: { equals: "inbox" } } }),
    payload.find({
      collection: "posts",
      where: { and: [{ _status: { equals: "draft" } }, { generatedBy: { equals: "rainmaker" } }] },
      sort: "-updatedAt",
      limit: 20,
      depth: 0,
      draft: true,
    }),
    ids.length
      ? payload.find({ collection: "posts", where: { id: { in: ids } }, limit: 100, depth: 0, draft: true })
      : Promise.resolve({ docs: [] as any[] }),
  ]);

  return Response.json({
    backlog: { shaping: shaping.totalDocs, inbox: inbox.totalDocs },
    awaitingApproval: (drafts.docs as any[]).map((p) => ({
      id: p.id,
      title: p.title,
      editUrl: `${site}/admin/collections/posts/${p.id}`,
      updatedAt: p.updatedAt,
    })),
    posts: Object.fromEntries(
      (posts.docs as any[]).map((p) => [
        String(p.id),
        { status: p._status, url: `${site}/blog/${p.slug}`, tweetUrl: p.tweetUrl ?? null },
      ])
    ),
  });
}
