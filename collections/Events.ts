import type { CollectionConfig } from "payload";

/**
 * First-party analytics events. No IP addresses, no user agents, no fingerprinting.
 * visitorId / sessionId are only filled when the visitor opted in to analytics.
 */
export const Events: CollectionConfig = {
  slug: "events",
  admin: {
    useAsTitle: "type",
    defaultColumns: ["type", "path", "narrative", "cta", "consented", "createdAt"],
    group: "Analytics",
  },
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: "type",
      type: "select",
      required: true,
      index: true,
      options: ["pageview", "cta_click", "like", "comment", "newsletter_signup", "lead"],
    },
    { name: "path", type: "text" },
    { name: "post", type: "text", index: true, admin: { description: "Post slug" } },
    { name: "narrative", type: "text", index: true, admin: { description: "Narrative slug" } },
    { name: "variant", type: "text", admin: { description: "Hero headline variant shown" } },
    { name: "cta", type: "text" },
    { name: "utmSource", type: "text" },
    { name: "utmMedium", type: "text" },
    { name: "utmCampaign", type: "text" },
    { name: "utmContent", type: "text" },
    { name: "referrer", type: "text", admin: { description: "Referrer host only" } },
    { name: "device", type: "select", options: ["mobile", "tablet", "desktop"] },
    { name: "consented", type: "checkbox", defaultValue: false },
    { name: "visitorId", type: "text", index: true },
    { name: "sessionId", type: "text" },
    { name: "pageviewId", type: "text", index: true },
    { name: "readSeconds", type: "number" },
    { name: "scrollDepth", type: "number" },
  ],
};
