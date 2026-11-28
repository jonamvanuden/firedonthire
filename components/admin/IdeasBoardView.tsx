import type { AdminViewServerProps } from "payload";
import { DefaultTemplate } from "@payloadcms/next/templates";
import { Gutter } from "@payloadcms/ui";
import { redirect } from "next/navigation";
import IdeasBoard, { type BoardCategory, type BoardIdea, type BoardNarrative } from "./IdeasBoard";

/** Custom admin view at /admin/ideas-board (registered in payload.config.ts). */
export default async function IdeasBoardView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult;
  if (!req.user) redirect("/admin/login?redirect=%2Fadmin%2Fideas-board");

  const [ideas, narratives, categories] = await Promise.all([
    req.payload.find({ collection: "ideas", sort: "order", pagination: false, depth: 0, user: req.user }),
    req.payload.find({ collection: "narratives", pagination: false, depth: 0 }),
    req.payload.find({ collection: "categories", pagination: false, depth: 0, sort: "name" }),
  ]);

  const toId = (v: any) => (v && typeof v === "object" ? v.id : v ?? null);

  const initialIdeas: BoardIdea[] = (ideas.docs as any[]).map((i) => ({
    id: i.id,
    title: i.title,
    notes: i.notes ?? "",
    stage: i.stage,
    order: i.order ?? 0,
    narrative: toId(i.narrative),
    category: toId(i.category),
    priority: i.priority ?? "medium",
    targetDate: i.targetDate ?? null,
    post: toId(i.post),
    source: i.source ?? "admin",
  }));

  const boardNarratives: BoardNarrative[] = (narratives.docs as any[]).map((n, idx) => ({
    id: n.id,
    name: n.name,
    slug: n.slug,
    color: n.color || ["orange", "blue", "green", "purple", "pink", "teal"][idx % 6],
  }));

  const boardCategories: BoardCategory[] = (categories.docs as any[]).map((c) => ({
    id: c.id,
    name: c.name,
    color: c.color ?? "gray",
  }));

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={req.payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      user={req.user || undefined}
      visibleEntities={initPageResult.visibleEntities}
    >
      <Gutter>
        <IdeasBoard initialIdeas={initialIdeas} narratives={boardNarratives} categories={boardCategories} />
      </Gutter>
    </DefaultTemplate>
  );
}
