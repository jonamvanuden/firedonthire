"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  CONSENT_EVENT,
  device,
  getConsent,
  identity,
  newId,
  pageContext,
  send,
  trackingAllowed,
  utmFromUrl,
} from "@/lib/track-client";

const EXCLUDED = [/^\/admin/, /^\/dashboard/, /^\/api/, /^\/signin/];
const LINKEDIN_ID = process.env.NEXT_PUBLIC_LINKEDIN_PARTNER_ID;

let firstPageview = true;
let linkedinLoaded = false;

function loadLinkedIn() {
  if (linkedinLoaded || !LINKEDIN_ID || !getConsent().marketing) return;
  linkedinLoaded = true;
  const w = window as any;
  w._linkedin_partner_id = LINKEDIN_ID;
  w._linkedin_data_partner_ids = w._linkedin_data_partner_ids || [];
  w._linkedin_data_partner_ids.push(LINKEDIN_ID);
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
  document.head.appendChild(s);
}

export default function Tracker() {
  const pathname = usePathname();

  // Pageview + engagement (active reading time, scroll depth) per page.
  useEffect(() => {
    if (!pathname || EXCLUDED.some((r) => r.test(pathname))) return;
    if (!trackingAllowed()) return;

    const pageviewId = newId();
    let active = 0;
    let since = document.visibilityState === "visible" ? Date.now() : 0;
    let maxScroll = 0;
    let sent = false;

    const tick = () => {
      if (since) {
        active += Date.now() - since;
        since = Date.now();
      }
    };
    const flush = () => {
      if (!sent) return;
      tick();
      send({ type: "engagement", pageviewId, readSeconds: Math.round(active / 1000), scrollDepth: maxScroll });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush();
        since = 0;
      } else {
        since = Date.now();
      }
    };
    const onScroll = () => {
      const h = document.documentElement;
      const pct = Math.min(100, Math.round(((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100));
      if (pct > maxScroll) maxScroll = pct;
    };

    const t = setTimeout(() => {
      const consent = getConsent();
      const utm = utmFromUrl();
      let referrer: string | undefined;
      if (firstPageview && document.referrer) {
        try {
          const host = new URL(document.referrer).host;
          if (host !== location.host) referrer = host;
        } catch {}
      }
      const landing = firstPageview;
      firstPageview = false;

      send({
        type: "pageview",
        pageviewId,
        path: pathname,
        ...pageContext(),
        ...utm,
        referrer,
        device: device(),
        consented: consent.analytics,
        ...(consent.analytics
          ? identity(landing ? { ...utm, referrer, landingPage: pathname } : undefined)
          : {}),
      });
      sent = true;
      onScroll();
    }, 60);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(t);
      flush();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  // CTA clicks: any element with data-track-cta="name".
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-track-cta]");
      if (!el || EXCLUDED.some((r) => r.test(location.pathname)) || !trackingAllowed()) return;
      const consent = getConsent();
      send({
        type: "cta_click",
        cta: el.getAttribute("data-track-cta"),
        path: location.pathname,
        ...pageContext(),
        device: device(),
        consented: consent.analytics,
        ...(consent.analytics ? identity() : {}),
      });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  // Marketing tags only after marketing consent.
  useEffect(() => {
    loadLinkedIn();
    window.addEventListener(CONSENT_EVENT, loadLinkedIn);
    return () => window.removeEventListener(CONSENT_EVENT, loadLinkedIn);
  }, []);

  return null;
}
