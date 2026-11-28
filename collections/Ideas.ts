import type { CollectionConfig } from "payload";

export const IDEA_STAGES = [
  { label: "💭 Brain dump", value: "inbox" },
  { label: "🧩 Shaping", value: "shaping" },
  { label: "✍️ Drafting", value: "drafting" },
  { label: "📅 Scheduled", value: "scheduled" },
  { label: "🚀 Published", value: "published" },
  { label: "🅿️ Parked", value: "parked" },
];

/** Raw article ideas. Managed on the drag & drop board at /admin/ideas-board. */
export const Ideas: CollectionConfig = {
  slug: "ideas",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "stage", "narrative", "priority", "targetDate"],
    group: "Content",
    description: "Tip: use the Ideas board (sidebar) to drag ideas through the roadmap.",
  },
  defaultSort: "order",
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    { name: "title", type: "text", required: true },
    { name: "notes", type: "textarea", admin: { description: "Angle, bullet points, sources, rough thoughts" } },
    { name: "stage", type: "select", required: true, defaultValue: "inbox", index: true, options: IDEA_STAGES },
    { name: "order", type: "number", defaultValue: 0, admin: { position: "sidebar", hidden: true } },
    { name: "narrative", type: "relationship", relationTo: "narratives", admin: { position: "sidebar" } },
    { name: "category", type: "relationship", relationTo: "categories", admin: { position: "sidebar" } },
    { name: "tags", type: "relationship", relationTo: "tags", hasMany: true, admin: { position: "sidebar" } },
    {
      name: "priority",
      type: "select",
      defaultValue: "medium",
      admin: { position: "sidebar" },
      options: ["low", "medium", "high"],
    },
    { name: "targetDate", type: "date", admin: { position: "sidebar" } },
    { name: "post", type: "relationship", relationTo: "posts", admin: { position: "sidebar" } },
    {
      name: "source",
      type: "select",
      defaultValue: "admin",
      admin: { position: "sidebar", readOnly: true },
      options: ["admin", "claude", "api"],
    },
  ],
  endpoints: [
    {
      // POST /api/ideas/:id/to-post → creates a draft post from the idea and links it.
      path: "/:id/to-post",
      method: "post",
      handler: async (req) => {
        if (!req.user) return Response.json({ error: "unauthorized" }, { status: 401 });
        const id = req.routeParams?.id as string;
        const idea: any = await req.payload.findByID({ collection: "ideas", id, depth: 1 });
        if (!idea) return Response.json({ error: "not found" }, { status: 404 });
        if (idea.post) {
          const postId = typeof idea.post === "object" ? idea.post.id : idea.post;
          return Response.json({ postId, existing: true });
        }
        const { createPost } = await import("../lib/publish");
        const markdown = [
          `# ${idea.title}`,
          idea.notes?.trim() || "",
          "_Draft started from the ideas board — write the article here._",
        ]
          .filter(Boolean)
          .join("\n\n");
        try {
          const post = await createPost({
            markdown,
            category: typeof idea.category === "object" ? idea.category?.slug : undefined,
            tags: Array.isArray(idea.tags) ? idea.tags.map((t: any) => (typeof t === "object" ? t.name : t)) : undefined,
            narrative: typeof idea.narrative === "object" ? idea.narrative?.slug : undefined,
            excerpt: idea.notes ? undefined : idea.title,
            publish: false,
          });
          await req.payload.update({ collection: "ideas", id, data: { post: post.id, stage: "drafting" } as any });
          return Response.json({ postId: post.id, existing: false });
        } catch (e) {
          return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
        }
      },
    },
  ],
};
