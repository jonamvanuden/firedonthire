import { agentAuthorized, unauthorized } from "@/lib/agent-auth";
import { getPayloadClient } from "@/lib/content";

/**
 * POST /api/agent/release { id, stage?, error? }
 * Puts a claimed idea back (default: Brain dump, at the bottom) when the agent failed,
 * and appends the error to the idea's notes so you can see what went wrong.
 */
export async function POST(req: Request) {
  if (!agentAuthorized(req)) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as { id?: number | string; stage?: string; error?: string };
  if (body.id == null) return Response.json({ error: "id required" }, { status: 400 });

  const payload = await getPayloadClient();
  const idea: any = await payload.findByID({ collection: "ideas", id: body.id, depth: 0 }).catch(() => null);
  if (!idea) return Response.json({ error: "not found" }, { status: 404 });

  const stage = ["inbox", "shaping", "parked"].includes(body.stage ?? "") ? body.stage : "inbox";
  const note = body.error
    ? `${idea.notes ? idea.notes + "\n\n" : ""}⚠️ Rainmaker (${new Date().toISOString().slice(0, 16)}): ${String(body.error).slice(0, 500)}`
    : idea.notes;

  await payload.update({
    collection: "ideas",
    id: idea.id,
    data: { stage, notes: note, order: Date.now() } as any,
  });
  return Response.json({ ok: true });
}
