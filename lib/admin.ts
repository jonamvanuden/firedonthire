import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPayloadClient } from "./content";

/** Only Payload admin users (logged in at /admin) may see the dashboard. */
export async function requireAdmin(returnTo = "/dashboard") {
  const payload = await getPayloadClient();
  const { user } = await payload.auth({ headers: await headers() });
  if (!user) redirect(`/admin/login?redirect=${encodeURIComponent(returnTo)}`);
  return user;
}

export async function isAdminRequest(req: Request) {
  const payload = await getPayloadClient();
  const { user } = await payload.auth({ headers: req.headers });
  return Boolean(user);
}
