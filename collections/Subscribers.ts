import type { CollectionConfig } from "payload";

/** Newsletter sign-ups from the "Get New Articles" box. */
export const Subscribers: CollectionConfig = {
  slug: "subscribers",
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "status", "source", "narrative", "createdAt"],
    group: "Marketing",
    description:
      "Newsletter sign-ups. Status stays “pending” until double opt-in is connected (confirmation email) — required before sending newsletters in the EU.",
  },
  defaultSort: "-createdAt",
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    { name: "email", type: "email", required: true, unique: true, index: true },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "pending",
      index: true,
      admin: { position: "sidebar" },
      options: [
        { label: "Pending (not confirmed)", value: "pending" },
        { label: "Confirmed", value: "confirmed" },
        { label: "Unsubscribed", value: "unsubscribed" },
      ],
    },
    { name: "source", type: "text", admin: { description: "Page where they signed up" } },
    { name: "post", type: "text", admin: { description: "Article slug, if signed up on an article" } },
    { name: "narrative", type: "text" },
    { name: "consentAt", type: "date", admin: { position: "sidebar", readOnly: true } },
    { name: "notes", type: "textarea", admin: { position: "sidebar" } },
  ],
};
