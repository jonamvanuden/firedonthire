/**
 * Seeds the starter articles and (optionally) a first admin user.
 *   npm run seed
 * Set SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in .env to create the admin.
 */
import { getPayload } from "payload";
import config from "../payload.config";
import { posts, type Section } from "./data";

const text = (t: string) => ({
  type: "text",
  text: t,
  detail: 0,
  format: 0,
  mode: "normal",
  style: "",
  version: 1,
});

const paragraph = (t: string) => ({
  type: "paragraph",
  children: [text(t)],
  direction: "ltr",
  format: "",
  indent: 0,
  textFormat: 0,
  version: 1,
});

const heading = (t: string) => ({
  type: "heading",
  tag: "h2",
  children: [text(t)],
  direction: "ltr",
  format: "",
  indent: 0,
  version: 1,
});

function toLexical(sections: Section[]) {
  const children = sections.flatMap((s) => [
    ...(s.heading ? [heading(s.heading)] : []),
    ...s.paragraphs.map(paragraph),
  ]);
  return { root: { type: "root", children, direction: "ltr", format: "", indent: 0, version: 1 } };
}

const payload = await getPayload({ config });

const { SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
if (SEED_ADMIN_EMAIL && SEED_ADMIN_PASSWORD) {
  const existing = await payload.count({ collection: "users", where: { email: { equals: SEED_ADMIN_EMAIL } } });
  if (!existing.totalDocs) {
    await payload.create({
      collection: "users",
      data: { email: SEED_ADMIN_EMAIL, password: SEED_ADMIN_PASSWORD, name: "Admin" },
    });
    payload.logger.info(`Created admin ${SEED_ADMIN_EMAIL}`);
  }
}

// ---- Categories & tags ----
const categories = [
  { name: "Tech", slug: "tech", color: "blue", description: "Agents, tools, architecture, how-tos" },
  { name: "Business", slug: "business", color: "orange", description: "Costs, hiring, operations, strategy" },
  { name: "Politics", slug: "politics", color: "purple", description: "Regulation, policy, AI & society" },
  { name: "Future of Work", slug: "future-of-work", color: "green", description: "Jobs, skills, how work changes" },
];
const catIds: Record<string, number | string> = {};
for (const c of categories) {
  const f = await payload.find({ collection: "categories", where: { slug: { equals: c.slug } }, limit: 1 });
  catIds[c.name] = f.docs[0]?.id ?? (await payload.create({ collection: "categories", data: c as any })).id;
}

const tagIds: Record<string, number | string> = {};
async function tagId(slug: string) {
  if (tagIds[slug]) return tagIds[slug];
  const f = await payload.find({ collection: "tags", where: { slug: { equals: slug } }, limit: 1 });
  const name = slug.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()).replace(/^Ai /, "AI ");
  tagIds[slug] = f.docs[0]?.id ?? (await payload.create({ collection: "tags", data: { name, slug } as any })).id;
  return tagIds[slug];
}

const narratives = [
  {
    slug: "fewer-people",
    name: "Do more with fewer people",
    description: "Efficiency / leverage angle — the original brand promise.",
    heroHeadline: "Insights on AI, Automation & the",
    heroHighlight: "Future of Work",
    heroSubline:
      "A practical blog for companies that want to use AI and automation to get more done with fewer people.",
  },
  {
    slug: "cost-savings",
    name: "Cut costs, not quality",
    description: "Money angle — replace repetitive roles with AI agents.",
    heroHeadline: "Stop hiring for work",
    heroHighlight: "an AI agent can own",
    heroSubline:
      "Practical guides for replacing repetitive work with reliable AI agents — and what it really costs.",
  },
  {
    slug: "speed",
    name: "Move faster than competitors",
    description: "Competitive / FOMO angle.",
    heroHeadline: "Your competitors are automating.",
    heroHighlight: "Are you?",
    heroSubline:
      "Field-tested playbooks for shipping AI agents and automations in weeks, not quarters.",
  },
];

const narrativeIds: Record<string, number | string> = {};
for (const n of narratives) {
  const found = await payload.find({ collection: "narratives", where: { slug: { equals: n.slug } }, limit: 1 });
  if (found.docs[0]) {
    narrativeIds[n.slug] = found.docs[0].id;
    continue;
  }
  const created = await payload.create({ collection: "narratives", data: { ...n, heroActive: true } as any });
  narrativeIds[n.slug] = created.id;
  payload.logger.info(`Seeded narrative: ${n.slug}`);
}

for (const p of posts) {
  const existing = await payload.find({ collection: "posts", where: { slug: { equals: p.slug } }, limit: 1, depth: 0 });
  if (existing.docs[0]) {
    const doc: any = existing.docs[0];
    if (!doc.narrative || !doc.category || !doc.tags?.length) {
      await payload.update({
        collection: "posts",
        id: doc.id,
        data: {
          narrative: doc.narrative ?? narrativeIds[p.narrative],
          category: typeof doc.category === "number" || typeof doc.category === "string" ? doc.category : catIds[p.category],
          tags: doc.tags?.length ? doc.tags : await Promise.all(p.tags.map(tagId)),
        } as any,
      });
      payload.logger.info(`Updated taxonomy on existing post: ${p.slug}`);
    } else {
      payload.logger.info(`Skip (exists): ${p.slug}`);
    }
    continue;
  }
  await payload.create({
    collection: "posts",
    data: {
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      category: catIds[p.category] as any,
      tags: (await Promise.all(p.tags.map(tagId))) as any,
      publishedAt: new Date(p.date + "T08:00:00Z").toISOString(),
      readTime: p.readTime,
      art: p.art,
      narrative: narrativeIds[p.narrative] as any,
      content: toLexical(p.body) as any,
      _status: "published",
    },
  });
  payload.logger.info(`Seeded: ${p.slug}`);
}

process.exit(0);
