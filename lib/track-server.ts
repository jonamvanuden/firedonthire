import { getPayloadClient } from "./content";

export type ServerEventType = "like" | "comment" | "newsletter_signup" | "lead";

/** Records an event from server code. Never throws — analytics must not break the app. */
export async function recordEvent(data: { type: ServerEventType } & Record<string, unknown>) {
  try {
    const payload = await getPayloadClient();
    await payload.create({ collection: "events", data: data as any });
  } catch (e) {
    console.error("[track]", e);
  }
}

/** Slug + narrative slug for a post id. */
export async function postContext(postId: number | string) {
  try {
    const payload = await getPayloadClient();
    const post: any = await payload.findByID({ collection: "posts", id: postId, depth: 1 });
    return {
      post: post?.slug as string | undefined,
      path: post?.slug ? `/blog/${post.slug}` : undefined,
      narrative: (post?.narrative && typeof post.narrative === "object" ? post.narrative.slug : undefined) as
        | string
        | undefined,
    };
  } catch {
    return {};
  }
}

export async function postContextBySlug(slug: string) {
  const payload = await getPayloadClient();
  const res = await payload.find({ collection: "posts", where: { slug: { equals: slug } }, limit: 1, depth: 1 });
  const post: any = res.docs[0];
  return post ? postContext(post.id) : {};
}
