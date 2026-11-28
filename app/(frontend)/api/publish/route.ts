import { createPost, updatePost } from "@/lib/publish";

/**
 * Plain REST publishing (for scripts, n8n, curl):
 *   curl -X POST https://firedonthire.com/api/publish \
 *     -H "Authorization: Bearer $PUBLISH_API_KEY" -H "Content-Type: application/json" \
 *     -d '{"markdown":"# Title\n\nBody…","category":"Automation","narrative":"speed","publish":false}'
 * Send {"slug":"existing-slug", ...} with method PATCH to update.
 */
function authorized(req: Request) {
  const key = process.env.PUBLISH_API_KEY;
  return Boolean(key && key.length >= 24 && req.headers.get("authorization") === `Bearer ${key}`);
}

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    return Response.json(await createPost(body), { status: 201 });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    const { slug, ...rest } = await req.json();
    if (!slug) throw new Error("slug is required");
    return Response.json(await updatePost(slug, rest));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}
