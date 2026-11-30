import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { addIdeas, ARTS, createPost, listIdeas, listNarratives, listPosts, listTaxonomy, updatePost } from "@/lib/publish";
import { avgRead, conv, engagedRate, getDashboardData } from "@/lib/analytics";

/**
 * MCP connector so Claude can publish articles and read stats.
 * Add in Claude → Settings → Connectors → Add custom connector:
 *   https://firedonthire.com/connector/mcp?key=<MCP_SECRET>
 */

const json = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v, null, 2) }] });
const fail = (e: unknown) => ({
  isError: true,
  content: [{ type: "text" as const, text: e instanceof Error ? e.message : String(e) }],
});

/**
 * ChatGPT passes images the user attached in chat as { download_url, file_id }
 * for params listed in `_meta["openai/fileParams"]`. Other clients (Claude)
 * don't fill it and keep using coverImageUrl / coverImageBase64.
 */
const coverImageFile = z
  .object({
    download_url: z.string().url(),
    file_id: z.string(),
    mime_type: z.string().optional(),
    file_name: z.string().optional(),
  })
  .passthrough()
  .nullable()
  .optional()
  .describe("Cover image the user attached in the chat (ChatGPT file attachment). Takes priority over coverImageUrl/coverImageBase64.");
const fileMeta = { "openai/fileParams": ["coverImageFile"] };

