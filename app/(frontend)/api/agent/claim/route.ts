import { agentAuthorized, unauthorized } from "@/lib/agent-auth";
import { getPayloadClient } from "@/lib/content";

/**
 * POST /api/agent/claim — hands the next backlog idea to an agent and moves it to "drafting".
 * Order: top of 🧩 Shaping (curated), otherwise top of 💭 Brain dump.
 * Returns 204 when the backlog is empty.
 */
export async function POST(req: Request) {
  if (!agentAuthorized(req)) return unauthorized();
  const payload = await getPayloadClient();

  for (const stage of ["shaping", "inbox"]) {
    const res = await payload.find({
      collection: "ideas",
      where: { and: [{ stage: { equals: stage } }, { post: { exists: false } }] },
      sort: "order",
      limit: 1,
      depth: 1,
    });
    const idea: any = res.docs[0];
    if (!idea) continue;

    await payload.update({
      collection: "ideas",
      id: idea.id,
      data: { stage: "drafting", notes: idea.notes } as any,
    });

    return Response.json({
      id: idea.id,
      fromStage: stage,
      title: idea.title,
      notes: idea.notes ?? "",
      priority: idea.priority,
      narrative: typeof idea.narrative === "object" ? idea.narrative?.slug ?? null : null,
      category: typeof idea.category === "object" ? idea.category?.name ?? null : null,
      tags: Array.isArray(idea.tags) ? idea.tags.map((t: any) => (typeof t === "object" ? t.name : t)) : [],
      targetDate: idea.targetDate ?? null,
    });
  }

  return new Response(null, { status: 204 });
}
