import path from "path";
import { fileURLToPath } from "url";
import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import sharp from "sharp";

import { Users } from "./collections/Users";
import { Media } from "./collections/Media";
import { Posts } from "./collections/Posts";
import { Comments } from "./collections/Comments";
import { Likes } from "./collections/Likes";
import { Narratives } from "./collections/Narratives";
import { Events } from "./collections/Events";
import { Leads } from "./collections/Leads";
import { Subscribers } from "./collections/Subscribers";
import { Ideas } from "./collections/Ideas";
import { Categories } from "./collections/Categories";
import { Tags } from "./collections/Tags";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: {
      titleSuffix: " · FireDontHire",
      icons: [
        { rel: "icon", type: "image/svg+xml", url: "/favicon.svg" },
        { rel: "apple-touch-icon", url: "/apple-touch-icon.png" },
      ],
    },
    components: {
      afterNavLinks: ["/components/admin/AdminNavLinks"],
      views: {
        ideasBoard: {
          Component: "/components/admin/IdeasBoardView",
          path: "/ideas-board",
        },
      },
    },
  },
  collections: [Posts, Categories, Tags, Ideas, Narratives, Leads, Subscribers, Comments, Likes, Events, Media, Users],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI || "" },
  }),
  sharp,
});
