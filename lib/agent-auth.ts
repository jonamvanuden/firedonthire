/** Agents (Rainmaker, scripts) authenticate with the same key as /api/publish. */
export function agentAuthorized(req: Request) {
  const key = process.env.PUBLISH_API_KEY;
  return Boolean(key && key.length >= 24 && req.headers.get("authorization") === `Bearer ${key}`);
}

export const unauthorized = () => Response.json({ error: "unauthorized" }, { status: 401 });
