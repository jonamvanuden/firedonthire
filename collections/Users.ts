import type { CollectionConfig } from "payload";

/** Admin / editor accounts for the CMS. Readers who comment sign in via Auth.js and are NOT stored here. */
export const Users: CollectionConfig = {
  slug: "users",
  auth: true,
  admin: { useAsTitle: "email", group: "Admin" },
  fields: [{ name: "name", type: "text" }],
};
