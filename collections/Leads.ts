import type { CollectionConfig } from "payload";

/** Sales inquiries from the "Contact me" form, with marketing attribution. */
export const Leads: CollectionConfig = {
  slug: "leads",
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "company", "status", "narrative", "source", "createdAt"],
    group: "Marketing",
  },
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    { name: "name", type: "text", required: true },
    { name: "email", type: "email", required: true },
    { name: "company", type: "text" },
    { name: "teamSize", type: "select", options: ["1-10", "11-50", "51-200", "200+"] },
    { name: "budget", type: "select", options: ["< €5k", "€5k–15k", "€15k–50k", "€50k+", "Not sure yet"] },
    { name: "message", type: "textarea", required: true },
    { name: "privacyAccepted", type: "checkbox", required: true },
    {
      name: "status",
      type: "select",
      defaultValue: "new",
      index: true,
      admin: { position: "sidebar" },
      options: ["new", "contacted", "qualified", "won", "lost"],
    },
    { name: "notes", type: "textarea", admin: { position: "sidebar" } },
    {
      type: "collapsible",
      label: "Attribution",
      fields: [
        { name: "fromPath", type: "text", admin: { description: "Page the visitor clicked “Contact” on" } },
        { name: "narrative", type: "text", index: true },
        { name: "variant", type: "text" },
        { name: "source", type: "text", admin: { description: "utm_source or referrer, or “unknown”" } },
        { name: "utmSource", type: "text" },
        { name: "utmMedium", type: "text" },
        { name: "utmCampaign", type: "text" },
        { name: "utmContent", type: "text" },
        { name: "referrer", type: "text" },
        { name: "landingPage", type: "text" },
        { name: "visitorId", type: "text", admin: { description: "Only set with analytics consent" } },
      ],
    },
  ],
};
