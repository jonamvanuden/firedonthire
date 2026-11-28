import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Apple from "next-auth/providers/apple";
import Twitter from "next-auth/providers/twitter";
import Facebook from "next-auth/providers/facebook";
import LinkedIn from "next-auth/providers/linkedin";

/**
 * Reader sign-in (for likes & comments). A provider is only enabled when its
 * AUTH_<PROVIDER>_ID env var is set, so you can add them one at a time.
 */
const all = [
  { id: "google", name: "Google", provider: Google, env: "AUTH_GOOGLE_ID" },
  { id: "linkedin", name: "LinkedIn", provider: LinkedIn, env: "AUTH_LINKEDIN_ID" },
  { id: "apple", name: "Apple", provider: Apple, env: "AUTH_APPLE_ID" },
  { id: "twitter", name: "X (Twitter)", provider: Twitter, env: "AUTH_TWITTER_ID" },
  { id: "facebook", name: "Facebook", provider: Facebook, env: "AUTH_FACEBOOK_ID" },
] as const;

const enabled = all.filter((p) => Boolean(process.env[p.env]));

export const enabledProviders = enabled.map(({ id, name }) => ({ id, name }));

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: enabled.map((p) => p.provider),
  session: { strategy: "jwt" },
  pages: { signIn: "/signin" },
  trustHost: true,
  callbacks: {
    jwt({ token, account }) {
      if (account) {
        // Stable reader id, e.g. "google:1234567890"
        token.uid = `${account.provider}:${account.providerAccountId}`;
        token.provider = account.provider;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = (token.uid as string) ?? token.sub ?? "";
      session.user.provider = (token.provider as string) ?? "";
      return session;
    },
  },
});
