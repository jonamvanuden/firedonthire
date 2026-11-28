"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { pageContext } from "@/lib/track-client";

/**
 * Link to the sales form that carries the page + narrative it was clicked on,
 * via the URL (no storage needed), so every lead is attributed.
 */
export default function ContactLink({
  children,
  className,
  cta,
}: {
  children: React.ReactNode;
  className?: string;
  cta: string;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";

  return (
    <Link
      href="/contact"
      className={className}
      data-track-cta={cta}
      onClick={(e) => {
        e.preventDefault();
        const ctx = pageContext();
        const q = new URLSearchParams({ from: pathname });
        if (ctx.narrative) q.set("n", ctx.narrative);
        if (ctx.variant) q.set("v", ctx.variant);
        router.push(`/contact?${q.toString()}`);
      }}
    >
      {children}
    </Link>
  );
}
