"use client";

import { useMemo, useState } from "react";

const SOURCES: Record<string, string> = {
  linkedin: "social",
  newsletter: "email",
  x: "social",
  facebook: "social",
  youtube: "video",
  partner: "referral",
};

/** Build tracked links for LinkedIn posts / newsletters so the dashboard can attribute them. */
export default function UtmBuilder({
  siteUrl,
  posts,
  narratives,
}: {
  siteUrl: string;
  posts: { slug: string; title: string }[];
  narratives: { slug: string; name: string }[];
}) {
  const [page, setPage] = useState("/");
  const [source, setSource] = useState("linkedin");
  const [campaign, setCampaign] = useState("");
  const [content, setContent] = useState(narratives[0]?.slug ?? "");
  const [copied, setCopied] = useState(false);

  const url = useMemo(() => {
    const u = new URL(page, siteUrl);
    u.searchParams.set("utm_source", source);
    u.searchParams.set("utm_medium", SOURCES[source] ?? "referral");
    if (campaign) u.searchParams.set("utm_campaign", campaign.trim().toLowerCase().replace(/\s+/g, "-"));
    if (content) u.searchParams.set("utm_content", content);
    return u.toString();
  }, [page, source, campaign, content, siteUrl]);

  return (
    <div className="utm">
      <div className="utm-grid">
        <label>
          Page
          <select value={page} onChange={(e) => setPage(e.target.value)}>
            <option value="/">Home</option>
            <option value="/contact">Contact</option>
            {posts.map((p) => (
              <option key={p.slug} value={`/blog/${p.slug}`}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Channel
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            {Object.keys(SOURCES).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Campaign
          <input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="e.g. dec-week-1" />
        </label>
        <label>
          Narrative / angle
          <select value={content} onChange={(e) => setContent(e.target.value)}>
            <option value="">—</option>
            {narratives.map((n) => (
              <option key={n.slug} value={n.slug}>
                {n.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="utm-out">
        <code>{url}</code>
        <button
          className="btn btn-primary btn-sm"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
    </div>
  );
}
