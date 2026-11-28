import { isAdminRequest } from "@/lib/admin";
import { getPayloadClient } from "@/lib/content";

const COLS = [
  "createdAt",
  "name",
  "email",
  "company",
  "teamSize",
  "budget",
  "status",
  "narrative",
  "variant",
  "source",
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "utmContent",
  "referrer",
  "fromPath",
  "landingPage",
  "message",
];

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // also neutralise spreadsheet formula injection
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(req: Request) {
  if (!(await isAdminRequest(req))) return new Response("unauthorized", { status: 401 });
  const payload = await getPayloadClient();
  const res = await payload.find({ collection: "leads", sort: "-createdAt", pagination: false, depth: 0 });
  const lines = [COLS.join(","), ...res.docs.map((l: any) => COLS.map((c) => esc(l[c])).join(","))];
  return new Response("﻿" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
