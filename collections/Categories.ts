import type { CollectionConfig } from "payload";
import { slugHook } from "../lib/slugify";

export const CATEGORY_COLORS = ["orange", "blue", "green", "purple", "pink", "teal", "gray"];

/** Top-level sections (Tech, Business, Politics …). One per post. */
export const Categories: CollectionConfig = {
  slug: "categories",
  admin: { useAsTitle: "name", defaultColumns: ["name", "slug", "color"], group: "Content" },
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
    { name: "color", type: "select", defaultValue: "orange", options: CATEGORY_COLORS },
    { name: "description", type: "textarea" },
  ],
};
