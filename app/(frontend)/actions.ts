"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { getPayloadClient } from "@/lib/content";
import { postContext, postContextBySlug, recordEvent } from "@/lib/track-server";

/* ---------------- Likes ---------------- */

export async function toggleLike(postId: number | string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "signin" as const };

  const payload = await getPayloadClient();
  const where = { and: [{ post: { equals: postId } }, { userId: { equals: userId } }] };
  const existing = await payload.find({ collection: "likes", where, limit: 1, depth: 0 });

  if (existing.docs.length) {
    await payload.delete({ collection: "likes", id: existing.docs[0].id });
  } else {
    await payload.create({ collection: "likes", data: { post: postId as number, userId } });
    await recordEvent({ type: "like", ...(await postContext(postId)) });
  }

  const { totalDocs: count } = await payload.count({
    collection: "likes",
    where: { post: { equals: postId } },
  });
  return { liked: existing.docs.length === 0, count };
}

/* ---------------- Comments ---------------- */

export type CommentState = { ok: boolean; error: string | null; n: number };

export async function addComment(prev: CommentState, formData: FormData): Promise<CommentState> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return { ok: false, error: "Please sign in to comment.", n: prev.n };

  const postId = String(formData.get("postId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const body = String(formData.get("body") ?? "").trim();

  if (!postId) return { ok: false, error: "Missing post.", n: prev.n };
  if (body.length < 2) return { ok: false, error: "Comment is too short.", n: prev.n };
  if (body.length > 2000) return { ok: false, error: "Comment is too long (max 2000).", n: prev.n };

  const payload = await getPayloadClient();

  // Basic rate limit: max 5 comments per reader per 10 minutes.
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const recent = await payload.count({
    collection: "comments",
    where: { and: [{ authorId: { equals: user.id } }, { createdAt: { greater_than: since } }] },
  });
  if (recent.totalDocs >= 5) {
    return { ok: false, error: "You're commenting a lot — try again in a few minutes.", n: prev.n };
  }

  const id = Number.isNaN(Number(postId)) ? (postId as any) : Number(postId);
  await payload.create({
    collection: "comments",
    data: {
      post: id,
      body,
      authorId: user.id,
      authorName: user.name || "Reader",
      authorImage: user.image || null,
      provider: user.provider,
    },
  });
  await recordEvent({ type: "comment", ...(await postContext(id)) });

  revalidatePath(`/blog/${slug}`);
  return { ok: true, error: null, n: prev.n + 1 };
}

export async function deleteComment(commentId: number | string, slug: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return;

  const payload = await getPayloadClient();
  const comment = await payload.findByID({ collection: "comments", id: commentId, depth: 0 });
  if (comment && (comment as any).authorId === userId) {
    await payload.delete({ collection: "comments", id: commentId });
    revalidatePath(`/blog/${slug}`);
  }
}

/* ---------------- Sales leads ---------------- */

export type LeadState = { ok: boolean; error: string | null };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TEAM = ["1-10", "11-50", "51-200", "200+"];
const BUDGET = ["< €5k", "€5k–15k", "€15k–50k", "€50k+", "Not sure yet"];

export async function submitLead(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

  // Honeypot: bots fill hidden fields. Pretend success.
  if (get("website")) return { ok: true, error: null };

  const name = get("name", 120);
  const email = get("email", 200);
  const company = get("company", 160);
  const teamSize = get("teamSize");
  const budget = get("budget");
  const message = get("message", 5000);

  if (!name) return { ok: false, error: "Please enter your name." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (message.length < 10) return { ok: false, error: "Tell me a bit more about what you need (10+ characters)." };
  if (fd.get("privacy") !== "on") return { ok: false, error: "Please accept the privacy policy." };

  const payload = await getPayloadClient();

  // Attribution: page + narrative come through the URL, first-touch only exists with consent.
  const fromRaw = get("from");
  const fromPath = fromRaw.startsWith("/") ? fromRaw : undefined;
  let narrative: string | undefined;
  const n = get("n", 80);
  if (n) {
    const exists = await payload.count({ collection: "narratives", where: { slug: { equals: n } } });
    if (exists.totalDocs) narrative = n;
  }
  const blogSlug = fromPath?.match(/^\/blog\/([^/?#]+)/)?.[1];
  const ctx = blogSlug ? await postContextBySlug(blogSlug) : {};
  narrative = narrative ?? ctx.narrative;
  const variant = get("v", 80) || undefined;

  const ft = {
    utmSource: get("ft_utmSource", 100) || undefined,
    utmMedium: get("ft_utmMedium", 100) || undefined,
    utmCampaign: get("ft_utmCampaign", 100) || undefined,
    utmContent: get("ft_utmContent", 100) || undefined,
    referrer: get("ft_referrer", 120) || undefined,
    landingPage: get("ft_landingPage") || undefined,
  };
  const visitorId = get("visitorId", 64) || undefined;
  const source = ft.utmSource || ft.referrer || "unknown";

  const lead: any = await payload.create({
    collection: "leads",
    data: {
      name,
      email,
      company: company || undefined,
      teamSize: TEAM.includes(teamSize) ? teamSize : undefined,
      budget: BUDGET.includes(budget) ? budget : undefined,
      message,
      privacyAccepted: true,
      status: "new",
      fromPath,
      narrative,
      variant,
      source,
      ...ft,
      visitorId,
    } as any,
  });

  await recordEvent({
    type: "lead",
    path: fromPath,
    post: ctx.post,
    narrative,
    variant,
    utmSource: ft.utmSource,
    utmMedium: ft.utmMedium,
    utmCampaign: ft.utmCampaign,
    utmContent: ft.utmContent,
    referrer: ft.referrer,
    consented: Boolean(visitorId),
    visitorId,
  });

  // Optional instant notification (Slack / Discord / n8n / Make webhook).
  const hook = process.env.LEAD_WEBHOOK_URL;
  if (hook) {
    fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `🔥 New lead: ${name}${company ? ` (${company})` : ""} – ${email}\nNarrative: ${narrative ?? "–"} · Source: ${source}\n${message.slice(0, 500)}`,
        lead: { id: lead.id, name, email, company, teamSize, budget, narrative, source, fromPath },
      }),
    }).catch((e) => console.error("[lead webhook]", e));
  }

  return { ok: true, error: null };
}
