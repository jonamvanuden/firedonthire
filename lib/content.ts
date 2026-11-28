import { getPayload } from "payload";
import config from "@payload-config";

export type ArtVariant = "agents" | "workflow" | "strategy";

export type PostSummary = {
  id: number | string;
  slug: string;
  title: string;
  excerpt: string;
  category: Term | null;
  tags: Term[];
  publishedAt: string;
  readTime: number;
  art: ArtVariant;
  coverUrl: string | null;
  narrative: string | null;
};

export type Term = { id: number | string; name: string; slug: string; color?: string };

export type HeroNarrative = { slug: string; headline: string; highlight: string; subline: string };

export type PostFull = PostSummary & { content: any };

export type CommentItem = {
  id: number | string;
  authorId: string;
  authorName: string;
  authorImage: string | null;
  body: string;
  createdAt: string;
};

export const getPayloadClient = () => getPayload({ config });

function toTerm(t: any): Term | null {
  return t && typeof t === "object" ? { id: t.id, name: t.name, slug: t.slug, color: t.color ?? undefined } : null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toSummary(doc: any): PostSummary {
  const cover = doc.coverImage && typeof doc.coverImage === "object" ? doc.coverImage.url : null;
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt,
    category: toTerm(doc.category),
    tags: Array.isArray(doc.tags) ? (doc.tags.map(toTerm).filter(Boolean) as Term[]) : [],
    publishedAt: doc.publishedAt ?? doc.createdAt,
    readTime: doc.readTime ?? 5,
    art: (doc.art as ArtVariant) ?? "agents",
    coverUrl: cover ?? null,
    narrative: doc.narrative && typeof doc.narrative === "object" ? doc.narrative.slug : null,
  };
}

export async function getHeroNarratives(): Promise<HeroNarrative[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "narratives",
    where: { heroActive: { equals: true } },
    pagination: false,
    depth: 0,
  });
  return res.docs
    .filter((d: any) => d.heroHeadline)
    .map((d: any) => ({
      slug: d.slug,
      headline: d.heroHeadline,
      highlight: d.heroHighlight ?? "",
      subline: d.heroSubline ?? "",
    }));
}

async function termBySlug(collection: "categories" | "tags", slug?: string) {
  if (!slug) return null;
  const payload = await getPayloadClient();
  const res = await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0 });
  return toTerm(res.docs[0]);
}

export async function getPosts(
  limit = 50,
  filter: { category?: string; tag?: string } = {}
): Promise<PostSummary[]> {
  const payload = await getPayloadClient();
  const and: any[] = [{ _status: { equals: "published" } }];
  if (filter.category) {
    const c = await termBySlug("categories", filter.category);
    if (!c) return [];
    and.push({ category: { equals: c.id } });
  }
  if (filter.tag) {
    const t = await termBySlug("tags", filter.tag);
    if (!t) return [];
    and.push({ tags: { in: [t.id] } });
  }
  const res = await payload.find({ collection: "posts", where: { and }, sort: "-publishedAt", limit, depth: 1 });
  return res.docs.map(toSummary);
}

export { termBySlug };

export async function getCategories(): Promise<Term[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({ collection: "categories", pagination: false, depth: 0, sort: "name" });
  return res.docs.map(toTerm).filter(Boolean) as Term[];
}

/** Posts sharing tags (or the category) with the given post. */
export async function getRelatedPosts(post: PostSummary, limit = 3): Promise<PostSummary[]> {
  const payload = await getPayloadClient();
  const or: any[] = [];
  if (post.tags.length) or.push({ tags: { in: post.tags.map((t) => t.id) } });
  if (post.category) or.push({ category: { equals: post.category.id } });
  if (!or.length) return [];
  const res = await payload.find({
    collection: "posts",
    where: { and: [{ _status: { equals: "published" } }, { id: { not_equals: post.id } }, { or }] },
    sort: "-publishedAt",
    limit: 12,
    depth: 1,
  });
  const tagIds = new Set(post.tags.map((t) => String(t.id)));
  return res.docs
    .map(toSummary)
    .map((p) => ({ p, score: p.tags.filter((t) => tagIds.has(String(t.id))).length * 2 + (p.category?.id === post.category?.id ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

export async function getPostBySlug(slug: string): Promise<PostFull | null> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "posts",
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
    limit: 1,
    depth: 1,
  });
  const doc = res.docs[0];
  return doc ? { ...toSummary(doc), content: (doc as any).content } : null;
}

export async function getLikeInfo(postId: number | string, userId?: string) {
  const payload = await getPayloadClient();
  const { totalDocs: count } = await payload.count({
    collection: "likes",
    where: { post: { equals: postId } },
  });
  let liked = false;
  if (userId) {
    const mine = await payload.count({
      collection: "likes",
      where: { and: [{ post: { equals: postId } }, { userId: { equals: userId } }] },
    });
    liked = mine.totalDocs > 0;
  }
  return { count, liked };
}

export async function getComments(postId: number | string): Promise<CommentItem[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "comments",
    where: { and: [{ post: { equals: postId } }, { hidden: { not_equals: true } }] },
    sort: "createdAt",
    limit: 200,
    depth: 0,
  });
  return res.docs.map((d: any) => ({
    id: d.id,
    authorId: d.authorId,
    authorName: d.authorName,
    authorImage: d.authorImage ?? null,
    body: d.body,
    createdAt: d.createdAt,
  }));
}

export function formatDate(iso: string) {
  const d = new Date(iso.length === 10 ? iso + "T00:00:00Z" : iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
