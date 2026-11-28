import type { CollectionConfig } from "payload";

import { slugify } from "../lib/slugify";

export const Posts: CollectionConfig = {
  slug: "posts",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "category", "publishedAt", "_status"],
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
  ],
};
