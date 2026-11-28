"use client";

/**
 * Client-side tracking helpers.
 * - The consent choice itself lives in a first-party cookie (strictly necessary).
 * - visitorId / sessionId / first-touch attribution are only written to storage after analytics consent.
 */

export type Consent = { analytics: boolean; marketing: boolean; decided: boolean };

export const CONSENT_EVENT = "fdh:consent";
export const OPEN_CONSENT_EVENT = "fdh:open-consent";
export const ANALYTICS_MODE =
  process.env.NEXT_PUBLIC_ANALYTICS_MODE === "consent-only" ? "consent-only" : "cookieless";

const NO: Consent = { analytics: false, marketing: false, decided: false };

export function getConsent(): Consent {
  if (typeof document === "undefined") return NO;
  const m = document.cookie.match(/(?:^|; )fdh_consent=([^;]*)/);
  if (!m) return NO;
  const v = decodeURIComponent(m[1]);
  return { analytics: v.includes("a1"), marketing: v.includes("m1"), decided: true };
}

export function setConsent(c: { analytics: boolean; marketing: boolean }) {
  const v = `a${c.analytics ? 1 : 0}m${c.marketing ? 1 : 0}`;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `fdh_consent=${v}; Max-Age=${60 * 60 * 24 * 180}; Path=/; SameSite=Lax${secure}`;
  if (!c.analytics) {
    try {
      localStorage.removeItem("fdh_vid");
      localStorage.removeItem("fdh_ft");
      sessionStorage.removeItem("fdh_sid");
    } catch {}
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT));
}

export function trackingAllowed() {
  return ANALYTICS_MODE === "cookieless" || getConsent().analytics;
}

export function send(data: Record<string, unknown>) {
  const body = JSON.stringify(data);
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch {}
  fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(
    () => {}
  );
}

/** Reads data-track-* attributes that pages render on their wrapper element. */
export function pageContext() {
  const el = document.querySelector<HTMLElement>("[data-track-page]");
  return {
    post: el?.dataset.trackPost || undefined,
    narrative: el?.dataset.trackNarrative || undefined,
    variant: el?.dataset.trackVariant || undefined,
  };
}

export function device(): "mobile" | "tablet" | "desktop" {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone/i.test(ua)) return "mobile";
  return "desktop";
}

export function utmFromUrl() {
  const q = new URLSearchParams(location.search);
  const pick = (k: string) => q.get(k)?.slice(0, 100) || undefined;
  return {
    utmSource: pick("utm_source"),
    utmMedium: pick("utm_medium"),
    utmCampaign: pick("utm_campaign"),
    utmContent: pick("utm_content"),
  };
}

const uuid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const newId = uuid;

type FirstTouch = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  referrer?: string;
  landingPage?: string;
};

/** Only call when analytics consent is given. */
export function identity(firstTouch?: FirstTouch) {
  try {
    let vid = localStorage.getItem("fdh_vid");
    if (!vid) {
      vid = uuid();
      localStorage.setItem("fdh_vid", vid);
    }
    const now = Date.now();
    const raw = sessionStorage.getItem("fdh_sid");
    let sid = raw?.split("|")[0];
    const last = Number(raw?.split("|")[1] ?? 0);
    if (!sid || now - last > 30 * 60 * 1000) sid = uuid();
    sessionStorage.setItem("fdh_sid", `${sid}|${now}`);

    if (firstTouch && !localStorage.getItem("fdh_ft")) {
      localStorage.setItem("fdh_ft", JSON.stringify(firstTouch));
    }
    return { visitorId: vid, sessionId: sid };
  } catch {
    return {};
  }
}

export function getFirstTouch(): FirstTouch {
  if (!getConsent().analytics) return {};
  try {
    return JSON.parse(localStorage.getItem("fdh_ft") ?? "{}");
  } catch {
    return {};
  }
}

export function getVisitorId() {
  if (!getConsent().analytics) return undefined;
  try {
    return localStorage.getItem("fdh_vid") ?? undefined;
  } catch {
    return undefined;
  }
}
