"use client";

import { usePathname } from "next/navigation";
import ContactLink from "./ContactLink";

const HIDDEN = [/^\/contact/, /^\/signin/, /^\/dashboard/];

/** Floating “Contact me” button on every public page. */
export default function ContactFab() {
  const pathname = usePathname() ?? "/";
  if (HIDDEN.some((r) => r.test(pathname))) return null;
  return (
    <ContactLink cta="floating_contact" className="contact-fab">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12Z" strokeLinejoin="round" />
      </svg>
      <span>Contact me</span>
    </ContactLink>
  );
}
