import type { CollectionConfig } from "payload";

/**
 * A "narrative" is a marketing angle / story you're testing (e.g. "cut costs", "move faster").
 * Posts are tagged with one, and narratives with hero copy rotate on the home page as an A/B/n test.
 * The dashboard compares narratives by engagement, CTA clicks and leads.
 */
export const Narratives: CollectionConfig = {
  slug: "narratives",
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "slug", "heroActive"],
    group: "Marketing",
  },
  access: { read: () => true },
  fields: [
    { name: "name", type: "text", required: true },
    { name: "slug", type: "text", required: true, unique: true, index: true },
    { name: "description", type: "textarea" },
    {
      name: "color",
      type: "select",
      admin: { description: "Tag color on the ideas board" },
      options: ["orange", "blue", "green", "purple", "pink", "teal"],
    },
    {
      type: "collapsible",
      label: "Home page hero (A/B test)",
      fields: [
        {
          name: "heroActive",
          type: "checkbox",
          defaultValue: false,
          admin: { description: "Include this narrative in the home page headline rotation" },
        },
        { name: "heroHeadline", type: "text", admin: { description: "e.g. “Insights on AI, Automation & the”" } },
        { name: "heroHighlight", type: "text", admin: { description: "Orange part, e.g. “Future of Work”" } },
        { name: "heroSubline", type: "textarea" },
      ],
    },
  ],
};
