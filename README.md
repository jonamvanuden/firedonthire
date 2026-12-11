# FireDontHire

Blog + consulting site. **Next.js 15 (App Router) + Payload CMS 3 + Auth.js v5.**

- `/` – home (hero, latest articles, about, newsletter)
- `/blog`, `/blog/[slug]` – articles from Payload, with **likes** and **comments**
- `/services`, `/about`, `/contact`
- `/signin` – reader sign-in (Google, Apple, X/Twitter, Facebook)
- `/admin` – Payload admin (write posts, moderate comments, see likes)

## Setup

```bash
cp .env.example .env          # fill in DATABASE_URI, PAYLOAD_SECRET, AUTH_SECRET
npm install
npm run generate:importmap    # Payload admin import map
npm run generate:types        # optional: payload-types.ts
npm run seed                  # 3 starter posts + first admin user
npm run dev
```

Postgres for local dev:
```bash
docker run -d --name fdh-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=firedonthire -p 5432:5432 postgres:16
```

## How it fits together

| Piece | Where |
|---|---|
| Content model (Posts, Comments, Likes, Media, Users) | `collections/`, `payload.config.ts` |
| Admin UI + REST API | `app/(payload)/` (Payload boilerplate) |
| Public site | `app/(frontend)/` |
| Reader auth (OAuth) | `auth.ts`, `app/(frontend)/api/auth/[...nextauth]` |
| Like / comment / delete server actions | `app/(frontend)/actions.ts` |
| Data access (Payload Local API) | `lib/content.ts` |

- **Admins** (Payload `users`) log in at `/admin` with email + password.
- **Readers** sign in via OAuth through Auth.js (JWT sessions, no extra table). Their id is stored on comments/likes as `provider:accountId`.
- Comments & likes are written only through server actions; the Payload REST API for them is admin-only.
- Moderation: tick **hidden** on a comment in `/admin` → it disappears from the site.
- Basic rate limit: 5 comments per reader per 10 minutes.

## OAuth providers

Callback URL for each: `https://YOUR_DOMAIN/api/auth/callback/<google|apple|twitter|facebook>`

- **Google** – Google Cloud Console → Credentials → OAuth client (Web).
- **Apple** – needs an Apple Developer account, a Services ID + key; `AUTH_APPLE_SECRET` is a generated JWT (see Auth.js Apple docs). Apple doesn't allow `localhost` callbacks — test on a real HTTPS domain.
- **X/Twitter** – developer portal → OAuth 2.0 client (confidential).
- **Facebook** – Meta for Developers → Facebook Login.

A provider shows up on the site only when its `AUTH_*_ID` is set.

## Marketing analytics, leads & dashboard

**Dashboard:** `/dashboard` (log in at `/admin` first; only Payload admins can see it).
Shows KPIs, views/leads per day, **narratives ranked by leads & lead rate**, the home-page headline A/B test,
funnel, top articles, traffic sources, clicked buttons, recent leads, CSV export and a **UTM link builder**.

**Narratives** (CMS → Marketing → Narratives) are the angles you're testing. Tag each post with one.
Narratives with *heroActive* + headline rotate randomly on the home page (A/B/n test).
For LinkedIn/newsletter posts, build links in the dashboard: `utm_content=<narrative>` credits that angle.

**Contact me:** floating button on every page + all “Work with me / Get in touch” buttons → `/contact?from=…&n=…`.
Every lead is stored in CMS → Marketing → Leads with the page, narrative and (with consent) first-touch source.
Set `LEAD_WEBHOOK_URL` for an instant Slack/Discord/n8n ping.

### Privacy model (GDPR / TDDDG)
| Tier | When | What |
|---|---|---|
| Anonymous | always (`cookieless` mode) | page path, article, narrative, utm params, referrer domain, device class, read time, scroll depth, CTA clicks. No cookies, no IP, no UA stored. |
| Analytics | after opt-in | + random visitor ID (localStorage), session ID, first-touch campaign → lead attribution |
| Marketing | after opt-in | LinkedIn Insight Tag (if `NEXT_PUBLIC_LINKEDIN_PARTNER_ID` is set) |

- Banner has equal-weight “Essential only / Customize / Accept all”; “Cookie settings” in the footer reopens it.
- Want zero tracking before consent? Set `NEXT_PUBLIC_ANALYTICS_MODE=consent-only`.
- Retention: cron `GET /api/analytics/cleanup` with `Authorization: Bearer $CRON_SECRET` deletes events after 13 months.
- `/privacy` and `/imprint` are **templates** — fill the placeholders and get them checked. This is not legal advice.

## Categories & tags

