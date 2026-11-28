import { isAdminRequest } from "@/lib/admin";
import { getPayloadClient } from "@/lib/content";

const COLS = ["createdAt", "email", "status", "source", "post", "narrative", "consentAt"];

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(req: Request) {
  if (!(await isAdminRequest(req))) return new Response("unauthorized", { status: 401 });
  const payload = await getPayloadClient();
  const res = await payload.find({ collection: "subscribers", sort: "-createdAt", pagination: false, depth: 0 });
  const lines = [COLS.join(","), ...res.docs.map((d: any) => COLS.map((c) => esc(d[c])).join(","))];
  return new Response("﻿" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
