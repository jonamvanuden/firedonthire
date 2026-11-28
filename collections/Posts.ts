import type { CollectionConfig } from "payload";

import { slugify } from "../lib/slugify";
import { composeTweet, postToX, xConfigured } from "../lib/x";

export const Posts: CollectionConfig = {
  slug: "posts",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "category", "generatedBy", "publishedAt", "_status"],
    preview: (doc) => `/blog/${doc.slug}`,
  },
  versions: { drafts: true },
  hooks: {
    // When a post goes live, move its linked idea(s) to "published" on the ideas board.
    afterChange: [
      async ({ doc, req }) => {
        if (doc._status !== "published") return doc;
        try {
          await req.payload.update({
            collection: "ideas",
            where: { and: [{ post: { equals: doc.id } }, { stage: { not_equals: "published" } }] },
            data: { stage: "published" } as any,
            req,
          });
        } catch (e) {
          req.payload.logger.error(e);
        }
        return doc;
      },
      // Approval flow: when you publish a post that has tweet text, post it to X once.
      async ({ doc, req, context }) => {
        if (context?.skipTweet) return doc;
        if (doc._status !== "published" || !doc.tweetText?.trim() || doc.tweetedAt) return doc;
        if (!xConfigured()) return doc;
        const site = process.env.NEXT_PUBLIC_SITE_URL || "https://firedonthire.com";
        const link = `${site}/blog/${doc.slug}?utm_source=x&utm_medium=social&utm_campaign=rainmaker${
          typeof doc.narrative === "object" && doc.narrative?.slug ? `&utm_content=${doc.narrative.slug}` : ""
        }`;
        let data: Record<string, unknown>;
        try {
          const tweet = await postToX(composeTweet(doc.tweetText, link));
          data = { tweetedAt: new Date().toISOString(), tweetUrl: tweet.url, tweetError: null };
          req.payload.logger.info(`Tweeted ${doc.slug}: ${tweet.url}`);
        } catch (e) {
          data = { tweetError: e instanceof Error ? e.message : String(e) };
          req.payload.logger.error(e);
        }
        await req.payload.update({
          collection: "posts",
          id: doc.id,
          data: data as any,
          context: { skipTweet: true },
          req,
        });
        return { ...doc, ...data };
      },
    ],
  },
  access: {
    // Public can read published posts; logged-in admins see drafts too.
    read: ({ req: { user } }) => (user ? true : { _status: { equals: "published" } }),
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { position: "sidebar", description: "Auto-generated from the title if empty" },
      hooks: {
        beforeValidate: [({ value, data }) => (value ? slugify(value) : slugify(data?.title))],
      },
    },
    {
      name: "publishedAt",
      type: "date",
      admin: { position: "sidebar" },
      defaultValue: () => new Date().toISOString(),
    },
    {
      name: "narrative",
      type: "relationship",
      relationTo: "narratives",
      admin: { position: "sidebar", description: "Marketing angle this post tests" },
    },
    { name: "readTime", type: "number", defaultValue: 5, admin: { position: "sidebar", description: "Minutes" } },
    { name: "excerpt", type: "textarea", required: true },
    { name: "category", type: "relationship", relationTo: "categories", index: true },
    {
      name: "tags",
      type: "relationship",
      relationTo: "tags",
      hasMany: true,
      admin: { description: "Type to search or create tags" },
    },
    { name: "coverImage", type: "upload", relationTo: "media" },
    {
      name: "art",
      type: "select",
      defaultValue: "agents",
      admin: { description: "Built-in cover art, used when no cover image is set" },
      options: [
        { label: "Robot hand", value: "agents" },
        { label: "Workflow loop", value: "workflow" },
        { label: "Chess king", value: "strategy" },
      ],
    },
    { name: "content", type: "richText", required: true },
    {
      type: "collapsible",
      label: "X / Twitter",
      admin: { position: "sidebar" },
      fields: [
        {
          name: "tweetText",
          type: "textarea",
          maxLength: 250,
          admin: { description: "Posted to X when you publish (link is added automatically). Leave empty to skip." },
        },
        { name: "tweetUrl", type: "text", admin: { readOnly: true } },
        { name: "tweetedAt", type: "date", admin: { readOnly: true } },
        { name: "tweetError", type: "text", admin: { readOnly: true, description: "Clear tweetedAt + this to retry" } },
      ],
    },
    {
      name: "generatedBy",
      type: "text",
      admin: { position: "sidebar", readOnly: true, description: "e.g. rainmaker — written by the agent" },
    },
  ],
};
