import { agentAuthorized, unauthorized } from "@/lib/agent-auth";
import { getPayloadClient } from "@/lib/content";
import { listNarratives, listTaxonomy } from "@/lib/publish";

/**
 * GET /api/agent/context — what an agent needs before writing:
 * existing titles (avoid duplicates, link internally), categories, tags, narratives.
 */
export async function GET(req: Request) {
  if (!agentAuthorized(req)) return unauthorized();
  const payload = await getPayloadClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://firedonthire.com";
  const [posts, taxonomy, narratives] = await Promise.all([
    payload.find({ collection: "posts", sort: "-publishedAt", limit: 100, depth: 0, draft: true }),
    listTaxonomy(),
    listNarratives(),
  ]);
  return Response.json({
    site,
    posts: (posts.docs as any[]).map((p) => ({
      title: p.title,
      slug: p.slug,
      url: `${site}/blog/${p.slug}`,
      status: p._status,
      excerpt: p.excerpt,
    })),
    ...taxonomy,
    narratives,
  });
}
