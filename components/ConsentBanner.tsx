"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ANALYTICS_MODE, getConsent, OPEN_CONSENT_EVENT, setConsent } from "@/lib/track-client";

const HAS_MARKETING = Boolean(process.env.NEXT_PUBLIC_LINKEDIN_PARTNER_ID);

export default function ConsentBanner() {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const c = getConsent();
    setAnalytics(c.analytics);
    setMarketing(c.marketing);
    if (!c.decided) setOpen(true);
    const reopen = () => {
      const c2 = getConsent();
      setAnalytics(c2.analytics);
      setMarketing(c2.marketing);
      setDetails(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  if (!open) return null;

  const save = (a: boolean, m: boolean) => {
    setConsent({ analytics: a, marketing: m });
    setOpen(false);
    setDetails(false);
  };

  return (
    <div className="consent" role="dialog" aria-modal="false" aria-labelledby="consent-title">
      <h2 id="consent-title">Privacy settings</h2>
      <p>
        {ANALYTICS_MODE === "cookieless"
          ? "We count page views anonymously (no cookies, no IP storage). "
          : ""}
        With your permission we also remember your visits across pages, so we can see which articles actually
        help — first-party only, stored on our own server
        {HAS_MARKETING ? ", and load the LinkedIn Insight Tag for campaign measurement" : ""}. You can change
        this anytime under “Cookie settings”. <Link href="/privacy">Privacy policy</Link>
      </p>

      {details && (
        <div className="consent-options">
          <label className="consent-row">
            <input type="checkbox" checked disabled />
            <span>
              <strong>Essential</strong> — sign-in, your privacy choice. Always on.
            </span>
          </label>
          <label className="consent-row">
            <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} />
            <span>
              <strong>Analytics</strong> — pseudonymous visitor ID to measure which content leads to inquiries.
            </span>
          </label>
          {HAS_MARKETING && (
            <label className="consent-row">
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
              <span>
                <strong>Marketing</strong> — LinkedIn Insight Tag (LinkedIn Ireland; data may be transferred to the
                US).
              </span>
            </label>
          )}
        </div>
      )}

      <div className="consent-actions">
        <button className="btn btn-consent" onClick={() => save(false, false)}>
          Essential only
        </button>
        {details ? (
          <button className="btn btn-consent" onClick={() => save(analytics, marketing)}>
            Save selection
          </button>
        ) : (
          <button className="btn btn-consent" onClick={() => setDetails(true)}>
            Customize
          </button>
        )}
        <button className="btn btn-consent" onClick={() => save(true, HAS_MARKETING)}>
          Accept all
        </button>
      </div>
    </div>
  );
}