- **Categories** (CMS → Content → Categories): one per post, with a color — seeded: Tech, Business, Politics, Future of Work. Add any you like.
- **Tags**: many per post, free-form; create them inline in the post editor.
- Blog filter bar: `/blog?category=tech`, tag pages: `/blog?tag=ai-agents`. Posts show tag chips and *Related articles* (shared tags first).
- Dashboard has a **Categories** table (views, engagement, leads per category).
- Connector: `create_post` / `update_post` accept `category` and `tags` (created if new); `list_taxonomy` lists existing ones.

> Schema change: `category` went from a fixed select to a relation. On first `npm run dev` Payload asks to
> push the DB change — accept (no real data yet), then run `npm run seed` again to assign categories & tags.

## Ideas board (brain dump → roadmap)

In the admin sidebar: **💡 Ideas board** (`/admin/ideas-board`).
- Type or paste into the dump box — one idea per line, `Title — notes` splits title and notes. ⌘/Ctrl+Enter saves.
- Drag cards between **Brain dump → Shaping → Drafting → Scheduled → Published** (and Parked) and reorder within a column.
- Click a card to edit notes, narrative, priority, target date — or **Turn into draft post** (creates a linked draft and moves the idea to Drafting).
- When the linked post is published, the idea moves to Published automatically.
- Via the Claude connector: “dump these ideas: …” → `add_ideas`; “what's in my brain dump?” → `list_ideas`.

After pulling this, run `npm run generate:importmap` (the board is a custom admin view).

## Publish from Claude (connector)

The site exposes an MCP connector at `/connector/mcp`, so Claude can post articles you paste into chat.

1. Set `MCP_SECRET` (`openssl rand -hex 32`) and `NEXT_PUBLIC_SITE_URL` in `.env`, deploy.
2. In Claude: **Settings → Connectors → Add custom connector** → URL
   `https://firedonthire.com/connector/mcp?key=<MCP_SECRET>`
3. In a new chat: paste an article and say e.g. *“post this as a draft, narrative cost-savings”*.

Cover images: `create_post` / `update_post` accept `coverImageUrl` (public https image, downloaded into Media) or `coverImageBase64`, plus `coverImageAlt`; `removeCover` on update. JPG/PNG/WebP/GIF/AVIF, max 10 MB, private/internal URLs blocked.

Tools: `add_ideas`, `list_ideas`, `create_post` (Markdown → rich text, draft by default), `update_post`, `list_posts`, `list_narratives`,
`get_stats` (narrative performance, no personal data).
Treat the connector URL like a password — anyone with it can publish. Rotate `MCP_SECRET` if it leaks.

REST alternative for scripts / n8n: `POST /api/publish` (and `PATCH` to update) with `Authorization: Bearer $PUBLISH_API_KEY`.

## Deployment (GitHub Actions → server)

Every push to `main` builds on GitHub (`.github/workflows/deploy.yml`), rsyncs the result incl. `node_modules`
to `/srv/firedonthire`, then runs `scripts/after-deploy.sh` (migrations + `systemctl restart firedonthire`).
The server never builds — it stays light.

Repo settings → **Secrets and variables → Actions**:
- Secrets: `SSH_HOST` (server IP), `SSH_USER` (default `root`), `SSH_KEY` (private deploy key)
- Variables (optional): `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ANALYTICS_MODE`, `NEXT_PUBLIC_LINKEDIN_PARTNER_ID`

Never uploaded / never deleted on the server: `.env`, `media/`, `migrations/`.
Schema changes: on the server run `npx payload migrate:create <name>` once; deploys then apply them.

## Agent API (Rainmaker) & X posting

Agents authenticate with `Authorization: Bearer $PUBLISH_API_KEY`:
- `POST /api/agent/claim` → next idea (top of Shaping, else Brain dump), moved to Drafting. 204 = backlog empty.
- `POST /api/agent/release` `{id, error}` → put an idea back with the error noted.
- `GET /api/agent/context` → existing posts, categories, tags, narratives.
- `POST /api/publish` with `publish:false, ideaId, tweetText, generatedBy:"rainmaker"` → draft linked to the idea.

**Approval flow:** drafts never go live by themselves. Publishing a post in `/admin` that has *Tweet text*
posts it to X once (with a UTM-tagged link) and stores the tweet URL on the post. Needs `X_API_*` keys in `.env`.

## Forgot the admin password

On the server:
```bash
cd /srv/firedonthire
npx payload run scripts/reset-password.ts            # lists admin emails
RESET_EMAIL=you@firedonthire.com RESET_PASSWORD='new-long-password' \
  npx payload run scripts/reset-password.ts          # sets a new password, clears lockout
```
Then log in at `/admin` and open `/dashboard`.

## Still TODO
- Newsletter subscribers are stored in CMS → Marketing → Subscribers (status *pending*). Connect an email provider for double opt-in before sending.
- Fill in `/imprint` and `/privacy`.
