import { getPayloadClient } from "./content";

/**
 * Aggregates events + leads for the dashboard in memory.
 * Fine up to a few hundred thousand events per range; beyond that move these
 * group-bys to SQL (payload.db.drizzle) or a materialized daily rollup.
 */

export type Row = {
  key: string;
  label: string;
  views: number;
  engaged: number;
  readSum: number;
  readN: number;
  likes: number;
  comments: number;
  cta: number;
  newsletter: number;
  leads: number;
};

const blank = (key: string, label: string): Row => ({
  key,
  label,
  views: 0,
  engaged: 0,
  readSum: 0,
  readN: 0,
  likes: 0,
  comments: 0,
  cta: 0,
  newsletter: 0,
  leads: 0,
});

export const avgRead = (r: Row) => (r.readN ? Math.round(r.readSum / r.readN) : 0);
export const conv = (r: Row) => (r.views ? r.leads / r.views : 0);
export const engagedRate = (r: Row) => (r.views ? r.engaged / r.views : 0);
export const ctr = (r: Row) => (r.views ? r.cta / r.views : 0);

const ENGAGED_SECONDS = 30;

function bucket(map: Map<string, Row>, key: string, label?: string) {
  let r = map.get(key);
  if (!r) {
    r = blank(key, label ?? key);
    map.set(key, r);
  }
  return r;
}

const day = (iso: string) => iso.slice(0, 10);

