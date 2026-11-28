import type { CollectionConfig } from "payload";
import { slugHook } from "../lib/slugify";

/** Free-form tags (ai-agents, hiring, eu-ai-act …). Many per post; create them inline from the post editor. */
export const Tags: CollectionConfig = {
  slug: "tags",
  admin: { useAsTitle: "name", defaultColumns: ["name", "slug"], group: "Content" },
  access: { read: () => true },
  defaultSort: "name",
  fields: [
    { name: "name", type: "text", required: true, unique: true },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { position: "sidebar" },
      hooks: { beforeValidate: [slugHook("name")] },
    },
  ],
};
