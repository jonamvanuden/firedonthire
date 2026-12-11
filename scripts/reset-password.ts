/**
 * Reset a CMS admin password (or list admin accounts) — run ON THE SERVER.
 *
 *   cd /srv/firedonthire
 *   npx payload run scripts/reset-password.ts                       # list admin emails
 *   RESET_EMAIL=you@firedonthire.com RESET_PASSWORD='new-pass' \
 *     npx payload run scripts/reset-password.ts                     # set a new password
 *
 * Also clears a login lockout (too many failed attempts).
 */
import { getPayload } from "payload";
import config from "../payload.config";

const payload = await getPayload({ config });
const email = process.env.RESET_EMAIL?.trim().toLowerCase();
const password = process.env.RESET_PASSWORD;

const { docs } = await payload.find({ collection: "users", limit: 100, depth: 0, overrideAccess: true });

if (!email || !password) {
  console.log(`Admin accounts (${docs.length}):`);
  for (const u of docs) console.log(`  - ${u.email}`);
  console.log("\nSet RESET_EMAIL and RESET_PASSWORD to change a password.");
  process.exit(0);
}

if (password.length < 10) {
  console.error("RESET_PASSWORD must be at least 10 characters.");
  process.exit(1);
}

const user = docs.find((u) => String(u.email).toLowerCase() === email);
if (!user) {
  console.error(`No admin with email ${email}. Existing: ${docs.map((u) => u.email).join(", ") || "none"}`);
  process.exit(1);
}

await payload.update({
  collection: "users",
  id: user.id,
  data: { password, loginAttempts: 0, lockUntil: null } as Record<string, unknown>,
  overrideAccess: true,
});
console.log(`✅ Password updated for ${user.email}. Log in at /admin, then open /dashboard.`);
process.exit(0);
