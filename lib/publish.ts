import { convertMarkdownToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { getPayloadClient } from "./content";
import { resolveCover, type ChatFileRef } from "./images";

export const ARTS = ["agents", "workflow", "strategy"] as const;

export type PublishInput = {
  markdown: string;
  title?: string;
  excerpt?: string;
  category?: string; // name or slug — created if it doesn't exist
  tags?: string[]; // names or slugs — created if they don't exist
  narrative?: string; // narrative slug
  slug?: string;
  readTime?: number;
  art?: (typeof ARTS)[number];
  publish?: boolean; // false = draft
  publishedAt?: string;
  coverImageFile?: ChatFileRef | null; // image attached in ChatGPT (openai/fileParams)
  coverImageUrl?: string; // public image URL — downloaded into the Media library
  coverImageBase64?: string; // or raw base64 / data: URL
  coverImageAlt?: string;
  removeCover?: boolean;
  tweetText?: string; // posted to X when the post is published
  ideaId?: number | string; // link the idea from the board (moves it to Drafting)
  generatedBy?: string; // e.g. "rainmaker"
};

import { slugify } from "./slugify";

/** Find a category/tag by slug or name, create it if missing. */
async function ensureTerm(collection: "categories" | "tags", nameOrSlug?: string) {
  const raw = nameOrSlug?.trim().replace(/^#/, "");
  if (!raw) return undefined;
  const payload = await getPayloadClient();
  const slug = slugify(raw);
  const res = await payload.find({
    collection,
    where: { or: [{ slug: { equals: slug } }, { name: { equals: raw } }] },
    limit: 1,
    depth: 0,
  });
  if (res.docs[0]) return res.docs[0].id;
  const looksLikeSlug = /^[a-z0-9-]+$/.test(raw);
  const name = looksLikeSlug ? raw.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : raw;
  const doc = await payload.create({ collection, data: { name, slug } as any });
  return doc.id;
}

async function ensureTags(tags?: string[]) {
  if (!tags?.length) return undefined;
  const ids = [];
  for (const t of [...new Set(tags.map((x) => x.trim()).filter(Boolean))].slice(0, 15)) ids.push(await ensureTerm("tags", t));
  return ids.filter(Boolean);
}

const stripMd = (s: string) =>
  s
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[*_`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Pulls a leading "# Title" out of the markdown if no title is given. */
function splitTitle(md: string, title?: string) {
  const m = md.match(/^\s*#\s+(.+)\n+/);
  if (m) return { title: title || m[1].trim(), body: md.slice(m[0].length) };
  return { title: title || "", body: md };
}

function autoExcerpt(body: string) {
  const para = body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith("#") && !p.startsWith("!") && !p.startsWith("-") && !p.startsWith("|"));
  const text = stripMd(para ?? "");
  return text.length > 180 ? text.slice(0, 177).replace(/\s+\S*$/, "") + "…" : text;
}

async function toLexical(markdown: string) {
  const payload = await getPayloadClient();
  const editorConfig = await editorConfigFactory.default({ config: payload.config });
  return convertMarkdownToLexical({ editorConfig, markdown });
}

async function narrativeId(slug?: string) {
  if (!slug) return undefined;
  const payload = await getPayloadClient();
  const res = await payload.find({ collection: "narratives", where: { slug: { equals: slug } }, limit: 1, depth: 0 });
  if (!res.docs[0]) throw new Error(`Unknown narrative "${slug}". Use list_narratives to see valid slugs.`);
  return res.docs[0].id;
}

export async function createPost(input: PublishInput) {
  const { title, body } = splitTitle(input.markdown, input.title);
  if (!title) throw new Error("A title is required (pass `title` or start the markdown with `# Title`).");
  if (body.trim().length < 50) throw new Error("Article body is too short.");

  const payload = await getPayloadClient();
  const slug = slugify(input.slug || title);
  const exists = await payload.count({ collection: "posts", where: { slug: { equals: slug } } });
  if (exists.totalDocs) throw new Error(`A post with slug "${slug}" already exists. Use update_post instead.`);

  const words = stripMd(body).split(" ").length;
  const coverImage = await resolveCover(input);
  const doc: any = await payload.create({
    collection: "posts",
    draft: !input.publish,
    data: {
      title,
      slug,
      excerpt: input.excerpt || autoExcerpt(body),
      category: await ensureTerm("categories", input.category),
      tags: await ensureTags(input.tags),
      narrative: await narrativeId(input.narrative),
      readTime: input.readTime ?? Math.max(1, Math.round(words / 220)),
      art: input.art ?? "agents",
      coverImage,
      tweetText: input.tweetText?.slice(0, 250),
      generatedBy: input.generatedBy,
      publishedAt: input.publishedAt ?? new Date().toISOString(),
      content: await toLexical(body),
      _status: input.publish ? "published" : "draft",
    } as any,
  });

  if (input.ideaId != null) {
    await payload
      .update({ collection: "ideas", id: input.ideaId, data: { post: doc.id, stage: "drafting" } as any })
      .catch((e) => payload.logger.error(e));
  }

  return summary(doc);
}

export async function updatePost(slug: string, input: Partial<PublishInput>) {
  const payload = await getPayloadClient();
  const res = await payload.find({ collection: "posts", where: { slug: { equals: slug } }, limit: 1, draft: true });
  const existing: any = res.docs[0];
  if (!existing) throw new Error(`No post with slug "${slug}".`);

  const data: Record<string, unknown> = {};
  if (input.markdown) {
    const { title, body } = splitTitle(input.markdown, input.title);
    if (title) data.title = title;
    data.content = await toLexical(body);
    data.readTime = input.readTime ?? Math.max(1, Math.round(stripMd(body).split(" ").length / 220));
  } else if (input.title) data.title = input.title;
  if (input.excerpt) data.excerpt = input.excerpt;
  if (input.category) data.category = await ensureTerm("categories", input.category);
  if (input.tags) data.tags = await ensureTags(input.tags);
  if (input.art) data.art = input.art;
  if (input.narrative) data.narrative = await narrativeId(input.narrative);
  if (input.publishedAt) data.publishedAt = input.publishedAt;
  if (input.tweetText !== undefined) data.tweetText = input.tweetText.slice(0, 250);
  if (input.publish !== undefined) data._status = input.publish ? "published" : "draft";
  const cover = await resolveCover(input);
  if (cover !== undefined) data.coverImage = cover;
  else if (input.removeCover) data.coverImage = null;

  const doc: any = await payload.update({
    collection: "posts",
    id: existing.id,
    draft: input.publish === false,
    data: data as any,
  });
  return summary(doc);
}

export async function listPosts(limit = 20) {
  const payload = await getPayloadClient();
  const res = await payload.find({ collection: "posts", sort: "-updatedAt", limit, depth: 1, draft: true });
  return res.docs.map(summary);
}

export async function listNarratives() {
  const payload = await getPayloadClient();
  const res = await payload.find({ collection: "narratives", pagination: false, depth: 0 });
  return res.docs.map((n: any) => ({ slug: n.slug, name: n.name, description: n.description, heroActive: n.heroActive }));
}

function summary(doc: any) {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  return {
    id: doc.id,
    title: doc.title,
    slug: doc.slug,
    status: doc._status,
    category: typeof doc.category === "object" ? doc.category?.name : doc.category,
    tags: Array.isArray(doc.tags) ? doc.tags.map((t: any) => (typeof t === "object" ? t.name : t)) : [],
    narrative: typeof doc.narrative === "object" ? doc.narrative?.slug : doc.narrative,
    coverImage: typeof doc.coverImage === "object" && doc.coverImage ? doc.coverImage.url : doc.coverImage ?? null,
    url: `${site}/blog/${doc.slug}`,
    editUrl: `${site}/admin/collections/posts/${doc.id}`,
  };
}

/* ---------------- Ideas (brain dump) ---------------- */

export async function addIdeas(items: { title: string; notes?: string; narrative?: string; priority?: string }[]) {
  const payload = await getPayloadClient();
  const inbox = await payload.find({
    collection: "ideas",
    where: { stage: { equals: "inbox" } },
    sort: "order",
    limit: 1,
    depth: 0,
  });
  let top = Math.min(0, (inbox.docs[0] as any)?.order ?? 0);
  const created = [];
  for (const it of [...items].reverse()) {
    top -= 1000;
    const doc: any = await payload.create({
      collection: "ideas",
      data: {
        title: it.title.slice(0, 160),
        notes: it.notes,
        stage: "inbox",
        order: top,
        priority: ["low", "medium", "high"].includes(it.priority ?? "") ? it.priority : "medium",
        narrative: await narrativeId(it.narrative),
        source: "claude",
      } as any,
    });
    created.unshift({ id: doc.id, title: doc.title });
  }
  return { added: created.length, ideas: created, board: `${process.env.NEXT_PUBLIC_SITE_URL || ""}/admin/ideas-board` };
}

export async function listIdeas(stage?: string) {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "ideas",
    where: stage ? { stage: { equals: stage } } : {},
    sort: "order",
    pagination: false,
    depth: 1,
  });
  return res.docs.map((i: any) => ({
    id: i.id,
    title: i.title,
    notes: i.notes,
    stage: i.stage,
    priority: i.priority,
    narrative: typeof i.narrative === "object" ? i.narrative?.slug : null,
    targetDate: i.targetDate,
    hasPost: Boolean(i.post),
  }));
}

export async function listTaxonomy() {
  const payload = await getPayloadClient();
  const [cats, tags] = await Promise.all([
    payload.find({ collection: "categories", pagination: false, depth: 0, sort: "name" }),
    payload.find({ collection: "tags", pagination: false, depth: 0, sort: "name" }),
  ]);
  return {
    categories: cats.docs.map((c: any) => ({ name: c.name, slug: c.slug, description: c.description })),
    tags: tags.docs.map((t: any) => ({ name: t.name, slug: t.slug })),
  };
}
