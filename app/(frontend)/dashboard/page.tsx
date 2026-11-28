import type { Metadata } from "next";
import Link from "next/link";
import DailyBars from "@/components/dashboard/DailyBars";
import UtmBuilder from "@/components/dashboard/UtmBuilder";
import { requireAdmin } from "@/lib/admin";
import { avgRead, conv, ctr, engagedRate, getDashboardData, type Row } from "@/lib/analytics";
import { formatDate } from "@/lib/content";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90];
const pct = (v: number) => (v ? `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}%` : "–");
const secs = (s: number) => (s ? (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`) : "–");

type Props = { searchParams: Promise<{ range?: string }> };

export default async function Dashboard({ searchParams }: Props) {
  await requireAdmin();
  const { range } = await searchParams;
  const days = RANGES.includes(Number(range)) ? Number(range) : 30;
  const d = await getDashboardData(days);
  const t = d.totals;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.AUTH_URL || "https://firedonthire.com";

  const best = d.narratives.find((n) => n.views >= 20);

  return (
    <section className="container dash">
      <header className="dash-head">
        <div>
          <h1>Marketing dashboard</h1>
          <p className="muted">Which narratives turn readers into conversations.</p>
        </div>
        <div className="dash-controls">
          <div className="seg" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <Link key={r} href={`/dashboard?range=${r}`} className={r === days ? "on" : ""}>
                {r}d
              </Link>
            ))}
          </div>
          <a href="/dashboard/leads.csv" className="btn btn-outline btn-sm">
            Export leads
          </a>
          <a href="/dashboard/subscribers.csv" className="btn btn-outline btn-sm">
            Export subscribers
          </a>
          <Link href="/admin" className="btn btn-outline btn-sm">
            Open CMS
          </Link>
        </div>
      </header>

      <div className="kpis">
        <Kpi label="Page views" value={t.views} />
        <Kpi label="Visitors (opted in)" value={d.uniqueVisitors} hint={`${pct(d.consentRate)} consent rate`} />
        <Kpi label="Engaged reads" value={t.engaged} hint={`${pct(engagedRate(t))} of views · ≥30s`} />
        <Kpi label="Avg. read time" value={secs(avgRead(t))} />
        <Kpi label="CTA clicks" value={t.cta} hint={`${pct(ctr(t))} click rate`} />
        <Kpi label="Leads" value={t.leads} hint={`${pct(conv(t))} of views · ${d.openLeads} new`} accent />
        <Kpi label="Newsletter sign-ups" value={t.newsletter} hint={`${d.subscribers} subscribers total`} />
        <Kpi label="Likes · Comments" value={`${t.likes} · ${t.comments}`} />
      </div>

      <div className="dash-grid-2">
        <Card title="Page views per day">
          <DailyBars data={d.daily.map((x) => ({ date: x.date, value: x.views }))} unit="views" />
        </Card>
        <Card title="Leads per day">
          <DailyBars data={d.daily.map((x) => ({ date: x.date, value: x.leads }))} unit="leads" />
        </Card>
      </div>

      <Card
        title="Narratives — what’s working"
        subtitle={
          best
            ? `Best converting with ≥20 views: “${best.label}” at ${pct(conv(best))}.`
            : "Tag posts with a narrative in the CMS and share links with utm_content to compare angles."
        }
      >
        <RowTable rows={d.narratives} first="Narrative" full />
      </Card>

      <div className="dash-grid-2">
        <Card title="Home page headline test" subtitle="Each visitor sees one hero narrative at random.">
          <table className="dt">
            <thead>
              <tr>
                <th>Headline</th>
                <th>Shown</th>
                <th>CTA clicks</th>
                <th>Click rate</th>
                <th>Leads</th>
              </tr>
            </thead>
            <tbody>
              {d.variants.length === 0 && <Empty cols={5} />}
              {d.variants.map((r) => (
                <tr key={r.key}>
                  <td>{r.label}</td>
                  <td>{r.views}</td>
                  <td>{r.cta}</td>
                  <td>
                    <Meter v={ctr(r)} max={Math.max(...d.variants.map(ctr), 0.0001)} label={pct(ctr(r))} />
                  </td>
                  <td>{r.leads}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="Funnel">
          <Funnel
            steps={[
              ["Page views", t.views],
              ["Engaged reads", t.engaged],
              ["CTA clicks", t.cta],
              ["Leads", t.leads],
            ]}
          />
        </Card>
      </div>

      <Card title="Categories" subtitle="Article traffic and leads rolled up by category.">
        <RowTable rows={d.categories} first="Category" full />
      </Card>

      <Card title="Top articles">
        <RowTable rows={d.posts} first="Article" full />
      </Card>

      <div className="dash-grid-2">
        <Card title="Traffic sources" subtitle="utm_source, otherwise referrer. Lead sources need analytics consent.">
          <table className="dt">
            <thead>
              <tr>
                <th>Source</th>
                <th>Views</th>
                <th>Engaged</th>
                <th>Leads</th>
              </tr>
            </thead>
            <tbody>
              {d.sources.length === 0 && <Empty cols={4} />}
              {d.sources.map((r) => (
                <tr key={r.key}>
                  <td>{r.label}</td>
                  <td>{r.views}</td>
                  <td>{pct(engagedRate(r))}</td>
                  <td>{r.leads}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="Buttons clicked">
          <table className="dt">
            <thead>
              <tr>
                <th>CTA</th>
                <th>Clicks</th>
              </tr>
            </thead>
            <tbody>
              {d.ctas.length === 0 && <Empty cols={2} />}
              {d.ctas.map(([k, v]) => (
                <tr key={k}>
                  <td>
                    <code>{k}</code>
                  </td>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.devices.length > 0 && (
            <p className="muted small">Devices: {d.devices.map(([k, v]) => `${k} ${pct(v / t.views)}`).join(" · ")}</p>
          )}
        </Card>
      </div>

      <Card title="Recent leads">
        <table className="dt">
          <thead>
            <tr>
              <th>Date</th>
              <th>Name</th>
              <th>Company</th>
              <th>Status</th>
              <th>Narrative</th>
              <th>Source</th>
              <th>From page</th>
            </tr>
          </thead>
          <tbody>
            {d.recentLeads.length === 0 && <Empty cols={7} />}
            {d.recentLeads.map((l) => (
              <tr key={l.id}>
                <td>{formatDate(l.createdAt)}</td>
                <td>
                  <Link href={`/admin/collections/leads/${l.id}`} className="link-accent">
                    {l.name}
                  </Link>
                </td>
                <td>{l.company || "–"}</td>
                <td>
                  <span className={`status status-${l.status}`}>{l.status}</span>
                </td>
                <td>{l.narrative}</td>
                <td>{l.source || "–"}</td>
                <td>
                  <code>{l.fromPath || "–"}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card
        title="Campaign link builder"
        subtitle="Use these links in LinkedIn posts and newsletters. utm_content = narrative, so the angle is tracked even if the post links to the home page."
      >
        <UtmBuilder siteUrl={siteUrl} posts={d.postOptions} narratives={d.narrativeOptions} />
      </Card>
    </section>
  );
}

function Kpi({ label, value, hint, accent }: { label: string; value: number | string; hint?: string; accent?: boolean }) {
  return (
    <div className={`card kpi ${accent ? "kpi-accent" : ""}`}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      {hint && <span className="kpi-hint">{hint}</span>}
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="card dash-card">
      <h2>{title}</h2>
      {subtitle && <p className="muted small">{subtitle}</p>}
      {children}
    </section>
  );
}

function Empty({ cols }: { cols: number }) {
  return (
    <tr>
      <td colSpan={cols} className="muted">
        No data yet for this range.
      </td>
    </tr>
  );
}

function Meter({ v, max, label }: { v: number; max: number; label: string }) {
  return (
    <span className="meter">
      <span className="meter-track">
        <span className="meter-fill" style={{ width: `${Math.round((v / max) * 100)}%` }} />
      </span>
      <span>{label}</span>
    </span>
  );
}

function RowTable({ rows, first, full }: { rows: Row[]; first: string; full?: boolean }) {
  const maxConv = Math.max(...rows.map(conv), 0.0001);
  return (
    <div className="dt-wrap">
      <table className="dt">
        <thead>
          <tr>
            <th>{first}</th>
            <th>Views</th>
            <th>Engaged</th>
            <th>Avg. read</th>
            {full && <th>Likes</th>}
            {full && <th>Comments</th>}
            <th>CTA clicks</th>
            <th>Leads</th>
            <th>Lead rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <Empty cols={full ? 9 : 7} />}
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="dt-name">{r.label}</td>
              <td>{r.views}</td>
              <td>{pct(engagedRate(r))}</td>
              <td>{secs(avgRead(r))}</td>
              {full && <td>{r.likes}</td>}
              {full && <td>{r.comments}</td>}
              <td>{r.cta}</td>
              <td>
                <strong>{r.leads}</strong>
              </td>
              <td>
                <Meter v={conv(r)} max={maxConv} label={pct(conv(r))} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Funnel({ steps }: { steps: [string, number][] }) {
  const top = Math.max(1, steps[0][1]);
  return (
    <ol className="funnel">
      {steps.map(([label, v], i) => {
        const prev = i ? steps[i - 1][1] : 0;
        return (
          <li key={label}>
            <div className="funnel-head">
              <span>{label}</span>
              <span>
                <strong>{v}</strong>
                {i > 0 && <span className="muted"> · {prev ? pct(v / prev) : "–"} of previous</span>}
              </span>
            </div>
            <span className="funnel-track">
              <span className="funnel-fill" style={{ width: `${Math.max(v ? 1 : 0, (v / top) * 100)}%` }} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
