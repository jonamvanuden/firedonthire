import type { Metadata } from "next";
import SignInButtons from "@/components/SignInButtons";
import { Flame } from "@/components/icons";

export const metadata: Metadata = { title: "Sign in" };

type Props = { searchParams: Promise<{ callbackUrl?: string }> };

export default async function SignInPage({ searchParams }: Props) {
  const { callbackUrl } = await searchParams;
  // only allow relative redirects
  const redirectTo = callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/";

  return (
    <section className="container page signin-page">
      <div className="card signin-card">
        <Flame size={44} />
        <h1>Sign in to FireDontHire</h1>
        <p className="muted">Like articles and join the discussion.</p>
        <SignInButtons redirectTo={redirectTo} />
      </div>
    </section>
  );
}