const mcp = createMcpHandler(
  (server) => {
    server.registerTool(
      "create_post",
      {
        _meta: fileMeta,
        description:
          "Create a FireDontHire blog post from Markdown. Saves as a draft unless publish=true. " +
        "Title can be given or taken from a leading '# Heading'. Excerpt and read time are generated if omitted.",
        inputSchema: {
        coverImageFile,
        markdown: z.string().min(50).describe("Full article in Markdown (## headings, lists, links, bold…)"),
        title: z.string().optional(),
        excerpt: z.string().max(300).optional().describe("1–2 sentence teaser shown on cards"),
        category: z.string().optional().describe("Category name or slug, e.g. Tech, Business, Politics (created if new — prefer existing ones from list_taxonomy)"),
        tags: z.array(z.string()).max(15).optional().describe("3–6 tags, e.g. ['ai-agents','hiring'] (created if new)"),
        narrative: z.string().optional().describe("Narrative slug (see list_narratives)"),
        slug: z.string().optional(),
        art: z.enum(ARTS).optional().describe("Built-in cover art: agents | workflow | strategy"),
        readTime: z.number().int().min(1).max(60).optional(),
        coverImageUrl: z
          .string()
          .url()
          .optional()
          .describe("Public https URL of a cover image (JPG/PNG/WebP). Downloaded and stored in the Media library."),
        coverImageBase64: z
          .string()
          .optional()
          .describe("Alternative to coverImageUrl: image as base64 or data: URL (max 10 MB)."),
        coverImageAlt: z.string().max(200).optional().describe("Alt text describing the image"),
        tweetText: z.string().max(250).optional().describe("Tweet posted to X when the article is published (link added automatically)"),
        publish: z.boolean().default(false).describe("true = publish live now, false = draft"),
        publishedAt: z.string().optional().describe("ISO date to show on the post"),
        },
      },
      async (args) => {
        try {
          return json(await createPost(args));
        } catch (e) {
          return fail(e);
        }
      }
    );

    server.registerTool(
      "update_post",
      {
        _meta: fileMeta,
        description:
          "Update an existing post by slug: replace content, change metadata, set/replace/remove the cover image, publish or unpublish.",
        inputSchema: {
        coverImageFile,
        slug: z.string(),
        markdown: z.string().optional(),
        title: z.string().optional(),
        excerpt: z.string().max(300).optional(),
        category: z.string().optional(),
        tags: z.array(z.string()).max(15).optional().describe("Replaces all tags"),
        narrative: z.string().optional(),
        art: z.enum(ARTS).optional(),
        coverImageUrl: z
          .string()
          .url()
          .optional()
          .describe("Public https URL of a cover image (JPG/PNG/WebP). Downloaded and stored in the Media library."),
        coverImageBase64: z
          .string()
          .optional()
          .describe("Alternative to coverImageUrl: image as base64 or data: URL (max 10 MB)."),
        coverImageAlt: z.string().max(200).optional().describe("Alt text describing the image"),
        tweetText: z.string().max(250).optional().describe("Tweet posted to X when the article is published (link added automatically)"),
        removeCover: z.boolean().optional().describe("Remove the cover image (falls back to built-in art)"),
        publish: z.boolean().optional(),
        publishedAt: z.string().optional(),
        },
      },
      async ({ slug, ...rest }) => {
        try {
          return json(await updatePost(slug, rest));
        } catch (e) {
          return fail(e);
        }
      }
    );

    server.tool("list_posts", "List recent posts (drafts included) with status and URLs.", {
      limit: z.number().int().min(1).max(100).default(20),
    }, async ({ limit }) => {
      try {
        return json(await listPosts(limit));
      } catch (e) {
        return fail(e);
      }
    });

    server.tool(
      "add_ideas",
      "Save raw article ideas to the brain dump (inbox column of the ideas board). Split a messy brain dump into one item per idea.",
      {
        ideas: z
          .array(
            z.object({
              title: z.string().min(3).max(160).describe("Short, punchy working title"),
              notes: z.string().optional().describe("The user's rough thoughts, angle, examples — keep their words"),
              narrative: z.string().optional().describe("Narrative slug if obvious (see list_narratives)"),
              priority: z.enum(["low", "medium", "high"]).optional(),
            })
          )
          .min(1)
          .max(50),
      },
      async ({ ideas }) => {
        try {
          return json(await addIdeas(ideas));
        } catch (e) {
          return fail(e);
        }
      }
    );

    server.tool(
      "list_ideas",
      "List ideas from the ideas board, optionally by stage (inbox, shaping, drafting, scheduled, published, parked). Use to pick ideas to turn into articles.",
      { stage: z.enum(["inbox", "shaping", "drafting", "scheduled", "published", "parked"]).optional() },
      async ({ stage }) => {
        try {
          return json(await listIdeas(stage));
        } catch (e) {
          return fail(e);
        }
      }
    );

    server.tool("list_taxonomy", "List existing categories and tags, to reuse them instead of creating near-duplicates.", {}, async () => {
      try {
        return json(await listTaxonomy());
      } catch (e) {
        return fail(e);
      }
    });

    server.tool("list_narratives", "List the marketing narratives (angles) posts can be tagged with.", {}, async () => {
      try {
        return json(await listNarratives());
      } catch (e) {
        return fail(e);
      }
    });

    server.tool(
      "get_stats",
      "Marketing stats for the last N days: totals, narratives ranked by leads, headline test, top posts, sources. No personal data.",
      { days: z.number().int().min(1).max(365).default(30) },
      async ({ days }) => {
        try {
          const d = await getDashboardData(days);
          const row = (r: any) => ({
            name: r.label,
            views: r.views,
            engagedRate: +engagedRate(r).toFixed(3),
            avgReadSeconds: avgRead(r),
            likes: r.likes,
            comments: r.comments,
            ctaClicks: r.cta,
            leads: r.leads,
            leadRate: +conv(r).toFixed(4),
          });
          return json({
            days,
            totals: row(d.totals),
            consentRate: +d.consentRate.toFixed(3),
            newLeadsOpen: d.openLeads,
            narratives: d.narratives.map(row),
            categories: d.categories.map(row),
            headlineTest: d.variants.map(row),
            topPosts: d.posts.map(row),
            sources: d.sources.map(row),
          });
        } catch (e) {
          return fail(e);
        }
      }
    );
  },
  { serverInfo: { name: "firedonthire", version: "1.0.0" } },
  { basePath: "/connector", maxDuration: 60, disableSse: true }
);

function authorized(req: Request) {
  const secret = process.env.MCP_SECRET;
  if (!secret || secret.length < 24) return false;
  const url = new URL(req.url);
  const key = url.searchParams.get("key") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return key === secret;
}

async function handler(req: Request) {
  if (!authorized(req)) return new Response("unauthorized", { status: 401 });
  return mcp(req);
}

export { handler as GET, handler as POST, handler as DELETE };
