import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/content";
import { recordEvent } from "@/lib/track-server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max = 200) => (typeof v === "string" && v ? v.slice(0, max) : undefined);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = str(body.email)?.trim().toLowerCase();

  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  try {
  const payload = await getPayloadClient();
  const existing = await payload.find({
    collection: "subscribers",
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
  });
  const found: any = existing.docs[0];

  if (!found) {
    await payload.create({
      collection: "subscribers",
      data: {
        email,
        status: "pending",
        source: str(body.path),
        post: str(body.post, 120),
        narrative: str(body.narrative, 80),
        consentAt: new Date().toISOString(),
      } as any,
    });
    // Analytics event — does NOT contain the email address.
    await recordEvent({
      type: "newsletter_signup",
      path: str(body.path),
      post: str(body.post, 120),
      narrative: str(body.narrative, 80),
      variant: str(body.variant, 80),
    });
  } else if (found.status === "unsubscribed") {
    await payload.update({
      collection: "subscribers",
      id: found.id,
      data: { status: "pending", consentAt: new Date().toISOString() } as any,
    });
  }

  } catch (e) {
    console.error("[subscribe] failed", e);
    return NextResponse.json({ error: "Sorry, that didn't work. Please try again later." }, { status: 500 });
  }

  // Same answer whether new or existing — doesn't reveal who is subscribed.
  return NextResponse.json({ ok: true });
}
