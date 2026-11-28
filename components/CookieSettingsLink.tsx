"use client";

import { OPEN_CONSENT_EVENT } from "@/lib/track-client";

export default function CookieSettingsLink() {
  return (
    <button className="link-btn footer-link" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_CONSENT_EVENT))}>
      Cookie settings
    </button>
  );
}