export async function getDashboardData(days: number) {
  const payload = await getPayloadClient();
  const since = new Date(Date.now() - days * 86400000);
  since.setUTCHours(0, 0, 0, 0);
  const sinceIso = since.toISOString();

  const [eventsRes, leadsRes, narrRes, postsRes, allLeadsNew, catRes, subsTotal] = await Promise.all([
    payload.find({
      collection: "events",
      where: { createdAt: { greater_than_equal: sinceIso } },
      pagination: false,
      depth: 0,
    }),
    payload.find({
      collection: "leads",
      where: { createdAt: { greater_than_equal: sinceIso } },
      sort: "-createdAt",
      pagination: false,
      depth: 0,
    }),
    payload.find({ collection: "narratives", pagination: false, depth: 0 }),
    payload.find({ collection: "posts", pagination: false, depth: 0 }),
    payload.count({ collection: "leads", where: { status: { equals: "new" } } }),
    payload.find({ collection: "categories", pagination: false, depth: 0 }),
    payload.count({ collection: "subscribers", where: { status: { not_equals: "unsubscribed" } } }),
  ]);

  const events = eventsRes.docs as any[];
  const leads = leadsRes.docs as any[];
  const narrName = new Map<string, string>((narrRes.docs as any[]).map((n) => [n.slug, n.name]));
  const postTitle = new Map<string, string>((postsRes.docs as any[]).map((p) => [p.slug, p.title]));

  const byNarrative = new Map<string, Row>();
  const byVariant = new Map<string, Row>();
  const byPost = new Map<string, Row>();
  const bySource = new Map<string, Row>();
  const byCta = new Map<string, number>();
  const byDevice = new Map<string, number>();
  const daily = new Map<string, { views: number; leads: number }>();

  for (let d = new Date(since); d <= new Date(); d.setUTCDate(d.getUTCDate() + 1)) {
    daily.set(d.toISOString().slice(0, 10), { views: 0, leads: 0 });
  }

  const nLabel = (slug?: string) => (slug ? narrName.get(slug) ?? slug : "—");
  const visitors = new Set<string>();
  const totals = blank("total", "Total");
  let consentedViews = 0;

  // A campaign link's utm_content (narrative slug) wins over the page's own narrative tag,
  // so a LinkedIn post's angle is credited even if it links to the home page.
  const narrativeOf = (x: { utmContent?: string; narrative?: string }) =>
    x.utmContent && narrName.has(x.utmContent) ? x.utmContent : x.narrative;

  for (const e of events) {
    const nKey = narrativeOf(e);
    const nRow = nKey ? bucket(byNarrative, nKey, nLabel(nKey)) : null;
    const pRow = e.post ? bucket(byPost, e.post, postTitle.get(e.post) ?? e.post) : null;
    const vRow = e.path === "/" && e.variant ? bucket(byVariant, e.variant, nLabel(e.variant)) : null;
    const rows = [totals, nRow, pRow, vRow].filter(Boolean) as Row[];

    switch (e.type) {
      case "pageview": {
        const src = e.utmSource || e.referrer || "direct";
        const sRow = bucket(bySource, src);
        for (const r of [...rows, sRow]) {
          r.views++;
          if ((e.readSeconds ?? 0) > 0) {
            r.readSum += e.readSeconds;
            r.readN++;
          }
          if ((e.readSeconds ?? 0) >= ENGAGED_SECONDS) r.engaged++;
        }
        if (e.consented) consentedViews++;
        if (e.visitorId) visitors.add(e.visitorId);
        if (e.device) byDevice.set(e.device, (byDevice.get(e.device) ?? 0) + 1);
        const d = daily.get(day(e.createdAt));
        if (d) d.views++;
        break;
      }
      case "cta_click":
        rows.forEach((r) => r.cta++);
        if (e.cta) byCta.set(e.cta, (byCta.get(e.cta) ?? 0) + 1);
        break;
      case "like":
        rows.forEach((r) => r.likes++);
        break;
      case "comment":
        rows.forEach((r) => r.comments++);
        break;
      case "newsletter_signup":
        rows.forEach((r) => r.newsletter++);
        break;
      // "lead" events are counted from the leads collection below (source of truth).
    }
  }

  for (const l of leads) {
    totals.leads++;
    const lKey = narrativeOf(l);
    if (lKey) bucket(byNarrative, lKey, nLabel(lKey)).leads++;
    if (l.variant && l.fromPath === "/") bucket(byVariant, l.variant, nLabel(l.variant)).leads++;
    const slug = l.fromPath?.match(/^\/blog\/([^/?#]+)/)?.[1];
    if (slug) bucket(byPost, slug, postTitle.get(slug) ?? slug).leads++;
    bucket(bySource, l.source || "unknown").leads++;
    const d = daily.get(day(l.createdAt));
    if (d) d.leads++;
  }

  // Roll post rows up into categories.
  const catName = new Map<string, string>((catRes.docs as any[]).map((c) => [String(c.id), c.name]));
  const postCat = new Map<string, string>(
    (postsRes.docs as any[]).map((p) => [p.slug, catName.get(String(p.category)) ?? "Uncategorized"])
  );
  const byCategory = new Map<string, Row>();
  for (const r of byPost.values()) {
    const c = bucket(byCategory, postCat.get(r.key) ?? "Uncategorized");
    for (const k of ["views", "engaged", "readSum", "readN", "likes", "comments", "cta", "newsletter", "leads"] as const)
      c[k] += r[k];
  }

  const sortRows = (m: Map<string, Row>) =>
    [...m.values()].sort((a, b) => b.leads - a.leads || conv(b) - conv(a) || b.views - a.views);

  return {
    days,
    totals,
    uniqueVisitors: visitors.size,
    consentRate: totals.views ? consentedViews / totals.views : 0,
    openLeads: allLeadsNew.totalDocs,
    subscribers: subsTotal.totalDocs,
    narratives: sortRows(byNarrative),
    variants: sortRows(byVariant),
    categories: sortRows(byCategory),
    posts: sortRows(byPost).slice(0, 15),
    sources: sortRows(bySource).slice(0, 15),
    ctas: [...byCta.entries()].sort((a, b) => b[1] - a[1]),
    devices: [...byDevice.entries()].sort((a, b) => b[1] - a[1]),
    daily: [...daily.entries()].map(([date, v]) => ({ date, ...v })),
    recentLeads: leads.slice(0, 15).map((l) => ({
      id: l.id,
      name: l.name,
      company: l.company,
      email: l.email,
      status: l.status,
      narrative: nLabel(l.narrative),
      source: l.source,
      fromPath: l.fromPath,
      createdAt: l.createdAt,
    })),
    narrativeOptions: (narrRes.docs as any[]).map((n) => ({ slug: n.slug, name: n.name })),
    postOptions: (postsRes.docs as any[]).map((p) => ({ slug: p.slug, title: p.title })),
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
