import type { CollectionConfig } from "payload";

/** One row per (post, reader). Written by server actions only. */
export const Likes: CollectionConfig = {
  slug: "likes",
  admin: { defaultColumns: ["post", "userId", "createdAt"], group: "Community" },
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: () => false,
    delete: ({ req: { user } }) => Boolean(user),
  },
  indexes: [{ fields: ["post", "userId"], unique: true }],
  fields: [
    { name: "post", type: "relationship", relationTo: "posts", required: true, index: true },
    { name: "userId", type: "text", required: true, index: true },
  ],
};
