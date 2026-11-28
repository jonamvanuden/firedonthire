import type { CollectionConfig } from "payload";

/**
 * Reader comments. Created only by server actions (Local API) after an Auth.js sign-in,
 * so the REST/GraphQL API is locked to admins. Admins moderate by ticking "hidden".
 */
export const Comments: CollectionConfig = {
  slug: "comments",
  admin: {
    useAsTitle: "body",
    defaultColumns: ["authorName", "body", "post", "hidden", "createdAt"],
    group: "Community",
  },
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    { name: "post", type: "relationship", relationTo: "posts", required: true, index: true },
    { name: "body", type: "textarea", required: true, maxLength: 2000 },
    { name: "hidden", type: "checkbox", defaultValue: false, admin: { position: "sidebar" } },
    {
      type: "collapsible",
      label: "Author",
      admin: { position: "sidebar" },
      fields: [
        { name: "authorId", type: "text", required: true, index: true, admin: { readOnly: true } },
        { name: "authorName", type: "text", required: true },
        { name: "authorImage", type: "text" },
        { name: "provider", type: "text", admin: { readOnly: true } },
      ],
    },
  ],
};
