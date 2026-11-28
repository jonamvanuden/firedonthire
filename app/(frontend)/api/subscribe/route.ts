import { NextResponse } from "next/server";
import { recordEvent } from "@/lib/track-server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max = 200) => (typeof v === "string" && v ? v.slice(0, max) : undefined);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = str(body.email);

  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  // TODO: forward to your newsletter provider (Buttondown, ConvertKit, Brevo, …) with double opt-in.
  console.log("[subscribe]", email);

  // The analytics event does NOT contain the email address.
  await recordEvent({
    type: "newsletter_signup",
    path: str(body.path),
    post: str(body.post, 120),
    narrative: str(body.narrative, 80),
    variant: str(body.variant, 80),
  });

  return NextResponse.json({ ok: true });
}
