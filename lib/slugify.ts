export const slugify = (s?: string) =>
  (s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 90);

/** Payload field hook: fill slug from `name` (or `title`) when empty. */
export const slugHook =
  (from: "name" | "title") =>
  ({ value, data }: { value?: unknown; data?: Record<string, unknown> }) =>
    typeof value === "string" && value ? slugify(value) : slugify(String(data?.[from] ?? ""));
